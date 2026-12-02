import { useStoredTab } from '../hooks/useStoredTab';
import { BaseSettingsSection } from '../components/BaseSettingsSection';
import {
  getWidgetDefaultConfig,
  type DriverDashWidgetSettings,
} from '@irdashies/types';
import { useDashboard } from '@irdashies/context';
import { SessionVisibility } from '../components/SessionVisibility';
import { SettingsSection } from '../components/SettingSection';
import { SettingDivider } from '../components/SettingDivider';
import { TabButton } from '../components/TabButton';
import { SettingsTabBar } from '../components/SettingsTabBar';
import { SettingProps, settingPropFor } from '../components/SettingProp';

const SETTING_ID = 'driverdash';
const SettingProp = settingPropFor(SETTING_ID);
const defaultConfig = getWidgetDefaultConfig(SETTING_ID);

export const DriverDashSettings = () => {
  const { currentDashboard } = useDashboard();
  const savedSettings = currentDashboard?.widgets.find(
    (w) => w.id === SETTING_ID
  ) as DriverDashWidgetSettings | undefined;
  const settings: DriverDashWidgetSettings = {
    enabled: savedSettings?.enabled ?? false,
    config: {
      ...defaultConfig,
      ...(savedSettings?.config as
        Partial<DriverDashWidgetSettings['config']> | undefined),
    },
  };

  const [activeTab, setActiveTab] = useStoredTab('driverdashTab', [
    'display',
    'options',
    'visibility',
  ]);

  if (!currentDashboard) {
    return <>Loading...</>;
  }

  return (
    <BaseSettingsSection
      title="Driver Dash"
      description="A full driver dash in the overlay, so you do not need a separate dash app. Shift lights follow the LED points of the car's real dash where the car is known, and custom shift points set on the Tachometer page are used for the shift flash."
      settings={settings}
      widgetId={SETTING_ID}
    >
      {(handleConfigChange) => (
        <SettingProps
          widget={SETTING_ID}
          config={settings.config}
          onChange={handleConfigChange}
        >
          <div className="space-y-6">
            <SettingsTabBar>
              <TabButton
                id="display"
                activeTab={activeTab}
                setActiveTab={setActiveTab}
              >
                Display
              </TabButton>
              <TabButton
                id="options"
                activeTab={activeTab}
                setActiveTab={setActiveTab}
              >
                Data
              </TabButton>
              <TabButton
                id="visibility"
                activeTab={activeTab}
                setActiveTab={setActiveTab}
              >
                Visibility
              </TabButton>
            </SettingsTabBar>

            {activeTab === 'display' && (
              <SettingsSection title="Display" scaleWidgetId={SETTING_ID}>
                <SettingProp path="accentColor" />
                <SettingProp path="valueFont" />
                <SettingProp path="background.opacity" />
                <SettingDivider />
                <SettingProp path="showShiftLights" />
                <SettingProp path="flashGearAtShift" />
                <SettingProp path="showRpm" />
              </SettingsSection>
            )}

            {activeTab === 'options' && (
              <SettingsSection title="Data">
                <SettingProp path="positionMode" />
                <SettingProp path="speedUnits" />
                <SettingProp path="fuelUnits" />
              </SettingsSection>
            )}

            {activeTab === 'visibility' && (
              <SettingsSection title="Session Visibility">
                <SessionVisibility
                  sessionVisibility={settings.config.sessionVisibility}
                  handleConfigChange={handleConfigChange}
                />

                <SettingDivider />

                <SettingProp path="showOnlyWhenOnTrack" />
              </SettingsSection>
            )}
          </div>
        </SettingProps>
      )}
    </BaseSettingsSection>
  );
};
