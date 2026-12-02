import {
  DRIVER_DASH_TILE_SLOTS,
  isDriverDashField,
  type DriverDashConfig,
  type DriverDashField,
  type DriverDashTiles,
  type DriverDashTileSlot,
} from '@irdashies/types';
import { fuelDisplayValue } from '@irdashies/domain/units/fuel';
import {
  msToDisplaySpeed,
  speedUnitLabel,
} from '@irdashies/domain/units/speed';
import {
  formatDelta,
  formatLapTime,
  formatNumber,
  getFuelLapsRemaining,
} from './driverDashCalculations';

/** A driver-adjustable system as the car reports it, e.g. brake bias. */
export interface AdjustmentReading {
  value: number;
  precision: number;
  unit?: string;
  isOff: boolean;
}

/**
 * Everything a tile can show, in sim units: seconds, litres, m/s and
 * degrees Celsius. Undefined where the sim has no reading.
 */
export interface DriverDashReadings {
  displayUnits?: number;
  speed?: number;
  rpm?: number;
  lastLap?: number;
  bestLap?: number;
  currentLap?: number;
  deltaBest?: number;
  deltaLast?: number;
  gapAhead?: number;
  gapBehind?: number;
  sessionTimeLeft?: number;
  position?: number;
  /** Positive when places were gained since the start. */
  positionChange?: number;
  lap?: number;
  totalLaps?: number;
  incidents?: number;
  fuelPerLap?: number;
  fuelLevel?: number;
  fuelLastLap?: number;
  brakeBias?: AdjustmentReading;
  tc?: AdjustmentReading;
  abs?: AdjustmentReading;
  waterTemp?: number;
  oilTemp?: number;
  /** LF, RF, LR, RR. */
  tyreTemps?: readonly (number | null | undefined)[];
  trackTemp?: number;
  airTemp?: number;
}

export interface TileContent {
  label: string;
  value: string;
  color?: string;
  prefix?: string;
  suffix?: string;
  /** Places gained (positive) or lost, drawn as an arrow before the value. */
  change?: number;
  /** Four corner readings, LF, RF, LR, RR, drawn as a 2 x 2 grid. */
  tyres?: readonly string[];
}

/** Null where the tile is hidden. */
export type DriverDashTileContents = Readonly<
  Record<DriverDashTileSlot, TileContent | null>
>;

export interface DriverDashUnits {
  speed: DriverDashConfig['speedUnits'];
  fuel: 'L' | 'gal';
  temperature: 'C' | 'F';
  displayUnits?: number;
}

export const DELTA_FASTER = '#22c55e';
export const DELTA_SLOWER = '#ef4444';

const IMPERIAL = 0;
const MAX_GAP = 999.9;
const MAX_CLOCK_SECONDS = 24 * 60 * 60;

export const resolveUnits = (
  config: Pick<
    DriverDashConfig,
    'speedUnits' | 'fuelUnits' | 'temperatureUnits'
  >,
  displayUnits: number | undefined
): DriverDashUnits => {
  const imperial = displayUnits === IMPERIAL;
  return {
    speed: config.speedUnits,
    fuel:
      config.fuelUnits === 'auto' ? (imperial ? 'gal' : 'L') : config.fuelUnits,
    temperature:
      config.temperatureUnits === 'auto' || !config.temperatureUnits
        ? imperial
          ? 'F'
          : 'C'
        : config.temperatureUnits,
    displayUnits,
  };
};

/** Each slot's field, or the default where the saved one is unknown. */
export const resolveTiles = (
  saved: Partial<Record<string, unknown>> | undefined,
  defaults: DriverDashTiles
): DriverDashTiles => {
  const tiles = { ...defaults };
  for (const slot of DRIVER_DASH_TILE_SLOTS) {
    const field = saved?.[slot];
    if (isDriverDashField(field)) tiles[slot] = field;
  }
  return tiles;
};

export const tilesUseAny = (
  tiles: DriverDashTiles,
  fields: readonly DriverDashField[]
): boolean =>
  DRIVER_DASH_TILE_SLOTS.some((slot) => fields.includes(tiles[slot]));

export const formatGap = (seconds: number | undefined): string => {
  if (seconds === undefined || !Number.isFinite(seconds)) return '--';
  const gap = Math.min(Math.abs(seconds), MAX_GAP);
  return gap.toFixed(gap < 10 ? 2 : 1);
};

