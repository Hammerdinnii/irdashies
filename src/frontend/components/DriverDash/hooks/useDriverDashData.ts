import { useMemo } from 'react';
import { shallow } from 'zustand/shallow';
import {
  useChannelSelector,
  useSessionQualifyingResults,
  useSessionStore,
} from '@irdashies/context';
import type {
  CarConditionSnapshot,
  CarSystemsSnapshot,
  DriverControlsSnapshot,
  DriverDashConfig,
  FuelProjectionSnapshot,
  LapLogSnapshot,
  RelativeGapsSnapshot,
  SessionBarSnapshot,
  SessionTimingSnapshot,
  StandingsSnapshot,
} from '@irdashies/types';
import { useCarTachometerData } from '@irdashies/domain/tachometer/useCarTachometerData';
import { useBlink, useShiftFlashActive } from '@irdashies/domain/shiftLight';
import { getTrackGaps } from '@irdashies/domain/standings/trackGaps';
import {
  argbToRgb,
  computeShiftLeds,
  getFuelPerLap,
  getPositionChange,
  type ShiftLed,
} from '../driverDashCalculations';
import {
  tilesUseAny,
  type AdjustmentReading,
  type DriverDashReadings,
} from '../driverDashFields';

const DEFAULT_FLASH_COLOR = '#a855f7';

export interface DriverDashFrame {
  leds: ShiftLed[];
  shiftFlashActive: boolean;
  shiftFlashOn: boolean;
  flashColor: string;
  gear?: number;
  readings: DriverDashReadings;
}

const selectControls = (s: DriverControlsSnapshot) => ({
  gear: s.gear,
  rpm: s.rpm ?? 0,
  speed: s.speed,
  displayUnits: s.displayUnits,
  shiftRpm: s.shiftRpm ?? 0,
  waterTemp: s.waterTemp,
  oilTemp: s.oilTemp,
});

const selectBar = (s: SessionBarSnapshot) => ({
  incidents: s.incidents,
  lastLapTime: s.lastLapTime,
  bestLapTime: s.bestLapTime,
  overallPosition: s.playerOverallPosition,
  classPosition: s.playerClassPosition,
  playerCarIdx: s.playerCarIdx,
  trackTemp: s.trackTemp,
  airTemp: s.airTemp,
});

const selectLapLog = (s: LapLogSnapshot) => ({
  deltaBest: s.deltaToSessionBestLapOk ? s.deltaToSessionBestLap : undefined,
  deltaLast: s.deltaToSessionLastLapOk ? s.deltaToSessionLastLap : undefined,
  currentLap: s.currentLapTime,
});

const selectTiming = (s: SessionTimingSnapshot) => ({
  currentLap: s.currentLap,
  totalLaps: s.totalLaps,
  sessionType: s.sessionType,
  timeRemaining: s.timeRemaining,
});

const selectFuel = (s: FuelProjectionSnapshot) => ({
  fuelLevel: s.fuelLevel,
  fuelLastLap: s.lastLapUsage > 0 ? s.lastLapUsage : undefined,
  fuelPerLap: getFuelPerLap(
    s.completedLaps,
    s.lastLapUsage || s.projectedLapUsage
  ),
});

const findAdjustment = (
  snapshot: CarSystemsSnapshot,
  key: string
): AdjustmentReading | undefined => {
  const found = snapshot.adjustments.find((entry) => entry.key === key);
  return found
    ? {
        value: found.value,
        precision: found.precision,
        unit: found.unit,
        isOff: found.isOff,
      }
    : undefined;
};

const selectSystems = (s: CarSystemsSnapshot) => ({
  brakeBias: findAdjustment(s, 'dcBrakeBias'),
  tc: findAdjustment(s, 'dcTractionControl'),
  abs: findAdjustment(s, 'dcABS'),
});

type Systems = ReturnType<typeof selectSystems>;

const adjustmentEqual = (
  a: AdjustmentReading | undefined,
  b: AdjustmentReading | undefined
) =>
  a === b ||
  (a !== undefined &&
    b !== undefined &&
    a.value === b.value &&
    a.precision === b.precision &&
    a.unit === b.unit &&
    a.isOff === b.isOff);

const systemsEqual = (a: Systems, b: Systems) =>
  adjustmentEqual(a.brakeBias, b.brakeBias) &&
  adjustmentEqual(a.tc, b.tc) &&
  adjustmentEqual(a.abs, b.abs);

const CORNERS = [0, 1, 2, 3] as const;

/** Mean of the inner, middle and outer readings per corner, to 0.1 degree. */
const selectTyres = (s: CarConditionSnapshot) =>
  CORNERS.map((corner) => {
    const zones = [
      s.tyreTemperatureLeft?.[corner],
      s.tyreTemperatureMiddle?.[corner],
      s.tyreTemperatureRight?.[corner],
    ].filter(
      (value): value is number =>
        typeof value === 'number' && Number.isFinite(value)
    );
    if (zones.length === 0) return undefined;
    const mean = zones.reduce((sum, value) => sum + value, 0) / zones.length;
    return Math.round(mean * 10) / 10;
  });

