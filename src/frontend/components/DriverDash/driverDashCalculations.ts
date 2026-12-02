import {
  DRIVER_DASH_ACCENTS,
  getFontOption,
  type DriverDashAccent,
  type DriverDashValueFont,
  type FuelLapData,
} from '@irdashies/types';
import { formatTime } from '@irdashies/utils/time';

export const RECENT_FUEL_LAPS = 5;

export const ACCENT_HEX: Readonly<Record<DriverDashAccent, string>> = {
  blue: '#3b82f6',
  cyan: '#06b6d4',
  green: '#22c55e',
  lime: '#84cc16',
  yellow: '#eab308',
  orange: '#f97316',
  red: '#ef4444',
  pink: '#ec4899',
  purple: '#a855f7',
  white: '#e2e8f0',
};

export const DIGITAL_FONT_FAMILY = "'DSEG7 Classic', monospace";

export const resolveAccent = (accent: string | undefined): string =>
  (DRIVER_DASH_ACCENTS as readonly string[]).includes(accent ?? '')
    ? ACCENT_HEX[accent as DriverDashAccent]
    : ACCENT_HEX.blue;

export const resolveValueFont = (
  valueFont: DriverDashValueFont | undefined
): string => {
  if (valueFont === 'overlay') return 'inherit';
  if (valueFont === 'digital') return DIGITAL_FONT_FAMILY;
  return getFontOption(valueFont).family;
};

/**
 * Average fuel used per lap over the most recent clean laps. Laps arrive
 * newest first. Green-flag laps are preferred; out, in and towed laps are
 * skipped. Falls back to the given single-lap figure when no clean lap exists.
 */
export const getFuelPerLap = (
  laps: readonly FuelLapData[],
  fallbackPerLap = 0
): number | undefined => {
  const clean = laps.filter(
    (lap) =>
      lap.isValidForCalc &&
      !lap.isOutLap &&
      !lap.isInLap &&
      !lap.wasTowed &&
      lap.fuelUsed > 0
  );
  const green = clean.filter((lap) => lap.isGreenFlag);
  const pool = (green.length > 0 ? green : clean).slice(0, RECENT_FUEL_LAPS);
  if (pool.length > 0) {
    return pool.reduce((sum, lap) => sum + lap.fuelUsed, 0) / pool.length;
  }
  return fallbackPerLap > 0 ? fallbackPerLap : undefined;
};

export const getFuelLapsRemaining = (
  fuelLevel: number | undefined,
  fuelPerLap: number | undefined
): number | undefined =>
  fuelLevel !== undefined && fuelPerLap !== undefined && fuelPerLap > 0
    ? Math.max(0, fuelLevel) / fuelPerLap
    : undefined;

/** Positive when places were gained since the start. */
export const getPositionChange = (
  startPosition: number | undefined,
  currentPosition: number | undefined
): number | undefined =>
  startPosition !== undefined &&
  currentPosition !== undefined &&
  startPosition > 0 &&
  currentPosition > 0
    ? startPosition - currentPosition
    : undefined;

export const formatGear = (gear: number | undefined): string => {
  if (gear === undefined) return '-';
  if (gear < 0) return 'R';
  if (gear === 0) return 'N';
  return String(gear);
};

export const formatLapTime = (seconds: number | undefined): string =>
  seconds !== undefined && seconds > 0 ? formatTime(seconds) : '-:--.---';

const MAX_DELTA = 99.99;

export const formatDelta = (delta: number | undefined): string => {
  if (delta === undefined || !Number.isFinite(delta)) return '-.--';
  const clamped = Math.max(-MAX_DELTA, Math.min(MAX_DELTA, delta));
  const text = Math.abs(clamped).toFixed(2);
  if (text === '0.00') return text;
  return `${clamped < 0 ? '-' : '+'}${text}`;
};

export const formatNumber = (
  value: number | undefined,
  decimals: number
): string =>
  value !== undefined && Number.isFinite(value)
    ? value.toFixed(decimals)
    : '--';

export interface ShiftLed {
  color: string;
  lit: boolean;
}

export interface ShiftLightInput {
  rpm: number;
  /** Per-gear thresholds from car data: [shift, led1, led2, ...]. */
  gearRpmThresholds: readonly number[] | null;
  /** Per-LED colours from car data, ARGB; index 0 belongs to the shift point. */
  ledColors: readonly string[] | null;
  ledCount: number | null;
  /** RPM where the sim's own lights start, used without car data. */
  firstRpm: number;
  /** RPM where the sim says to shift, used without car data. */
  shiftRpm: number;
}

export const FALLBACK_LED_COUNT = 12;

const FALLBACK_GREEN = '#22c55e';
const FALLBACK_YELLOW = '#eab308';
const FALLBACK_RED = '#ef4444';

/** Converts the car data's #AARRGGBB colours to #RRGGBB. */
export const argbToRgb = (color: string): string =>
  /^#[0-9a-f]{8}$/i.test(color) ? `#${color.slice(3)}` : color;

const fallbackColor = (index: number, count: number) => {
  const position = (index + 1) / count;
  if (position > 0.8) return FALLBACK_RED;
  if (position > 0.5) return FALLBACK_YELLOW;
  return FALLBACK_GREEN;
};

/**
 * Which shift lights are lit. With car data each LED has the RPM it lights
 * at for the current gear, as on the car's own dash. Without it the LEDs are
 * spread evenly from the sim's first-light RPM to its shift RPM.
 */
export const computeShiftLeds = ({
  rpm,
  gearRpmThresholds,
  ledColors,
  ledCount,
  firstRpm,
  shiftRpm,
}: ShiftLightInput): ShiftLed[] => {
  if (gearRpmThresholds && gearRpmThresholds.length > 1) {
    const count = Math.min(
      ledCount && ledCount > 0 ? ledCount : gearRpmThresholds.length - 1,
      gearRpmThresholds.length - 1
    );
    return Array.from({ length: count }, (_, index) => ({
      color: argbToRgb(ledColors?.[index + 1] ?? fallbackColor(index, count)),
      lit: rpm > 0 && rpm >= gearRpmThresholds[index + 1],
    }));
  }

  const count = ledCount && ledCount > 0 ? ledCount : FALLBACK_LED_COUNT;
  if (shiftRpm <= 0) {
    return Array.from({ length: count }, (_, index) => ({
      color: fallbackColor(index, count),
      lit: false,
    }));
  }
  const start = firstRpm > 0 && firstRpm < shiftRpm ? firstRpm : shiftRpm * 0.7;
  const step = (shiftRpm - start) / count;
  return Array.from({ length: count }, (_, index) => ({
    color: fallbackColor(index, count),
    lit: rpm > 0 && rpm >= start + step * index,
  }));
};
