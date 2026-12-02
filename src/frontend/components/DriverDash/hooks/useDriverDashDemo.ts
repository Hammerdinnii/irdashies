import { useEffect, useState } from 'react';
import { useBlink } from '@irdashies/domain/shiftLight';
import {
  computeShiftLeds,
  DEFAULT_SHIFT_LIGHT_LAYOUT,
  type ShiftLightLayout,
} from '../driverDashCalculations';
import type { DriverDashReadings } from '../driverDashFields';
import type { DriverDashFrame } from './useDriverDashData';

const DEMO_FIRST_RPM = 5600;
const DEMO_SHIFT_RPM = 7800;
const DEMO_TOP_RPM = 8100;
const DEMO_DROP_RPM = 5900;
const DEMO_TICK_MS = 50;
const DEMO_RPM_STEP = 55;
const DEMO_TOP_GEAR = 6;
const METRIC = 1;

interface DemoState {
  rpm: number;
  gear: number;
}

const advance = ({ rpm, gear }: DemoState): DemoState => {
  if (rpm < DEMO_TOP_RPM) return { rpm: rpm + DEMO_RPM_STEP, gear };
  const nextGear = gear >= DEMO_TOP_GEAR ? 3 : gear + 1;
  return { rpm: DEMO_DROP_RPM, gear: nextGear };
};

export const DEMO_READINGS: DriverDashReadings = {
  displayUnits: METRIC,
  lastLap: 108.4,
  bestLap: 108.383,
  currentLap: 52.118,
  deltaBest: -0.35,
  deltaLast: 0.12,
  gapAhead: 1.24,
  gapBehind: 0.87,
  sessionTimeLeft: 1534,
  position: 10,
  positionChange: -7,
  lap: 14,
  totalLaps: 30,
  incidents: 2,
  fuelPerLap: 3.27,
  fuelLevel: 76.6,
  fuelLastLap: 3.31,
  brakeBias: { value: 54.2, precision: 1, unit: '%', isOff: false },
  tc: { value: 3, precision: 0, isOff: false },
  abs: { value: 2, precision: 0, isOff: false },
  waterTemp: 92,
  oilTemp: 104,
  tyreTemps: [84, 86, 81, 83],
  trackTemp: 32.5,
  airTemp: 21.3,
};

const demoSpeedKph = ({ rpm, gear }: DemoState) =>
  Math.round(60 + gear * 22 + rpm / 200);

export const buildDemoFrame = (
  state: DemoState,
  shiftFlashOn: boolean,
  layout: ShiftLightLayout = DEFAULT_SHIFT_LIGHT_LAYOUT
): DriverDashFrame => ({
  leds: computeShiftLeds(
    {
      rpm: state.rpm,
      gearRpmThresholds: null,
      ledColors: null,
      ledCount: 12,
      firstRpm: DEMO_FIRST_RPM,
      shiftRpm: DEMO_SHIFT_RPM,
    },
    layout
  ),
  shiftFlashActive: state.rpm >= DEMO_SHIFT_RPM,
  shiftFlashOn,
  flashColor: '#a855f7',
  gear: state.gear,
  readings: {
    ...DEMO_READINGS,
    rpm: state.rpm,
    speed: demoSpeedKph(state) / 3.6,
  },
});

/** Animated stand-in values for Demo Mode: revs climb, flash and upshift. */
export const useDriverDashDemo = (
  layout: ShiftLightLayout = DEFAULT_SHIFT_LIGHT_LAYOUT,
  animate = true
): DriverDashFrame => {
  const [state, setState] = useState<DemoState>({ rpm: 6800, gear: 4 });

  useEffect(() => {
    if (!animate) return;
    const id = setInterval(() => setState(advance), DEMO_TICK_MS);
    return () => clearInterval(id);
  }, [animate]);

  const shiftFlashOn = useBlink(state.rpm >= DEMO_SHIFT_RPM, 120);
  return buildDemoFrame(state, shiftFlashOn, layout);
};
