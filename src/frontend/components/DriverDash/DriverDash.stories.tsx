import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  ChannelSnapshotDecorator,
  TelemetryDecorator,
  sessionBarStorySnapshot,
  trackStateStorySnapshot,
} from '@irdashies/storybook';
import {
  DRIVER_DASH_ACCENTS,
  getWidgetDefaultConfig,
  type DriverDashConfig,
  type FuelProjectionSnapshot,
} from '@irdashies/types';
import { DriverDash, DriverDashView } from './DriverDash';
import { buildDemoFrame, useDriverDashDemo } from './hooks/useDriverDashDemo';

const defaultConfig = getWidgetDefaultConfig('driverdash');

const meta: Meta<typeof DriverDash> = {
  component: DriverDash,
  title: 'widgets/Driver Dash',
  decorators: [
    TelemetryDecorator(),
    ChannelSnapshotDecorator({
      'track-state.snapshot': { ...trackStateStorySnapshot, isOnTrack: true },
      'driver-controls.snapshot': {
        gear: 4,
        rpm: 6900,
        speed: 39.7,
        displayUnits: 1,
        shiftRpm: 7400,
        blinkRpm: 7600,
        version: 1,
      },
      'session-bar.snapshot': {
        ...sessionBarStorySnapshot,
        incidents: 2,
        lastLapTime: 108.4,
        bestLapTime: 108.383,
        playerClassPosition: 10,
        playerOverallPosition: 12,
      },
      'lap-log.snapshot': {
        lapCompleted: 13,
        currentLapTime: 52.1,
        lastLapTime: 108.4,
        bestLapTime: 108.383,
        carIdxBestLapTime: [],
        sessionNum: 2,
        sessionTime: 1500,
        playerTrackSurface: 3,
        incidentCount: 2,
        lapDistPct: 0.48,
        deltaToSessionLastLap: -0.1,
        deltaToSessionLastLapOk: true,
        deltaToSessionBestLap: -0.35,
        deltaToSessionBestLapOk: true,
        lapInvalidated: false,
        lastLapUnderCaution: false,
        version: 1,
      },
      'session-timing.snapshot': {
        sessionType: 'Race',
        state: 4,
        currentLap: 14,
        totalLaps: 30,
        time: 1500,
        timeTotal: 0,
        timeRemaining: 0,
        greenFlagTimestamp: 0,
        isFixedLapRace: true,
        totalRaceLaps: 30,
        totalRaceTime: 0,
        adjustedRaceTime: 0,
        sessionNum: 2,
        version: 1,
      },
      'fuel.projection': {
        fuelLevel: 76.6,
        lastLapUsage: 3.3,
        projectedLapUsage: 3.25,
        completedLaps: [3.25, 3.3, 3.24, 3.29, 3.27].map((fuelUsed, i) => ({
          lapNumber: 13 - i,
          fuelUsed,
          lapTime: 108.5,
          isGreenFlag: true,
          isValidForCalc: true,
          isOutLap: false,
          timestamp: 0,
        })),
      } as unknown as FuelProjectionSnapshot,
    }),
  ],
};
export default meta;
type Story = StoryObj<typeof DriverDash>;

const Frame = ({
  children,
  width = 760,
  height = 340,
}: {
  children: React.ReactNode;
  width?: number;
  height?: number;
}) => (
  <div
    style={{ width, height }}
    className="overlay-window overlay-theme-font-face-lato"
  >
    {children}
  </div>
);

export const Widget: Story = {
  render: () => (
    <Frame>
      <DriverDash />
    </Frame>
  ),
};

const withConfig = (
  overrides: Partial<DriverDashConfig>
): DriverDashConfig => ({
  ...defaultConfig,
  ...overrides,
});

const staticFrame = buildDemoFrame({ rpm: 7300, gear: 4 }, false);

export const Preview: Story = {
  render: () => (
    <Frame>
      <DriverDashView config={defaultConfig} frame={staticFrame} />
    </Frame>
  ),
};

export const ShiftFlash: Story = {
  render: () => (
    <Frame>
      <DriverDashView
        config={defaultConfig}
        frame={buildDemoFrame({ rpm: 7900, gear: 4 }, true)}
      />
    </Frame>
  ),
};

export const DigitalFont: Story = {
  render: () => (
    <Frame>
      <DriverDashView
        config={withConfig({ valueFont: 'digital', accentColor: 'cyan' })}
        frame={staticFrame}
      />
    </Frame>
  ),
};

export const WithRpm: Story = {
  render: () => (
    <Frame>
      <DriverDashView
        config={withConfig({ showRpm: true, accentColor: 'orange' })}
        frame={staticFrame}
      />
    </Frame>
  ),
};

export const AllAccents: Story = {
  render: () => (
    <div className="grid grid-cols-2 gap-4">
      {DRIVER_DASH_ACCENTS.map((accentColor) => (
        <Frame key={accentColor} width={420} height={190}>
          <DriverDashView
            config={withConfig({ accentColor })}
            frame={staticFrame}
          />
        </Frame>
      ))}
    </div>
  ),
};

