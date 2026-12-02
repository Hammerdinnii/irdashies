import { useDashboard } from '@irdashies/context';
import {
  getWidgetDefaultConfig,
  type DashboardWidget,
  type DriverDashConfig,
} from '@irdashies/types';

const SETTING_ID = 'driverdash';
const DEFAULT_CONFIG = getWidgetDefaultConfig(SETTING_ID);

export const useDriverDashSettings = (): DriverDashConfig => {
  const { currentDashboard } = useDashboard();
  const widget = currentDashboard?.widgets?.find(
    (w: DashboardWidget) => w.id === SETTING_ID
  );
  return {
    ...DEFAULT_CONFIG,
    ...(widget?.config as Partial<DriverDashConfig> | undefined),
  };
};
