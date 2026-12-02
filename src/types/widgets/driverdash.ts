import { FONT_OPTIONS } from '../fonts';
import {
  DRIVER_DASH_FIELD_OPTIONS,
  DRIVER_DASH_TILE_SLOT_LABELS,
  type DriverDashTileSlot,
} from '../widgetConfigs';
import { defineWidgetManifest } from './types';

const tile = (slot: DriverDashTileSlot) =>
  ({
    type: 'enum',
    label: DRIVER_DASH_TILE_SLOT_LABELS[slot],
    control: 'select',
    options: DRIVER_DASH_FIELD_OPTIONS,
  }) as const;

export default defineWidgetManifest({
  id: 'driverdash',
  simulators: ['iracing', 'lmu'],
  name: 'Driver Dash',
  category: 'Car & Controls',
  enabled: false,
  layout: {
    x: 580,
    y: 640,
    width: 760,
    height: 340,
  },
  config: {
    accentColor: 'blue',
    valueFont: 'teko',
    showShiftLights: true,
    flashGearAtShift: true,
    shiftLights: {
      pattern: 'car',
      count: 12,
      startPercent: 70,
      fill: 'leftToRight',
      shape: 'circle',
      size: 100,
      glow: true,
      unlit: 'dark',
      colors: 'car',
      lowColor: '#22c55e',
      midColor: '#eab308',
      highColor: '#ef4444',
      flash: 'car',
      flashColor: '#a855f7',
    },
    showRpm: false,
    tiles: {
      leftA: 'fuelPerLap',
      leftB: 'speed',
      leftWide: 'lastLap',
      rightA: 'deltaBest',
      rightB: 'fuelLaps',
      rightWide: 'bestLap',
      bottomLeft: 'incidents',
      bottomCenter: 'lap',
      bottomRight: 'position',
    },
    positionMode: 'class',
    speedUnits: 'auto',
    fuelUnits: 'auto',
    temperatureUnits: 'auto',
    background: { opacity: 90 },
    showOnlyWhenOnTrack: false,
    sessionVisibility: {
      race: true,
      loneQualify: true,
      openQualify: true,
      practice: true,
      offlineTesting: true,
    },
  },
  properties: {
    'background.opacity': {
      type: 'number',
      label: 'Background Opacity',
      min: 0,
      max: 100,
      step: 1,
      units: '%',
    },
    accentColor: {
      type: 'enum',
      label: 'Accent Colour',
      control: 'select',
      options: [
        { value: 'blue', label: 'Blue' },
        { value: 'cyan', label: 'Cyan' },
        { value: 'green', label: 'Green' },
        { value: 'lime', label: 'Lime' },
        { value: 'yellow', label: 'Yellow' },
        { value: 'orange', label: 'Orange' },
        { value: 'red', label: 'Red' },
        { value: 'pink', label: 'Pink' },
        { value: 'purple', label: 'Purple' },
        { value: 'white', label: 'White' },
      ],
    },
    valueFont: {
      type: 'enum',
      label: 'Number Font',
      description:
        'Font for the numbers on the dash. Labels use the overlay font.',
      control: 'select',
      options: [
        { value: 'overlay', label: 'Same as overlay font' },
        { value: 'digital', label: 'Digital (seven segment)' },
        ...FONT_OPTIONS.map((font) => ({ value: font.id, label: font.label })),
      ],
    },
    showShiftLights: {
      type: 'boolean',
      label: 'Show Shift Lights',
    },
    flashGearAtShift: {
      type: 'boolean',
      label: 'Flash Gear at Shift Point',
    },
    'shiftLights.pattern': {
      type: 'enum',
      label: 'Pattern',
      description:
        "Car's dash uses the LED points of the car's real dash where the car is known. Custom spreads your own number of LEDs up to the shift point.",
      options: [
        { value: 'car', label: "Car's dash" },
        { value: 'custom', label: 'Custom' },
      ],
    },
    'shiftLights.count': {
      type: 'number',
      label: 'Number of LEDs',
      min: 4,
      max: 24,
      step: 1,
    },
    'shiftLights.startPercent': {
      type: 'number',
      label: 'First LED Lights At',
      description: 'Percentage of the shift RPM.',
      min: 40,
      max: 98,
      step: 1,
      units: '%',
    },
    'shiftLights.fill': {
      type: 'enum',
      label: 'Fill Direction',
      options: [
        { value: 'leftToRight', label: 'Left to right' },
        { value: 'outsideIn', label: 'Outside in' },
        { value: 'insideOut', label: 'Inside out' },
      ],
    },
    'shiftLights.shape': {
      type: 'enum',
      label: 'Shape',
      options: [
        { value: 'circle', label: 'Round' },
        { value: 'square', label: 'Square' },
        { value: 'bar', label: 'Bar' },
      ],
    },
    'shiftLights.size': {
      type: 'number',
      label: 'LED Size',
      min: 50,
      max: 160,
      step: 5,
      units: '%',
    },
    'shiftLights.glow': { type: 'boolean', label: 'Glow' },
    'shiftLights.unlit': {
      type: 'enum',
      label: 'Unlit LEDs',
      options: [
        { value: 'dark', label: 'Dark' },
        { value: 'dim', label: 'Dim colour' },
        { value: 'hidden', label: 'Hidden' },
      ],
    },
    'shiftLights.colors': {
      type: 'enum',
      label: 'Colours',
      description:
        "Car colours come from the car's real dash where the car is known, and are green, yellow and red otherwise.",
      options: [
        { value: 'car', label: 'Car' },
        { value: 'classic', label: 'Green, yellow, red' },
        { value: 'custom', label: 'Custom' },
      ],
    },
    'shiftLights.flash': {
      type: 'enum',
      label: 'Shift Flash Colour',
      options: [
        { value: 'car', label: 'Car' },
        { value: 'custom', label: 'Custom' },
      ],
    },
    showRpm: { type: 'boolean', label: 'Show RPM Under Gear' },
    'tiles.leftA': tile('leftA'),
    'tiles.leftB': tile('leftB'),
    'tiles.leftWide': tile('leftWide'),
    'tiles.rightA': tile('rightA'),
    'tiles.rightB': tile('rightB'),
    'tiles.rightWide': tile('rightWide'),
    'tiles.bottomLeft': tile('bottomLeft'),
    'tiles.bottomCenter': tile('bottomCenter'),
    'tiles.bottomRight': tile('bottomRight'),
    positionMode: {
      type: 'enum',
      label: 'Position',
      options: [
        { value: 'class', label: 'Class' },
        { value: 'overall', label: 'Overall' },
      ],
    },
    speedUnits: {
      type: 'enum',
      label: 'Speed Units',
      options: [
        { value: 'auto', label: 'Sim setting' },
        { value: 'km/h', label: 'km/h' },
        { value: 'mph', label: 'mph' },
      ],
    },
    fuelUnits: {
      type: 'enum',
      label: 'Fuel Units',
      options: [
        { value: 'auto', label: 'Sim setting' },
        { value: 'L', label: 'Litres' },
        { value: 'gal', label: 'Gallons' },
      ],
    },
    temperatureUnits: {
      type: 'enum',
      label: 'Temperature Units',
      options: [
        { value: 'auto', label: 'Sim setting' },
        { value: 'C', label: '°C' },
        { value: 'F', label: '°F' },
      ],
    },
    showOnlyWhenOnTrack: {
      type: 'boolean',
      label: 'Show only when on track',
      description: 'If enabled, the dash is only shown while driving',
    },
  },
});
