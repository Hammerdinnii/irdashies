import { describe, expect, it } from 'vitest';
import { getWidgetDefaultConfig, type FuelLapData } from '@irdashies/types';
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
  resolveAccent,
  resolveShiftLights,
  resolveValueFont,
  type ShiftLightInput,
  type ShiftLightLayout,
} from './driverDashCalculations';

const lap = (fuelUsed: number, overrides: Partial<FuelLapData> = {}) =>
  ({
    lapNumber: 1,
    fuelUsed,
    lapTime: 100,
    isGreenFlag: true,
    isValidForCalc: true,
    isOutLap: false,
    timestamp: 0,
    ...overrides,
  }) satisfies FuelLapData;

describe('getFuelPerLap', () => {
  it('averages the five most recent clean laps, newest first', () => {
    const laps = [3, 3.2, 3.4, 3.2, 3.2, 9].map((fuel) => lap(fuel));
    expect(getFuelPerLap(laps)).toBeCloseTo(3.2);
  });

  it('skips out, in, towed and invalid laps', () => {
    const laps = [
      lap(1, { isOutLap: true }),
      lap(1, { isInLap: true }),
      lap(1, { wasTowed: true }),
      lap(1, { isValidForCalc: false }),
      lap(3),
    ];
    expect(getFuelPerLap(laps)).toBe(3);
  });

  it('prefers green-flag laps when there are any', () => {
    const laps = [lap(1.5, { isGreenFlag: false }), lap(3)];
    expect(getFuelPerLap(laps)).toBe(3);
  });

  it('uses caution laps when there is nothing else', () => {
    expect(getFuelPerLap([lap(1.5, { isGreenFlag: false })])).toBe(1.5);
  });

  it('falls back to the single-lap figure, then to nothing', () => {
    expect(getFuelPerLap([], 2.8)).toBe(2.8);
    expect(getFuelPerLap([])).toBeUndefined();
  });
});

describe('getFuelLapsRemaining', () => {
  it('divides fuel in the tank by fuel per lap', () => {
    expect(getFuelLapsRemaining(30, 3)).toBe(10);
  });

  it('is undefined without a usable fuel per lap', () => {
    expect(getFuelLapsRemaining(30, undefined)).toBeUndefined();
    expect(getFuelLapsRemaining(30, 0)).toBeUndefined();
    expect(getFuelLapsRemaining(undefined, 3)).toBeUndefined();
  });

  it('never goes below zero', () => {
    expect(getFuelLapsRemaining(-1, 3)).toBe(0);
  });
});

describe('getPositionChange', () => {
  it('is positive for places gained and negative for places lost', () => {
    expect(getPositionChange(10, 7)).toBe(3);
    expect(getPositionChange(3, 10)).toBe(-7);
  });

  it('is undefined without both positions', () => {
    expect(getPositionChange(undefined, 4)).toBeUndefined();
    expect(getPositionChange(4, 0)).toBeUndefined();
  });
});

describe('formatting', () => {
  it('names reverse and neutral', () => {
    expect(formatGear(-1)).toBe('R');
    expect(formatGear(0)).toBe('N');
    expect(formatGear(4)).toBe('4');
    expect(formatGear(undefined)).toBe('-');
  });

  it('formats lap times and blanks missing ones', () => {
    expect(formatLapTime(108.4)).toBe('1:48.400');
    expect(formatLapTime(0)).toBe('-:--.---');
    expect(formatLapTime(-1)).toBe('-:--.---');
  });

  it('signs deltas and clamps them', () => {
    expect(formatDelta(-0.35)).toBe('-0.35');
    expect(formatDelta(1.2)).toBe('+1.20');
    expect(formatDelta(0.001)).toBe('0.00');
    expect(formatDelta(250)).toBe('+99.99');
    expect(formatDelta(undefined)).toBe('-.--');
  });

  it('formats numbers with a placeholder', () => {
    expect(formatNumber(3.271, 2)).toBe('3.27');
    expect(formatNumber(undefined, 2)).toBe('--');
    expect(formatNumber(Number.NaN, 2)).toBe('--');
  });

  it('drops the alpha from car data colours', () => {
    expect(argbToRgb('#FF00FF00')).toBe('#00FF00');
    expect(argbToRgb('#22c55e')).toBe('#22c55e');
  });
});

