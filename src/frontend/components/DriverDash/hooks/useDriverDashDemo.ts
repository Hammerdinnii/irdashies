import { useEffect, useState } from 'react';
import { useBlink } from '@irdashies/domain/shiftLight';
import { computeShiftLeds } from '../driverDashCalculations';
import type { DriverDashValues } from './useDriverDashData';

const DEMO_FIRST_RPM = 5600;
const DEMO_SHIFT_RPM = 7800;
const DEMO_TOP_RPM = 8100;
const DEMO_DROP_RPM = 5900;
const DEMO_TICK_MS = 50;
const DEMO_RPM_STEP = 55;
const DEMO_TOP_GEAR = 6;

interface DemoState {
  rpm: number;
  gear: number;
}

const advance = ({ rpm, gear }: DemoState): DemoState => {
  if (rpm < DEMO_TOP_RPM) return { rpm: rpm + DEMO_RPM_STEP, gear };
  const nextGear = gear >= DEMO_TOP_GEAR ? 3 : gear + 1;
  return { rpm: DEMO_DROP_RPM, gear: nextGear };
};

export const DEMO_STATIC_VALUES: Omit<
  DriverDashValues,
  'leds' | 'shiftFlashActive' | 'shiftFlashOn' | 'gear' | 'rpm' | 'speed'
> = {
  flashColor: '#a855f7',
  fuelPerLap: '3.27',
  speedUnit: 'km/h',
  lastLap: '1:48.400',
  bestLap: '1:48.383',
  delta: '-0.35',
  deltaSign: -1,
  fuelLaps: '23.4',
  incidents: '2',
  lap: '14',
  totalLaps: '30',
  position: '10',
  positionChange: -7,
};

export const buildDemoValues = (
  state: DemoState,
  shiftFlashOn: boolean
): DriverDashValues => ({
  ...DEMO_STATIC_VALUES,
  leds: computeShiftLeds({
    rpm: state.rpm,
    gearRpmThresholds: null,
    ledColors: null,
    ledCount: 12,
    firstRpm: DEMO_FIRST_RPM,
    shiftRpm: DEMO_SHIFT_RPM,
  }),
  shiftFlashActive: state.rpm >= DEMO_SHIFT_RPM,
  shiftFlashOn,
  gear: String(state.gear),
  rpm: String(state.rpm),
  speed: String(Math.round(60 + state.gear * 22 + state.rpm / 200)),
});

/** Animated stand-in values for Demo Mode: revs climb, flash and upshift. */
export const useDriverDashDemo = (animate = true): DriverDashValues => {
  const [state, setState] = useState<DemoState>({ rpm: 6800, gear: 4 });

  useEffect(() => {
    if (!animate) return;
    const id = setInterval(() => setState(advance), DEMO_TICK_MS);
    return () => clearInterval(id);
  }, [animate]);

  const shiftFlashOn = useBlink(state.rpm >= DEMO_SHIFT_RPM, 120);
  return buildDemoValues(state, shiftFlashOn);
};
