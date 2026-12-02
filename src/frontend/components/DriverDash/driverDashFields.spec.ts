import { describe, expect, it } from 'vitest';
import {
  DRIVER_DASH_FIELD_OPTIONS,
  getWidgetDefaultConfig,
  type DriverDashField,
} from '@irdashies/types';
import {
  buildTileContents,
  formatClock,
  formatField,
  formatGap,
  resolveTiles,
  resolveUnits,
  tilesUseAny,
  toDisplayTemperature,
  type DriverDashReadings,
  type DriverDashUnits,
} from './driverDashFields';
import { DEMO_READINGS } from './hooks/useDriverDashDemo';
import { resolveDriverDashConfig } from './hooks/useDriverDashSettings';

const defaults = getWidgetDefaultConfig('driverdash');
const METRIC_UNITS: DriverDashUnits = {
  speed: 'auto',
  fuel: 'L',
  temperature: 'C',
  displayUnits: 1,
};

const field = (
  id: Exclude<DriverDashField, 'hidden'>,
  readings: DriverDashReadings = DEMO_READINGS,
  units: DriverDashUnits = METRIC_UNITS
) => formatField(id, readings, units);

describe('default tiles', () => {
  it('match the original dash layout', () => {
    expect(defaults.tiles).toEqual({
      leftA: 'fuelPerLap',
      leftB: 'speed',
      leftWide: 'lastLap',
      rightA: 'deltaBest',
      rightB: 'fuelLaps',
      rightWide: 'bestLap',
      bottomLeft: 'incidents',
      bottomCenter: 'lap',
      bottomRight: 'position',
    });
  });
});

describe('resolveTiles', () => {
  it('keeps known fields and replaces unknown or missing ones with the default', () => {
    expect(
      resolveTiles(
        { leftA: 'tyreTemps', leftB: 'nonsense', rightA: 7 },
        defaults.tiles
      )
    ).toEqual({ ...defaults.tiles, leftA: 'tyreTemps' });
    expect(resolveTiles(undefined, defaults.tiles)).toEqual(defaults.tiles);
  });

  it('fills in tiles for a dashboard saved before tiles existed', () => {
    const legacy = { ...defaults } as Partial<typeof defaults>;
    delete legacy.tiles;
    expect(resolveDriverDashConfig(legacy).tiles).toEqual(defaults.tiles);
  });
});

describe('tilesUseAny', () => {
  it('reports whether any tile shows one of the fields', () => {
    expect(tilesUseAny(defaults.tiles, ['gapAhead', 'gapBehind'])).toBe(false);
    expect(
      tilesUseAny({ ...defaults.tiles, bottomRight: 'gapBehind' }, [
        'gapBehind',
      ])
    ).toBe(true);
  });
});

describe('resolveUnits', () => {
  it('follows the sim for auto and the setting otherwise', () => {
    const config = {
      speedUnits: 'auto',
      fuelUnits: 'auto',
      temperatureUnits: 'auto',
    } as const;
    expect(resolveUnits(config, 0)).toMatchObject({
      fuel: 'gal',
      temperature: 'F',
    });
    expect(resolveUnits(config, 1)).toMatchObject({
      fuel: 'L',
      temperature: 'C',
    });
    expect(
      resolveUnits({ ...config, fuelUnits: 'L', temperatureUnits: 'F' }, 1)
    ).toMatchObject({ fuel: 'L', temperature: 'F' });
  });
});

describe('formatters', () => {
  it('formats gaps by size and blanks missing ones', () => {
    expect(formatGap(1.237)).toBe('1.24');
    expect(formatGap(-12.34)).toBe('12.3');
    expect(formatGap(5000)).toBe('999.9');
    expect(formatGap(undefined)).toBe('--');
  });

  it('formats the session clock and blanks unlimited sessions', () => {
    expect(formatClock(1534)).toBe('25:34');
    expect(formatClock(3725)).toBe('1:02:05');
    expect(formatClock(604800)).toBe('--:--');
    expect(formatClock(-1)).toBe('--:--');
  });

  it('converts temperatures', () => {
    expect(toDisplayTemperature(100, 'C')).toBe(100);
    expect(toDisplayTemperature(100, 'F')).toBe(212);
    expect(toDisplayTemperature(null, 'F')).toBeUndefined();
  });
});

