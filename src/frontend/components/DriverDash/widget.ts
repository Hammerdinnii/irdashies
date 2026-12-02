import { lazyWidget } from '@irdashies/domain/lazyWidget';
import type { WidgetModule } from '@irdashies/domain';

export default {
  id: 'driverdash',
  component: lazyWidget(() =>
    import('./DriverDash').then((module) => ({ default: module.DriverDash }))
  ),
} satisfies WidgetModule;
