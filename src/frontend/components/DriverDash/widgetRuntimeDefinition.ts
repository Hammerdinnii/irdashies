import type { WidgetRuntimeDefinition } from '../../widgetRuntime';

export default {
  id: 'driverdash',
  sessionData: true,
  channels: [
    'driver-controls.snapshot',
    'track-state.snapshot',
    'session-bar.snapshot',
    'lap-log.snapshot',
    'session-timing.snapshot',
    'fuel.projection',
    'car-systems.snapshot',
    'car-condition.snapshot',
    'relative-gaps.snapshot',
    'standings.snapshot',
  ],
  ratePreset: 'driverFocused',
  channelRates: {
    'track-state.snapshot': 5,
    'session-bar.snapshot': 5,
    'lap-log.snapshot': 10,
    'session-timing.snapshot': 2,
    'fuel.projection': 2,
    'car-systems.snapshot': 2,
    'car-condition.snapshot': 1,
    'relative-gaps.snapshot': 5,
    'standings.snapshot': 2,
  },
} satisfies WidgetRuntimeDefinition;
