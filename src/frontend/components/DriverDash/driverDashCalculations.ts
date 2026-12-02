import {
  DRIVER_DASH_ACCENTS,
  getFontOption,
  type DriverDashAccent,
  type DriverDashShiftLights,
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

/** The parts of the shift light settings that decide which LEDs light. */
export type ShiftLightLayout = Pick<
  DriverDashShiftLights,
  | 'pattern'
  | 'count'
  | 'startPercent'
  | 'fill'
  | 'colors'
  | 'lowColor'
  | 'midColor'
  | 'highColor'
>;

export const FALLBACK_LED_COUNT = 12;

const CLASSIC_COLORS = ['#22c55e', '#eab308', '#ef4444'] as const;

export const DEFAULT_SHIFT_LIGHT_LAYOUT: ShiftLightLayout = {
  pattern: 'car',
  count: FALLBACK_LED_COUNT,
  startPercent: 70,
  fill: 'leftToRight',
  colors: 'car',
  lowColor: CLASSIC_COLORS[0],
  midColor: CLASSIC_COLORS[1],
  highColor: CLASSIC_COLORS[2],
};

/** Converts the car data's #AARRGGBB colours to #RRGGBB. */
export const argbToRgb = (color: string): string =>
  /^#[0-9a-f]{8}$/i.test(color) ? `#${color.slice(3)}` : color;

/** Low colour for the first half of the sweep, then middle, then high. */
const zoneColor = (
  fraction: number,
  [low, mid, high]: readonly [string, string, string]
) => {
  if (fraction > 0.8) return high;
  if (fraction > 0.5) return mid;
  return low;
};

/**
 * The colour of an LED that lights `fraction` of the way through the sweep,
 * from just above 0 for the first to 1 for the last.
 */
const sweepColor = (
  fraction: number,
  layout: ShiftLightLayout,
  ledColors: readonly string[] | null
) => {
  if (layout.colors === 'custom') {
    return zoneColor(fraction, [
      layout.lowColor,
      layout.midColor,
      layout.highColor,
    ]);
  }
  if (layout.colors === 'car' && ledColors && ledColors.length > 1) {
    const carLeds = ledColors.length - 1;
    const index = Math.min(carLeds, Math.max(1, Math.ceil(fraction * carLeds)));
    return argbToRgb(ledColors[index]);
  }
  return zoneColor(fraction, CLASSIC_COLORS);
};

/** Which step of the sweep LED `index` of `count` lights on. */
const stepOf = (
  index: number,
  count: number,
  steps: number,
  fill: ShiftLightLayout['fill']
) => {
  if (fill === 'leftToRight') return index;
  const fromEdge = Math.min(index, count - 1 - index);
  return fill === 'outsideIn' ? fromEdge : steps - 1 - fromEdge;
};

/**
 * Which shift lights are lit, and in what colour.
 *
 * With the car's own pattern and car data, each LED has the RPM it lights at
 * for the current gear, as on the car's real dash. Otherwise the LEDs are
 * spread evenly up to the shift point, in the chosen fill direction: from the
 * sim's first light for the car's pattern, or from a percentage of the shift
 * RPM for a custom one.
 */
export const computeShiftLeds = (
  {
    rpm,
    gearRpmThresholds,
    ledColors,
    ledCount,
    firstRpm,
    shiftRpm,
  }: ShiftLightInput,
  layout: ShiftLightLayout = DEFAULT_SHIFT_LIGHT_LAYOUT
): ShiftLed[] => {
  const hasCarPattern = !!gearRpmThresholds && gearRpmThresholds.length > 1;

  if (layout.pattern === 'car' && hasCarPattern) {
    const count = Math.min(
      ledCount && ledCount > 0 ? ledCount : gearRpmThresholds.length - 1,
      gearRpmThresholds.length - 1
    );
    const thresholds = gearRpmThresholds.slice(1, count + 1);
    const steps = [...new Set(thresholds)].sort((a, b) => a - b);
    return thresholds.map((threshold, index) => ({
      color:
        layout.colors === 'car' && ledColors?.[index + 1]
          ? argbToRgb(ledColors[index + 1])
          : sweepColor(
              (steps.indexOf(threshold) + 1) / steps.length,
              layout,
              null
            ),
      lit: rpm > 0 && rpm >= threshold,
    }));
  }

  const custom = layout.pattern === 'custom';
  const count = custom
    ? Math.max(1, Math.round(layout.count))
    : ledCount && ledCount > 0
      ? ledCount
      : FALLBACK_LED_COUNT;
  const steps = layout.fill === 'leftToRight' ? count : Math.ceil(count / 2);
  const carShiftRpm =
    custom && hasCarPattern && gearRpmThresholds[0] > 0
      ? gearRpmThresholds[0]
      : 0;
  const shift = carShiftRpm || shiftRpm;
  const start = custom
    ? (shift * layout.startPercent) / 100
    : firstRpm > 0 && firstRpm < shift
      ? firstRpm
      : shift * 0.7;
  const stepRpm = (shift - start) / steps;

  return Array.from({ length: count }, (_, index) => {
    const step = stepOf(index, count, steps, layout.fill);
    return {
      color: sweepColor((step + 1) / steps, layout, ledColors),
      lit: shift > 0 && rpm > 0 && rpm >= start + stepRpm * step,
    };
  });
};

const HEX_COLOR = /^#[0-9a-f]{6}$/i;

const oneOf = <T extends string>(
  value: unknown,
  options: readonly T[],
  fallback: T
): T => (options.includes(value as T) ? (value as T) : fallback);

const clampNumber = (
  value: unknown,
  min: number,
  max: number,
  fallback: number
) =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : fallback;

const hexColor = (value: unknown, fallback: string) =>
  typeof value === 'string' && HEX_COLOR.test(value) ? value : fallback;

/** Saved shift light settings with anything missing or invalid defaulted. */
export const resolveShiftLights = (
  saved: Partial<Record<keyof DriverDashShiftLights, unknown>> | undefined,
  defaults: DriverDashShiftLights
): DriverDashShiftLights => ({
  pattern: oneOf(saved?.pattern, ['car', 'custom'], defaults.pattern),
  count: Math.round(clampNumber(saved?.count, 4, 24, defaults.count)),
  startPercent: clampNumber(saved?.startPercent, 40, 98, defaults.startPercent),
  fill: oneOf(
    saved?.fill,
    ['leftToRight', 'outsideIn', 'insideOut'],
    defaults.fill
  ),
  shape: oneOf(saved?.shape, ['circle', 'square', 'bar'], defaults.shape),
  size: clampNumber(saved?.size, 50, 160, defaults.size),
  glow: typeof saved?.glow === 'boolean' ? saved.glow : defaults.glow,
  unlit: oneOf(saved?.unlit, ['dark', 'dim', 'hidden'], defaults.unlit),
  colors: oneOf(saved?.colors, ['car', 'classic', 'custom'], defaults.colors),
  lowColor: hexColor(saved?.lowColor, defaults.lowColor),
  midColor: hexColor(saved?.midColor, defaults.midColor),
  highColor: hexColor(saved?.highColor, defaults.highColor),
  flash: oneOf(saved?.flash, ['car', 'custom'], defaults.flash),
  flashColor: hexColor(saved?.flashColor, defaults.flashColor),
});