describe('computeShiftLeds', () => {
  const thresholds = [8500, 5000, 6000, 7000, 8000];
  const colors = [
    '#FFFF0000',
    '#FF00FF00',
    '#FF00FF00',
    '#FFFFFF00',
    '#FFFF0000',
  ];

  it("lights each LED at the car's own RPM for the gear", () => {
    const leds = computeShiftLeds({
      rpm: 6500,
      gearRpmThresholds: thresholds,
      ledColors: colors,
      ledCount: 4,
      firstRpm: 0,
      shiftRpm: 0,
    });
    expect(leds.map((led) => led.lit)).toEqual([true, true, false, false]);
    expect(leds.map((led) => led.color)).toEqual([
      '#00FF00',
      '#00FF00',
      '#FFFF00',
      '#FF0000',
    ]);
  });

  it('lights nothing with the engine off', () => {
    const leds = computeShiftLeds({
      rpm: 0,
      gearRpmThresholds: [8500, 0, 0],
      ledColors: null,
      ledCount: 2,
      firstRpm: 0,
      shiftRpm: 0,
    });
    expect(leds.every((led) => !led.lit)).toBe(true);
  });

  it("spreads LEDs from the sim's first light to its shift RPM without car data", () => {
    const leds = computeShiftLeds({
      rpm: 7000,
      gearRpmThresholds: null,
      ledColors: null,
      ledCount: 10,
      firstRpm: 6000,
      shiftRpm: 8000,
    });
    expect(leds.filter((led) => led.lit)).toHaveLength(6);
    expect(leds[0].color).toBe('#22c55e');
    expect(leds[9].color).toBe('#ef4444');
  });

  it('starts at 70% of the shift RPM when the sim gives no first light', () => {
    const leds = computeShiftLeds({
      rpm: 7000,
      gearRpmThresholds: null,
      ledColors: null,
      ledCount: null,
      firstRpm: 0,
      shiftRpm: 10000,
    });
    expect(leds).toHaveLength(12);
    expect(leds[0].lit).toBe(true);
    expect(leds[1].lit).toBe(false);
  });

  it('shows dark LEDs when there is no shift RPM at all', () => {
    const leds = computeShiftLeds({
      rpm: 7000,
      gearRpmThresholds: null,
      ledColors: null,
      ledCount: 8,
      firstRpm: 0,
      shiftRpm: 0,
    });
    expect(leds).toHaveLength(8);
    expect(leds.some((led) => led.lit)).toBe(false);
  });
});

