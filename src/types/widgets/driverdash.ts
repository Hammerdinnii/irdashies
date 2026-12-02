import { FONT_OPTIONS } from '../fonts';
import { defineWidgetManifest } from './types';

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
    showRpm: false,
    positionMode: 'class',
    speedUnits: 'auto',
    fuelUnits: 'auto',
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
      description:
        "Uses the LED points from the car's real dash where the car is known, otherwise the sim's shift RPM.",
    },
    flashGearAtShift: {
      type: 'boolean',
      label: 'Flash Gear at Shift Point',
    },
    showRpm: { type: 'boolean', label: 'Show RPM Under Gear' },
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
    showOnlyWhenOnTrack: {
      type: 'boolean',
      label: 'Show only when on track',
      description: 'If enabled, the dash is only shown while driving',
    },
  },
});