const AnimatedDemo = () => {
  const frame = useDriverDashDemo();
  return <DriverDashView config={defaultConfig} frame={frame} />;
};

export const Animated: Story = {
  render: () => (
    <Frame>
      <AnimatedDemo />
    </Frame>
  ),
};

export const CarSetupTiles: Story = {
  render: () => (
    <Frame>
      <DriverDashView
        config={withConfig({
          accentColor: 'orange',
          tiles: {
            leftA: 'brakeBias',
            leftB: 'tc',
            leftWide: 'tyreTemps',
            rightA: 'abs',
            rightB: 'waterTemp',
            rightWide: 'currentLap',
            bottomLeft: 'oilTemp',
            bottomCenter: 'fuelLevel',
            bottomRight: 'trackTemp',
          },
        })}
        frame={staticFrame}
      />
    </Frame>
  ),
};

export const RaceGapTiles: Story = {
  render: () => (
    <Frame>
      <DriverDashView
        config={withConfig({
          accentColor: 'red',
          tiles: {
            leftA: 'gapAhead',
            leftB: 'speed',
            leftWide: 'lastLap',
            rightA: 'deltaLast',
            rightB: 'gapBehind',
            rightWide: 'sessionTime',
            bottomLeft: 'position',
            bottomCenter: 'lap',
            bottomRight: 'fuelLaps',
          },
        })}
        frame={staticFrame}
      />
    </Frame>
  ),
};

export const HiddenTiles: Story = {
  render: () => (
    <Frame>
      <DriverDashView
        config={withConfig({
          accentColor: 'green',
          tiles: {
            leftA: 'hidden',
            leftB: 'speed',
            leftWide: 'lastLap',
            rightA: 'deltaBest',
            rightB: 'hidden',
            rightWide: 'hidden',
            bottomLeft: 'hidden',
            bottomCenter: 'position',
            bottomRight: 'hidden',
          },
        })}
        frame={staticFrame}
      />
    </Frame>
  ),
};

export const ImperialUnits: Story = {
  render: () => (
    <Frame>
      <DriverDashView
        config={withConfig({
          speedUnits: 'mph',
          fuelUnits: 'gal',
          temperatureUnits: 'F',
          tiles: {
            ...defaultConfig.tiles,
            leftA: 'fuelLevel',
            rightB: 'waterTemp',
            bottomLeft: 'airTemp',
          },
        })}
        frame={staticFrame}
      />
    </Frame>
  ),
};

export const TyreTemps: Story = {
  render: () => (
    <Frame>
      <DriverDashView
        config={withConfig({
          accentColor: 'cyan',
          tiles: {
            ...defaultConfig.tiles,
            leftA: 'tyreTemps',
            rightWide: 'tyreTemps',
            bottomCenter: 'tyreTemps',
          },
        })}
        frame={staticFrame}
      />
    </Frame>
  ),
};

const withShiftLights = (
  shiftLights: Partial<DriverDashConfig['shiftLights']>,
  overrides: Partial<DriverDashConfig> = {}
): DriverDashConfig =>
  withConfig({
    ...overrides,
    shiftLights: { ...defaultConfig.shiftLights, ...shiftLights },
  });

const shiftLightFrame = (config: DriverDashConfig, rpm = 7000) =>
  buildDemoFrame({ rpm, gear: 4 }, false, config.shiftLights);

const ShiftLightStory = ({ config }: { config: DriverDashConfig }) => (
  <Frame>
    <DriverDashView config={config} frame={shiftLightFrame(config)} />
  </Frame>
);

export const BarShiftLights: Story = {
  render: () => (
    <ShiftLightStory
      config={withShiftLights({
        pattern: 'custom',
        count: 16,
        shape: 'bar',
        size: 70,
        glow: false,
        unlit: 'dim',
      })}
    />
  ),
};

export const OutsideInCustomColours: Story = {
  render: () => (
    <ShiftLightStory
      config={withShiftLights(
        {
          pattern: 'custom',
          count: 10,
          fill: 'outsideIn',
          shape: 'square',
          size: 130,
          colors: 'custom',
          lowColor: '#38bdf8',
          midColor: '#a855f7',
          highColor: '#f43f5e',
        },
        { accentColor: 'purple' }
      )}
    />
  ),
};

export const InsideOutHiddenUnlit: Story = {
  render: () => (
    <ShiftLightStory
      config={withShiftLights({
        pattern: 'custom',
        count: 14,
        fill: 'insideOut',
        unlit: 'hidden',
      })}
    />
  ),
};

export const CustomFlashColour: Story = {
  render: () => {
    const config = withShiftLights({ flash: 'custom', flashColor: '#38bdf8' });
    return (
      <Frame>
        <DriverDashView
          config={config}
          frame={buildDemoFrame(
            { rpm: 7900, gear: 4 },
            true,
            config.shiftLights
          )}
        />
      </Frame>
    );
  },
};