describe('custom shift light patterns', () => {
  const custom = (
    overrides: Partial<ShiftLightLayout> = {}
  ): ShiftLightLayout => ({
    pattern: 'custom',
    count: 6,
    startPercent: 50,
    fill: 'leftToRight',
    colors: 'classic',
    lowColor: '#000001',
    midColor: '#000002',
    highColor: '#000003',
    ...overrides,
  });
  const input = (
    overrides: Partial<ShiftLightInput> = {}
  ): ShiftLightInput => ({
    rpm: 4000,
    gearRpmThresholds: null,
    ledColors: null,
    ledCount: 12,
    firstRpm: 0,
    shiftRpm: 6000,
    ...overrides,
  });
  const lit = (
    layout: ShiftLightLayout,
    overrides?: Partial<ShiftLightInput>
  ) => computeShiftLeds(input(overrides), layout).map((led) => led.lit);

  it('uses its own LED count and starts at the chosen share of the shift RPM', () => {
    expect(lit(custom({ count: 8 }), { shiftRpm: 8000, rpm: 6000 })).toEqual([
      true,
      true,
      true,
      true,
      true,
      false,
      false,
      false,
    ]);
    expect(
      lit(custom({ count: 8, startPercent: 80 }), { shiftRpm: 8000, rpm: 6000 })
    ).toEqual(Array(8).fill(false));
  });

  it('fills from the outside in', () => {
    expect(lit(custom({ fill: 'outsideIn' }))).toEqual([
      true,
      true,
      false,
      false,
      true,
      true,
    ]);
  });

  it('fills from the inside out, including an odd count', () => {
    expect(lit(custom({ fill: 'insideOut' }))).toEqual([
      false,
      true,
      true,
      true,
      true,
      false,
    ]);
    expect(lit(custom({ fill: 'insideOut', count: 5 }))).toEqual([
      false,
      true,
      true,
      true,
      false,
    ]);
  });

  it("follows the car's shift RPM for the gear when there is one", () => {
    const leds = computeShiftLeds(
      input({ rpm: 6000, gearRpmThresholds: [8000, 5000, 6000], ledCount: 2 }),
      custom({ count: 4 })
    );
    expect(leds.map((led) => led.lit)).toEqual([true, true, true, false]);
  });

  it('paints the first, middle and last LEDs in the chosen colours', () => {
    const leds = computeShiftLeds(
      input(),
      custom({ count: 10, colors: 'custom' })
    );
    expect(leds.map((led) => led.color)).toEqual([
      '#000001',
      '#000001',
      '#000001',
      '#000001',
      '#000001',
      '#000002',
      '#000002',
      '#000002',
      '#000003',
      '#000003',
    ]);
  });

  it("can use classic colours over the car's own pattern", () => {
    const leds = computeShiftLeds(
      {
        rpm: 6500,
        gearRpmThresholds: [8500, 5000, 6000, 7000, 8000],
        ledColors: [
          '#FFFF0000',
          '#FF0000FF',
          '#FF0000FF',
          '#FF0000FF',
          '#FF0000FF',
        ],
        ledCount: 4,
        firstRpm: 0,
        shiftRpm: 0,
      },
      { ...custom(), pattern: 'car', colors: 'classic' }
    );
    expect(leds.map((led) => led.color)).toEqual([
      '#22c55e',
      '#22c55e',
      '#eab308',
      '#ef4444',
    ]);
  });

  it('keeps car colours on an even spread when the car has no RPM pattern', () => {
    const leds = computeShiftLeds(
      input({
        ledCount: 4,
        ledColors: [
          '#FFFF0000',
          '#FF00FF00',
          '#FF00FF00',
          '#FFFFFF00',
          '#FFFF0000',
        ],
      }),
      { ...custom(), pattern: 'car', colors: 'car' }
    );
    expect(leds.map((led) => led.color)).toEqual([
      '#00FF00',
      '#00FF00',
      '#FFFF00',
      '#FF0000',
    ]);
  });
});

describe('resolveShiftLights', () => {
  const defaults = getWidgetDefaultConfig('driverdash').shiftLights;

  it('uses the defaults for a dashboard saved before the settings existed', () => {
    expect(resolveShiftLights(undefined, defaults)).toEqual(defaults);
  });

  it('keeps valid settings and replaces invalid ones', () => {
    expect(
      resolveShiftLights(
        {
          pattern: 'custom',
          count: 99.4,
          startPercent: 10,
          fill: 'sideways',
          shape: 'bar',
          size: 'big',
          glow: false,
          unlit: 'dim',
          colors: 'custom',
          lowColor: '#123abc',
          midColor: 'red',
          highColor: 42,
          flash: 'custom',
          flashColor: '#ffffff',
        },
        defaults
      )
    ).toEqual({
      ...defaults,
      pattern: 'custom',
      count: 24,
      startPercent: 40,
      shape: 'bar',
      glow: false,
      unlit: 'dim',
      colors: 'custom',
      lowColor: '#123abc',
      flash: 'custom',
      flashColor: '#ffffff',
    });
  });
});

describe('appearance settings', () => {
  it('maps accents to colours and falls back to blue', () => {
    expect(resolveAccent('red')).toBe('#ef4444');
    expect(resolveAccent('not-a-colour')).toBe('#3b82f6');
    expect(resolveAccent(undefined)).toBe('#3b82f6');
  });

  it('resolves the number font', () => {
    expect(resolveValueFont('overlay')).toBe('inherit');
    expect(resolveValueFont('digital')).toBe("'DSEG7 Classic', monospace");
    expect(resolveValueFont('teko')).toBe("'Teko Variable', sans-serif");
  });
});
