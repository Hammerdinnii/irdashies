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
  ],
  ratePreset: 'driverFocused',
  channelRates: {
    'track-state.snapshot': 5,
    'session-bar.snapshot': 5,
    'lap-log.snapshot': 10,
    'session-timing.snapshot': 2,
    'fuel.projection': 2,
  },
} satisfies WidgetRuntimeDefinition;