const selectRelative = (s: RelativeGapsSnapshot) => s;
const selectSurfaces = (s: StandingsSnapshot) => s.carIdxTrackSurface;

const GAP_FIELDS = ['gapAhead', 'gapBehind'] as const;
const SYSTEM_FIELDS = ['brakeBias', 'tc', 'abs'] as const;
const TYRE_FIELDS = ['tyreTemps'] as const;

export const useDriverDashData = (
  config: DriverDashConfig
): DriverDashFrame => {
  const wantsGaps = tilesUseAny(config.tiles, GAP_FIELDS);
  const wantsSystems = tilesUseAny(config.tiles, SYSTEM_FIELDS);
  const wantsTyres = tilesUseAny(config.tiles, TYRE_FIELDS);

  const controls = useChannelSelector(
    'driver-controls.snapshot',
    selectControls,
    { equality: shallow }
  );
  const bar = useChannelSelector('session-bar.snapshot', selectBar, {
    equality: shallow,
  });
  const lapLog = useChannelSelector('lap-log.snapshot', selectLapLog, {
    equality: shallow,
  });
  const timing = useChannelSelector('session-timing.snapshot', selectTiming, {
    equality: shallow,
  });
  const fuel = useChannelSelector('fuel.projection', selectFuel, {
    equality: shallow,
  });
  const systems = useChannelSelector('car-systems.snapshot', selectSystems, {
    equality: systemsEqual,
    enabled: wantsSystems,
  });
  const tyreTemps = useChannelSelector('car-condition.snapshot', selectTyres, {
    equality: shallow,
    enabled: wantsTyres,
  });
  const relative = useChannelSelector(
    'relative-gaps.snapshot',
    selectRelative,
    {
      enabled: wantsGaps,
    }
  );
  const trackSurfaces = useChannelSelector(
    'standings.snapshot',
    selectSurfaces,
    {
      enabled: wantsGaps,
    }
  );
  const paceCarIdx = useSessionStore(
    (state) => state.session?.DriverInfo?.PaceCarIdx
  );
  const qualifying = useSessionQualifyingResults();
  const firstRpm = useSessionStore(
    (state) => state.session?.DriverInfo?.DriverCarSLFirstRPM ?? 0
  );
  const sessionShiftRpm = useSessionStore(
    (state) => state.session?.DriverInfo?.DriverCarSLShiftRPM ?? 0
  );

  const gaps = useMemo(
    () =>
      wantsGaps && relative && trackSurfaces
        ? getTrackGaps({
            focusCarIdx: relative.focusCarIdx,
            relativePcts: relative.relativePcts,
            deltas: relative.deltas,
            trackSurfaces,
            excludedCarIdxs: paceCarIdx !== undefined ? [paceCarIdx] : [],
          })
        : {},
    [wantsGaps, relative, trackSurfaces, paceCarIdx]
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

  const leds = computeShiftLeds(
    {
      rpm,
      gearRpmThresholds,
      ledColors: carData?.ledColor ?? null,
      ledCount: carData?.ledNumber ?? null,
      firstRpm,
      shiftRpm: controls?.shiftRpm || sessionShiftRpm,
    },
    config.shiftLights
  );
  const flashColor = carData?.ledColor?.[0]
    ? argbToRgb(carData.ledColor[0])
    : DEFAULT_FLASH_COLOR;

  const useClass = config.positionMode === 'class';
  const position = useClass ? bar?.classPosition : bar?.overallPosition;
  const playerResult =
    timing?.sessionType === 'Race' && bar?.playerCarIdx != null
      ? qualifying?.find((result) => result.CarIdx === bar.playerCarIdx)
      : undefined;
  const startPosition = playerResult
    ? (useClass ? playerResult.ClassPosition : playerResult.Position) + 1
    : undefined;

  return {
    leds,
    shiftFlashActive,
    shiftFlashOn,
    flashColor,
    gear: controls?.gear,
    readings: {
      displayUnits: controls?.displayUnits,
      speed: controls?.speed,
      rpm: controls ? rpm : undefined,
      lastLap: bar?.lastLapTime,
      bestLap: bar?.bestLapTime,
      currentLap: lapLog?.currentLap,
      deltaBest: lapLog?.deltaBest,
      deltaLast: lapLog?.deltaLast,
      gapAhead: gaps.ahead,
      gapBehind: gaps.behind,
      sessionTimeLeft: timing?.timeRemaining,
      position,
      positionChange: getPositionChange(startPosition, position),
      lap: timing?.currentLap,
      totalLaps: timing?.totalLaps,
      incidents: bar?.incidents,
      fuelPerLap: fuel?.fuelPerLap,
      fuelLevel: fuel?.fuelLevel,
      fuelLastLap: fuel?.fuelLastLap,
      brakeBias: systems?.brakeBias,
      tc: systems?.tc,
      abs: systems?.abs,
      waterTemp: controls?.waterTemp,
      oilTemp: controls?.oilTemp,
      tyreTemps,
      trackTemp: bar?.trackTemp,
      airTemp: bar?.airTemp,
    },
  };
};
