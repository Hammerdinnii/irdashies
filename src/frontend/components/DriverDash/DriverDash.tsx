import {
  useDashboard,
  useDrivingState,
  useSessionVisibility,
} from '@irdashies/context';
import type { DriverDashConfig } from '@irdashies/types';
import { DriverDashDisplay } from './DriverDashDisplay';
import {
  formatGear,
  resolveAccent,
  resolveValueFont,
} from './driverDashCalculations';
import { buildTileContents, resolveUnits } from './driverDashFields';
import {
  useDriverDashData,
  type DriverDashFrame,
} from './hooks/useDriverDashData';
import { useDriverDashDemo } from './hooks/useDriverDashDemo';
import { useDriverDashSettings } from './hooks/useDriverDashSettings';

const DIGITAL_VALUE_SCALE = 0.78;

interface DriverDashViewProps {
  config: DriverDashConfig;
  frame: DriverDashFrame;
}

export const DriverDashView = ({ config, frame }: DriverDashViewProps) => {
  const { readings } = frame;
  const tiles = buildTileContents(
    config.tiles,
    readings,
    resolveUnits(config, readings.displayUnits)
  );
  const rpm = readings.rpm;
  const { shiftLights } = config;
  const flashColor =
    shiftLights.flash === 'custom' ? shiftLights.flashColor : frame.flashColor;

  return (
    <DriverDashDisplay
      accent={resolveAccent(config.accentColor)}
      opacity={config.background?.opacity ?? 90}
      valueFontFamily={resolveValueFont(config.valueFont)}
      valueScale={config.valueFont === 'digital' ? DIGITAL_VALUE_SCALE : 1}
      showShiftLights={config.showShiftLights}
      ledShape={shiftLights.shape}
      ledSize={shiftLights.size}
      ledGlow={shiftLights.glow}
      ledUnlit={shiftLights.unlit}
      leds={frame.leds}
      shiftFlashActive={frame.shiftFlashActive}
      shiftFlashOn={frame.shiftFlashOn}
      flashColor={flashColor}
      flashGearAtShift={config.flashGearAtShift}
      gear={formatGear(frame.gear)}
      showRpm={config.showRpm}
      rpm={rpm !== undefined && rpm > 0 ? String(Math.round(rpm)) : '0'}
      tiles={tiles}
    />
  );
};

const LiveDriverDash = ({ config }: { config: DriverDashConfig }) => {
  const frame = useDriverDashData(config);
  return <DriverDashView config={config} frame={frame} />;
};

const DemoDriverDash = ({ config }: { config: DriverDashConfig }) => {
  const frame = useDriverDashDemo(config.shiftLights);
  return <DriverDashView config={config} frame={frame} />;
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
