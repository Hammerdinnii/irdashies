import { useDashboard } from '@irdashies/context';
import {
  getWidgetDefaultConfig,
  type DashboardWidget,
  type DriverDashConfig,
} from '@irdashies/types';
import { resolveTiles } from '../driverDashFields';

const SETTING_ID = 'driverdash';
const DEFAULT_CONFIG = getWidgetDefaultConfig(SETTING_ID);

export const resolveDriverDashConfig = (
  saved: Partial<DriverDashConfig> | undefined
): DriverDashConfig => ({
  ...DEFAULT_CONFIG,
  ...saved,
  tiles: resolveTiles(saved?.tiles, DEFAULT_CONFIG.tiles),
});

export const useDriverDashSettings = (): DriverDashConfig => {
  const { currentDashboard } = useDashboard();
  const widget = currentDashboard?.widgets?.find(
    (w: DashboardWidget) => w.id === SETTING_ID
  );
  return resolveDriverDashConfig(
    widget?.config as Partial<DriverDashConfig> | undefined
  );
};