/** H:MM:SS or M:SS; '--:--' for no limit or no reading. */
export const formatClock = (seconds: number | undefined): string => {
  if (
    seconds === undefined ||
    !Number.isFinite(seconds) ||
    seconds < 0 ||
    seconds >= MAX_CLOCK_SECONDS
  ) {
    return '--:--';
  }
  const whole = Math.floor(seconds);
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const secs = String(whole % 60).padStart(2, '0');
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, '0')}:${secs}`
    : `${minutes}:${secs}`;
};

export const toDisplayTemperature = (
  celsius: number | null | undefined,
  unit: 'C' | 'F'
): number | undefined => {
  if (celsius === null || celsius === undefined || !Number.isFinite(celsius)) {
    return undefined;
  }
  return unit === 'F' ? (celsius * 9) / 5 + 32 : celsius;
};

export const deltaColor = (delta: number | undefined): string | undefined => {
  const text = formatDelta(delta);
  if (text === '0.00' || text === '-.--') return undefined;
  return (delta ?? 0) < 0 ? DELTA_FASTER : DELTA_SLOWER;
};

const adjustment = (
  label: string,
  reading: AdjustmentReading | undefined
): TileContent => {
  if (!reading || !Number.isFinite(reading.value)) {
    return { label, value: '--' };
  }
  if (reading.isOff) return { label, value: 'OFF' };
  return {
    label,
    value: reading.value.toFixed(reading.precision),
    suffix: reading.unit,
  };
};

const temperature = (
  label: string,
  celsius: number | undefined,
  units: DriverDashUnits,
  decimals: number
): TileContent => ({
  label: `${label} °${units.temperature}`,
  value: formatNumber(
    toDisplayTemperature(celsius, units.temperature),
    decimals
  ),
});

const fuel = (
  litres: number | undefined,
  units: DriverDashUnits,
  decimals: number
) =>
  formatNumber(
    litres !== undefined ? fuelDisplayValue(litres, units.fuel) : undefined,
    decimals
  );

export const formatField = (
  field: Exclude<DriverDashField, 'hidden'>,
  r: DriverDashReadings,
  units: DriverDashUnits
): TileContent => {
  switch (field) {
    case 'lastLap':
      return { label: 'Last', value: formatLapTime(r.lastLap) };
    case 'bestLap':
      return { label: 'Best', value: formatLapTime(r.bestLap) };
    case 'currentLap':
      return { label: 'Current', value: formatLapTime(r.currentLap) };
    case 'deltaBest':
      return {
        label: 'Delta to Best',
        value: formatDelta(r.deltaBest),
        color: deltaColor(r.deltaBest),
      };
    case 'deltaLast':
      return {
        label: 'Delta to Last',
        value: formatDelta(r.deltaLast),
        color: deltaColor(r.deltaLast),
      };
    case 'gapAhead':
      return { label: 'Gap Ahead', value: formatGap(r.gapAhead) };
    case 'gapBehind':
      return { label: 'Gap Behind', value: formatGap(r.gapBehind) };
    case 'sessionTime':
      return { label: 'Time Left', value: formatClock(r.sessionTimeLeft) };
    case 'position':
      return {
        label: 'Position',
        value:
          r.position !== undefined && r.position > 0 ? String(r.position) : '-',
        prefix: 'P',
        change: r.positionChange,
      };
    case 'lap':
      return {
        label: 'Lap',
        value: r.lap !== undefined && r.lap > 0 ? String(r.lap) : '-',
        suffix:
          r.totalLaps !== undefined && r.totalLaps > 0
            ? `/${r.totalLaps}`
            : undefined,
      };
    case 'incidents':
      return {
        label: 'Incidents',
        value: r.incidents !== undefined ? String(r.incidents) : '-',
        suffix: 'x',
      };
    case 'fuelPerLap':
      return { label: 'Fuel / Lap', value: fuel(r.fuelPerLap, units, 2) };
    case 'fuelLaps':
      return {
        label: 'Fuel Laps',
        value: formatNumber(getFuelLapsRemaining(r.fuelLevel, r.fuelPerLap), 1),
      };
    case 'fuelLevel':
      return {
        label: 'Fuel Left',
        value: fuel(r.fuelLevel, units, 1),
        suffix: units.fuel,
      };
    case 'fuelLastLap':
      return {
        label: 'Fuel Last Lap',
        value: fuel(r.fuelLastLap, units, 2),
        suffix: units.fuel,
      };
    case 'speed':
      return {
        label: speedUnitLabel(units.speed, units.displayUnits),
        value:
          r.speed !== undefined
            ? String(
                Math.round(
                  msToDisplaySpeed(r.speed, units.speed, units.displayUnits)
                )
              )
            : '--',
      };
    case 'rpm':
      return {
        label: 'RPM',
        value:
          r.rpm !== undefined && Number.isFinite(r.rpm)
            ? String(Math.max(0, Math.round(r.rpm)))
            : '--',
      };
    case 'brakeBias':
      return adjustment('Brake Bias', r.brakeBias);
    case 'tc':
      return adjustment('TC', r.tc);
    case 'abs':
      return adjustment('ABS', r.abs);
    case 'waterTemp':
      return temperature('Water', r.waterTemp, units, 0);
    case 'oilTemp':
      return temperature('Oil', r.oilTemp, units, 0);
    case 'trackTemp':
      return temperature('Track', r.trackTemp, units, 1);
    case 'airTemp':
      return temperature('Air', r.airTemp, units, 1);
    case 'tyreTemps':
      return {
        label: `Tyres °${units.temperature}`,
        value: '',
        tyres: [0, 1, 2, 3].map((corner) =>
          formatNumber(
            toDisplayTemperature(r.tyreTemps?.[corner], units.temperature),
            0
          )
        ),
      };
  }
};

export const buildTileContents = (
  tiles: DriverDashTiles,
  readings: DriverDashReadings,
  units: DriverDashUnits
): DriverDashTileContents => {
  const contents = {} as Record<DriverDashTileSlot, TileContent | null>;
  for (const slot of DRIVER_DASH_TILE_SLOTS) {
    const field = tiles[slot];
    contents[slot] =
      field === 'hidden' ? null : formatField(field, readings, units);
  }
  return contents;
};