describe('formatField', () => {
  it('has a label for every field', () => {
    for (const { value } of DRIVER_DASH_FIELD_OPTIONS) {
      if (value === 'hidden') continue;
      expect(field(value).label.length).toBeGreaterThan(0);
    }
  });

  it('shows timing fields', () => {
    expect(field('currentLap')).toMatchObject({
      label: 'Current',
      value: '0:52.118',
    });
    expect(field('deltaLast')).toMatchObject({
      value: '+0.12',
      color: '#ef4444',
    });
    expect(field('deltaBest')).toMatchObject({
      value: '-0.35',
      color: '#22c55e',
    });
    expect(field('gapAhead')).toMatchObject({
      label: 'Gap Ahead',
      value: '1.24',
    });
    expect(field('sessionTime')).toMatchObject({ value: '25:34' });
  });

  it('shows race fields with their decorations', () => {
    expect(field('position')).toMatchObject({
      value: '10',
      prefix: 'P',
      change: -7,
    });
    expect(field('lap')).toMatchObject({ value: '14', suffix: '/30' });
    expect(field('incidents')).toMatchObject({ value: '2', suffix: 'x' });
  });

  it('shows fuel in the chosen unit', () => {
    expect(field('fuelLevel')).toMatchObject({ value: '76.6', suffix: 'L' });
    expect(field('fuelLaps')).toMatchObject({ value: '23.4' });
    expect(
      field('fuelLevel', DEMO_READINGS, { ...METRIC_UNITS, fuel: 'gal' })
    ).toMatchObject({ value: '20.2', suffix: 'gal' });
  });

  it('shows car adjustments, and OFF where the car says so', () => {
    expect(field('brakeBias')).toMatchObject({ value: '54.2', suffix: '%' });
    expect(field('tc')).toMatchObject({ label: 'TC', value: '3' });
    expect(
      field('abs', {
        ...DEMO_READINGS,
        abs: { value: 0, precision: 0, isOff: true },
      })
    ).toMatchObject({ value: 'OFF' });
    expect(field('abs', {})).toMatchObject({ value: '--' });
  });

  it('shows temperatures with the unit in the label', () => {
    expect(field('waterTemp')).toEqual({ label: 'Water °C', value: '92' });
    expect(
      field('trackTemp', DEMO_READINGS, { ...METRIC_UNITS, temperature: 'F' })
    ).toEqual({ label: 'Track °F', value: '90.5' });
    expect(field('tyreTemps')).toMatchObject({
      label: 'Tyres °C',
      tyres: ['84', '86', '81', '83'],
    });
    expect(field('tyreTemps', {}).tyres).toEqual(['--', '--', '--', '--']);
  });

  it('shows speed in the unit the sim or the setting asks for', () => {
    const readings = { ...DEMO_READINGS, speed: 50 };
    expect(field('speed', readings)).toEqual({ label: 'km/h', value: '180' });
    expect(field('speed', readings, { ...METRIC_UNITS, speed: 'mph' })).toEqual(
      { label: 'mph', value: '112' }
    );
  });

  it('blanks fields without a reading', () => {
    expect(field('lastLap', {}).value).toBe('-:--.---');
    expect(field('gapBehind', {}).value).toBe('--');
    expect(field('position', {}).value).toBe('-');
    expect(field('lap', {})).toMatchObject({ value: '-', suffix: undefined });
    expect(field('rpm', {}).value).toBe('--');
  });
});

describe('buildTileContents', () => {
  it('fills each slot and leaves hidden ones empty', () => {
    const contents = buildTileContents(
      { ...defaults.tiles, leftA: 'hidden', bottomRight: 'waterTemp' },
      DEMO_READINGS,
      METRIC_UNITS
    );
    expect(contents.leftA).toBeNull();
    expect(contents.leftWide).toMatchObject({
      label: 'Last',
      value: '1:48.400',
    });
    expect(contents.bottomRight).toEqual({ label: 'Water °C', value: '92' });
  });
});
