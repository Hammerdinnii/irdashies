import { shallow } from 'zustand/shallow';
import {
  useChannelSelector,
  useSessionQualifyingResults,
  useSessionStore,
} from '@irdashies/context';
import type {
  DriverControlsSnapshot,
  DriverDashConfig,
  FuelProjectionSnapshot,
  LapLogSnapshot,
  SessionBarSnapshot,
  SessionTimingSnapshot,
} from '@irdashies/types';
import { useCarTachometerData } from '@irdashies/domain/tachometer/useCarTachometerData';
import { useBlink, useShiftFlashActive } from '@irdashies/domain/shiftLight';
import { fuelDisplayValue } from '@irdashies/domain/units/fuel';
import {
  msToDisplaySpeed,
  speedUnitLabel,
} from '@irdashies/domain/units/speed';
import {
  argbToRgb,
  computeShiftLeds,
  formatDelta,
  formatGear,
  formatLapTime,
  formatNumber,
  getFuelLapsRemaining,
  getFuelPerLap,
  getPositionChange,
  type ShiftLed,
} from '../driverDashCalculations';

const DEFAULT_FLASH_COLOR = '#a855f7';
const IMPERIAL = 0;

const selectControls = (s: DriverControlsSnapshot) => ({
  gear: s.gear,
  rpm: s.rpm ?? 0,
  speed: s.speed,
  displayUnits: s.displayUnits,
  shiftRpm: s.shiftRpm ?? 0,
});

const selectBar = (s: SessionBarSnapshot) => ({
  incidents: s.incidents,
  lastLapTime: s.lastLapTime,
  bestLapTime: s.bestLapTime,
  overallPosition: s.playerOverallPosition,
  classPosition: s.playerClassPosition,
  playerCarIdx: s.playerCarIdx,
});

const selectLapLog = (s: LapLogSnapshot) =>
  s.deltaToSessionBestLapOk ? s.deltaToSessionBestLap : undefined;

const selectTiming = (s: SessionTimingSnapshot) => ({
  currentLap: s.currentLap,
  totalLaps: s.totalLaps,
  sessionType: s.sessionType,
});

const selectFuel = (s: FuelProjectionSnapshot) => ({
  fuelLevel: s.fuelLevel,
  fuelPerLap: getFuelPerLap(
    s.completedLaps,
    s.lastLapUsage || s.projectedLapUsage
  ),
});

export interface DriverDashValues {
  leds: ShiftLed[];
  shiftFlashActive: boolean;
  shiftFlashOn: boolean;
  flashColor: string;
  gear: string;
  rpm: string;
  fuelPerLap: string;
  speed: string;
  speedUnit: string;
  lastLap: string;
  bestLap: string;
  delta: string;
  deltaSign: number;
  fuelLaps: string;
  incidents: string;
  lap: string;
  totalLaps?: string;
  position: string;
  positionChange?: number;
}

export const useDriverDashData = (
  config: DriverDashConfig
): DriverDashValues => {
  const controls = useChannelSelector(
    'driver-controls.snapshot',
    selectControls,
    { equality: shallow }
  );
  const bar = useChannelSelector('session-bar.snapshot', selectBar, {
    equality: shallow,
  });
  const delta = useChannelSelector('lap-log.snapshot', selectLapLog);
  const timing = useChannelSelector('session-timing.snapshot', selectTiming, {
    equality: shallow,
  });
  const fuel = useChannelSelector('fuel.projection', selectFuel, {
    equality: shallow,
  });
  const qualifying = useSessionQualifyingResults();
  const firstRpm = useSessionStore(
    (state) => state.session?.DriverInfo?.DriverCarSLFirstRPM ?? 0
  );
  const sessionShiftRpm = useSessionStore(
    (state) => state.session?.DriverInfo?.DriverCarSLShiftRPM ?? 0
  );

  const gear = controls?.gear ?? 0;
  const rpm = controls?.rpm ?? 0;
  const { carData, gearRpmThresholds } = useCarTachometerData(gear);
  const shiftFlashActive = useShiftFlashActive(
    config.showShiftLights || config.flashGearAtShift,
    'shiftPoints'
  );
  const shiftFlashOn = useBlink(
    shiftFlashActive,
    carData?.redlineBlinkInterval || 200
  );

  const leds = computeShiftLeds({
    rpm,
    gearRpmThresholds,
    ledColors: carData?.ledColor ?? null,
    ledCount: carData?.ledNumber ?? null,
    firstRpm,
    shiftRpm: controls?.shiftRpm || sessionShiftRpm,
  });
  const flashColor = carData?.ledColor?.[0]
    ? argbToRgb(carData.ledColor[0])
    : DEFAULT_FLASH_COLOR;

  const displayUnits = controls?.displayUnits;
  const fuelUnit =
    config.fuelUnits === 'auto'
      ? displayUnits === IMPERIAL
        ? 'gal'
        : 'L'
      : config.fuelUnits;
  const fuelPerLap = fuel?.fuelPerLap;
  const fuelLaps = getFuelLapsRemaining(fuel?.fuelLevel, fuelPerLap);

  const useClass = config.positionMode === 'class';
  const position = useClass ? bar?.classPosition : bar?.overallPosition;
  const playerResult =
    timing?.sessionType === 'Race' && bar?.playerCarIdx != null
      ? qualifying?.find((result) => result.CarIdx === bar.playerCarIdx)
      : undefined;
  const startPosition = playerResult
    ? (useClass ? playerResult.ClassPosition : playerResult.Position) + 1
    : undefined;

  const currentLap = timing?.currentLap ?? 0;
  const totalLaps = timing?.totalLaps ?? 0;

  return {
    leds,
    shiftFlashActive,
    shiftFlashOn,
    flashColor,
    gear: formatGear(controls?.gear),
    rpm: rpm > 0 ? String(Math.round(rpm)) : '0',
    fuelPerLap: formatNumber(
      fuelPerLap !== undefined
        ? fuelDisplayValue(fuelPerLap, fuelUnit)
        : undefined,
      2
    ),
    speed: controls
      ? String(
          Math.round(
            msToDisplaySpeed(controls.speed, config.speedUnits, displayUnits)
          )
        )
      : '--',
    speedUnit: speedUnitLabel(config.speedUnits, displayUnits),
    lastLap: formatLapTime(bar?.lastLapTime),
    bestLap: formatLapTime(bar?.bestLapTime),
    delta: formatDelta(delta),
    deltaSign:
      delta === undefined || formatDelta(delta) === '0.00'
        ? 0
        : Math.sign(delta),
    fuelLaps: formatNumber(fuelLaps, 1),
    incidents: bar ? String(bar.incidents) : '-',
    lap: currentLap > 0 ? String(currentLap) : '-',
    totalLaps: totalLaps > 0 ? String(totalLaps) : undefined,
    position: position && position > 0 ? String(position) : '-',
    positionChange: getPositionChange(startPosition, position),
  };
};
