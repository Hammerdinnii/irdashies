import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import {
  DriverDashDisplay,
  type DriverDashDisplayProps,
} from './DriverDashDisplay';

const props = (
  overrides: Partial<DriverDashDisplayProps> = {}
): DriverDashDisplayProps => ({
  accent: '#3b82f6',
  opacity: 90,
  valueFontFamily: 'inherit',
  showShiftLights: true,
  leds: [
    { color: '#22c55e', lit: true },
    { color: '#eab308', lit: true },
    { color: '#ef4444', lit: false },
  ],
  shiftFlashActive: false,
  shiftFlashOn: false,
  flashColor: '#a855f7',
  flashGearAtShift: true,
  gear: '4',
  showRpm: false,
  rpm: '7300',
  fuelPerLap: '3.27',
  speed: '143',
  speedUnit: 'km/h',
  lastLap: '1:48.400',
  bestLap: '1:48.383',
  delta: '-0.35',
  deltaSign: -1,
  fuelLaps: '23.4',
  incidents: '2',
  lap: '14',
  totalLaps: '30',
  position: '10',
  positionChange: -7,
  ...overrides,
});

const litLeds = () =>
  within(screen.getByTestId('driverdash-shift-lights'))
    .getAllByRole('generic', { hidden: true })
    .filter((led) => led.dataset.lit === 'true');

describe('DriverDashDisplay', () => {
  it('shows every reading', () => {
    render(<DriverDashDisplay {...props()} />);

    expect(screen.getByTestId('driverdash-gear')).toHaveTextContent('4');
    expect(screen.getByTestId('driverdash-fuel-per-lap')).toHaveTextContent(
      '3.27'
    );
    expect(screen.getByTestId('driverdash-speed')).toHaveTextContent('143km/h');
    expect(screen.getByTestId('driverdash-last')).toHaveTextContent('1:48.400');
    expect(screen.getByTestId('driverdash-best')).toHaveTextContent('1:48.383');
    expect(screen.getByTestId('driverdash-delta')).toHaveTextContent('-0.35');
    expect(screen.getByTestId('driverdash-fuel-laps')).toHaveTextContent(
      '23.4'
    );
    expect(screen.getByTestId('driverdash-incidents')).toHaveTextContent('2x');
    expect(screen.getByTestId('driverdash-lap')).toHaveTextContent('14/30');
    expect(screen.getByTestId('driverdash-position')).toHaveTextContent('7P10');
  });

  it('lights the LEDs that are lit', () => {
    render(<DriverDashDisplay {...props()} />);
    expect(litLeds()).toHaveLength(2);
  });

  it('flashes every LED and the gear at the shift point', () => {
    render(
      <DriverDashDisplay
        {...props({ shiftFlashActive: true, shiftFlashOn: true })}
      />
    );
    expect(litLeds()).toHaveLength(3);
    expect(screen.getByTestId('driverdash-gear')).toHaveAttribute(
      'data-flashing',
      'true'
    );
  });

  it('turns the LEDs off on the dark half of the flash', () => {
    render(
      <DriverDashDisplay
        {...props({ shiftFlashActive: true, shiftFlashOn: false })}
      />
    );
    expect(litLeds()).toHaveLength(0);
  });

  it('can leave the gear steady and hide the shift lights', () => {
    render(
      <DriverDashDisplay
        {...props({
          showShiftLights: false,
          flashGearAtShift: false,
          shiftFlashActive: true,
        })}
      />
    );
    expect(
      screen.queryByTestId('driverdash-shift-lights')
    ).not.toBeInTheDocument();
    expect(screen.getByTestId('driverdash-gear')).toHaveAttribute(
      'data-flashing',
      'false'
    );
  });

  it('hides the position change when there is none', () => {
    render(<DriverDashDisplay {...props({ positionChange: 0 })} />);
    expect(
      screen.queryByTestId('driverdash-position-change')
    ).not.toBeInTheDocument();
  });

  it('shows the RPM under the gear when asked', () => {
    render(<DriverDashDisplay {...props({ showRpm: true })} />);
    expect(screen.getByTestId('driverdash-rpm')).toHaveTextContent('7300');
  });
});
