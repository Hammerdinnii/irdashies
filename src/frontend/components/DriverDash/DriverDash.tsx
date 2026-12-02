import {
  useDashboard,
  useDrivingState,
  useSessionVisibility,
} from '@irdashies/context';
import type { DriverDashConfig } from '@irdashies/types';
import { DriverDashDisplay } from './DriverDashDisplay';
import { resolveAccent, resolveValueFont } from './driverDashCalculations';
import {
  useDriverDashData,
  type DriverDashValues,
} from './hooks/useDriverDashData';
import { useDriverDashDemo } from './hooks/useDriverDashDemo';
import { useDriverDashSettings } from './hooks/useDriverDashSettings';

const DIGITAL_VALUE_SCALE = 0.78;

interface DriverDashViewProps {
  config: DriverDashConfig;
  values: DriverDashValues;
}

export const DriverDashView = ({ config, values }: DriverDashViewProps) => (
  <DriverDashDisplay
    {...values}
    accent={resolveAccent(config.accentColor)}
    opacity={config.background?.opacity ?? 90}
    valueFontFamily={resolveValueFont(config.valueFont)}
    valueScale={config.valueFont === 'digital' ? DIGITAL_VALUE_SCALE : 1}
    showShiftLights={config.showShiftLights}
    flashGearAtShift={config.flashGearAtShift}
    showRpm={config.showRpm}
  />
);

const LiveDriverDash = ({ config }: { config: DriverDashConfig }) => {
  const values = useDriverDashData(config);
  return <DriverDashView config={config} values={values} />;
};

const DemoDriverDash = ({ config }: { config: DriverDashConfig }) => {
  const values = useDriverDashDemo();
  return <DriverDashView config={config} values={values} />;
};

export const DriverDash = () => {
  const config = useDriverDashSettings();
  const { isDemoMode } = useDashboard();
  const { isDriving } = useDrivingState();
  const sessionVisible = useSessionVisibility(config.sessionVisibility);

  if (isDemoMode) return <DemoDriverDash config={config} />;
  if (!sessionVisible) return null;
  if (config.showOnlyWhenOnTrack && !isDriving) return null;

  return <LiveDriverDash config={config} />;
};

DriverDash.displayName = 'DriverDash';
