import { useStoredTab } from '../hooks/useStoredTab';
import { BaseSettingsSection } from '../components/BaseSettingsSection';
import {
  DRIVER_DASH_FIELD_OPTIONS,
  DRIVER_DASH_TILE_SLOTS,
  getWidgetDefaultConfig,
  type DriverDashField,
  type DriverDashTiles,
  type DriverDashTileSlot,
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

const FIELD_NAMES = new Map<DriverDashField, string>(
  DRIVER_DASH_FIELD_OPTIONS.map(({ value, label }) => [
    value,
    value === 'hidden' ? 'Hidden' : label.slice(label.indexOf(': ') + 2),
  ])
);

const DiagramTile = ({
  tiles,
  slot,
  className = '',
}: {
  tiles: DriverDashTiles;
  slot: DriverDashTileSlot;
  className?: string;
}) => {
  const field = tiles[slot];
  const hidden = field === 'hidden';
  return (
    <div
      data-testid={`tile-diagram-${slot}`}
      className={`flex min-w-0 items-center justify-center rounded border px-1 py-1.5 text-center text-[11px] leading-tight ${
        hidden
          ? 'border-dashed border-slate-600 text-slate-500'
          : 'border-slate-500 bg-slate-900 text-slate-200'
      } ${className}`}
    >
      {FIELD_NAMES.get(field)}
    </div>
  );
};

const COLOR_FIELDS = [
  ['lowColor', 'First LEDs Colour'],
  ['midColor', 'Middle LEDs Colour'],
  ['highColor', 'Last LEDs Colour'],
] as const;

const ColorSetting = ({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (color: string) => void;
}) => (
  <label className="flex items-center justify-between">
    <span className="text-md text-slate-300">{label}</span>
    <input
      type="color"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="h-8 w-12 cursor-pointer rounded bg-slate-700"
    />
  </label>
);

const TileLayoutDiagram = ({ tiles }: { tiles: DriverDashTiles }) => (
  <div
    aria-label="Tile layout"
    role="figure"
    className="mx-auto flex max-w-md flex-col gap-1.5 rounded-lg border border-slate-700 bg-slate-950/60 p-2"
  >
    <div className="grid grid-cols-[38fr_22fr_38fr] gap-1.5">
      <div className="grid grid-cols-2 gap-1.5">
        <DiagramTile tiles={tiles} slot="leftA" />
        <DiagramTile tiles={tiles} slot="leftB" />
        <DiagramTile tiles={tiles} slot="leftWide" className="col-span-2" />
      </div>
      <div className="flex items-center justify-center text-2xl font-bold text-slate-400">
        Gear
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        <DiagramTile tiles={tiles} slot="rightA" />
        <DiagramTile tiles={tiles} slot="rightB" />
        <DiagramTile tiles={tiles} slot="rightWide" className="col-span-2" />
      </div>
    </div>
    <div className="grid grid-cols-3 gap-1.5">
      <DiagramTile tiles={tiles} slot="bottomLeft" />
      <DiagramTile tiles={tiles} slot="bottomCenter" />
      <DiagramTile tiles={tiles} slot="bottomRight" />
    </div>
  </div>
);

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
      tiles: {
        ...defaultConfig.tiles,
        ...savedSettings?.config?.tiles,
      },
      shiftLights: {
        ...defaultConfig.shiftLights,
        ...savedSettings?.config?.shiftLights,
      },
    },
  };
  const { shiftLights } = settings.config;

  const [activeTab, setActiveTab] = useStoredTab('driverdashTab', [
    'display',
    'shiftLights',
    'tiles',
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
                id="shiftLights"
                activeTab={activeTab}
                setActiveTab={setActiveTab}
              >
                Shift Lights
              </TabButton>
              <TabButton
                id="tiles"
                activeTab={activeTab}
                setActiveTab={setActiveTab}
              >
                Tiles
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
                <SettingProp path="showRpm" />
              </SettingsSection>
            )}

            {activeTab === 'shiftLights' && (
              <SettingsSection title="Shift Lights">
                <SettingProp path="showShiftLights" />
                <SettingProp path="flashGearAtShift" />
                <SettingDivider />
                <SettingProp path="shiftLights.pattern" />
                {shiftLights.pattern === 'custom' && (
                  <>
                    <SettingProp path="shiftLights.count" />
                    <SettingProp path="shiftLights.startPercent" />
                    <SettingProp path="shiftLights.fill" />
                  </>
                )}
                <SettingDivider />
                <SettingProp path="shiftLights.shape" />
                <SettingProp path="shiftLights.size" />
                <SettingProp path="shiftLights.glow" />
                <SettingProp path="shiftLights.unlit" />
                <SettingDivider />
                <SettingProp path="shiftLights.colors" />
                {shiftLights.colors === 'custom' &&
                  COLOR_FIELDS.map(([key, label]) => (
                    <ColorSetting
                      key={key}
                      label={label}
                      value={shiftLights[key]}
                      onChange={(color) =>
                        handleConfigChange({
                          shiftLights: { ...shiftLights, [key]: color },
                        })
                      }
                    />
                  ))}
                <SettingProp path="shiftLights.flash" />
                {shiftLights.flash === 'custom' && (
                  <ColorSetting
                    label="Custom Flash Colour"
                    value={shiftLights.flashColor}
                    onChange={(flashColor) =>
                      handleConfigChange({
                        shiftLights: { ...shiftLights, flashColor },
                      })
                    }
                  />
                )}
              </SettingsSection>
            )}

            {activeTab === 'tiles' && (
              <SettingsSection title="Tiles">
                <p className="text-sm text-slate-400">
                  Choose what each tile around the gear shows. A hidden tile
                  gives its space to the tiles next to it. In iRacing, tyre
                  temperatures only update while you are in the pits.
                </p>
                <TileLayoutDiagram tiles={settings.config.tiles} />
                {DRIVER_DASH_TILE_SLOTS.map((slot) => (
                  <SettingProp key={slot} path={`tiles.${slot}`} />
                ))}
              </SettingsSection>
            )}

            {activeTab === 'options' && (
              <SettingsSection title="Data">
                <SettingProp path="positionMode" />
                <SettingProp path="speedUnits" />
                <SettingProp path="fuelUnits" />
                <SettingProp path="temperatureUnits" />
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
