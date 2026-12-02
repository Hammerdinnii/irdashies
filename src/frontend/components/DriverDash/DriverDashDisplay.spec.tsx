import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import {
  DriverDashDisplay,
  driverDashPropsEqual,
  type DriverDashDisplayProps,
} from './DriverDashDisplay';
import type { DriverDashTileContents } from './driverDashFields';

const tiles = (
  overrides: Partial<DriverDashTileContents> = {}
): DriverDashTileContents => ({
  leftA: { label: 'Fuel / Lap', value: '3.27' },
  leftB: { label: 'km/h', value: '143' },
  leftWide: { label: 'Last', value: '1:48.400' },
  rightA: { label: 'Delta to Best', value: '-0.35', color: '#22c55e' },
  rightB: { label: 'Fuel Laps', value: '23.4' },
  rightWide: { label: 'Best', value: '1:48.383' },
  bottomLeft: { label: 'Incidents', value: '2', suffix: 'x' },
  bottomCenter: { label: 'Lap', value: '14', suffix: '/30' },
  bottomRight: { label: 'Position', value: '10', prefix: 'P', change: -7 },
  ...overrides,
});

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
  tiles: tiles(),
  ...overrides,
});

const litLeds = () =>
  within(screen.getByTestId('driverdash-shift-lights'))
    .getAllByRole('generic', { hidden: true })
    .filter((led) => led.dataset.lit === 'true');

const tile = (slot: string) => screen.getByTestId(`driverdash-tile-${slot}`);

describe('DriverDashDisplay', () => {
  it('shows every tile with its label', () => {
    render(<DriverDashDisplay {...props()} />);

    expect(screen.getByTestId('driverdash-gear')).toHaveTextContent('4');
    expect(tile('leftA')).toHaveTextContent('3.27Fuel / Lap');
    expect(tile('leftB')).toHaveTextContent('143km/h');
    expect(tile('leftWide')).toHaveTextContent('Last1:48.400');
    expect(tile('rightA')).toHaveTextContent('-0.35Delta to Best');
    expect(tile('rightB')).toHaveTextContent('23.4Fuel Laps');
    expect(tile('rightWide')).toHaveTextContent('Best1:48.383');
    expect(tile('bottomLeft')).toHaveTextContent('2xIncidents');
    expect(tile('bottomCenter')).toHaveTextContent('14/30Lap');
    expect(tile('bottomRight')).toHaveTextContent('7P10Position');
  });

  it('colours a value when the tile asks', () => {
    render(<DriverDashDisplay {...props()} />);
    expect(within(tile('rightA')).getByText('-0.35')).toHaveStyle({
      color: '#22c55e',
    });
  });

  it('leaves out hidden tiles and the bottom row when all of it is hidden', () => {
    render(
      <DriverDashDisplay
        {...props({
          tiles: tiles({
            leftA: null,
            rightWide: null,
            bottomLeft: null,
            bottomCenter: null,
            bottomRight: null,
          }),
        })}
      />
    );
    expect(
      screen.queryByTestId('driverdash-tile-leftA')
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId('driverdash-tile-rightWide')
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId('driverdash-tile-bottomCenter')
    ).not.toBeInTheDocument();
    expect(tile('leftB')).toBeInTheDocument();
    expect(tile('rightA')).toBeInTheDocument();
  });

  it('draws tyre temperatures as four corners', () => {
    render(
      <DriverDashDisplay
        {...props({
          tiles: tiles({
            leftWide: {
              label: 'Tyres °C',
              value: '',
              tyres: ['84', '86', '81', '83'],
            },
          }),
        })}
      />
    );
    const corners = within(tile('leftWide')).getByTestId('driverdash-tyres');
    expect(corners).toHaveTextContent('84868183');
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

  it('draws the LEDs in the chosen shape', () => {
    render(<DriverDashDisplay {...props({ ledShape: 'bar' })} />);
    expect(screen.getByTestId('driverdash-shift-lights')).toHaveAttribute(
      'data-shape',
      'bar'
    );
  });

  it('can hide unlit LEDs and turn the glow off', () => {
    render(
      <DriverDashDisplay {...props({ ledUnlit: 'hidden', ledGlow: false })} />
    );
    const leds = within(
      screen.getByTestId('driverdash-shift-lights')
    ).getAllByRole('generic', { hidden: true });
    expect(leds[2]).toHaveStyle({ backgroundColor: 'rgba(0, 0, 0, 0)' });
    expect(leds[0].style.boxShadow).toBe('none');
  });

  it('glows lit LEDs by default', () => {
    render(<DriverDashDisplay {...props()} />);
    const leds = within(
      screen.getByTestId('driverdash-shift-lights')
    ).getAllByRole('generic', { hidden: true });
    expect(leds[0].style.boxShadow).toContain('1.6cqmin');
    expect(leds[2].style.boxShadow).toBe('none');
  });

  it('hides the position change when there is none', () => {
    render(
      <DriverDashDisplay
        {...props({
          tiles: tiles({
            bottomRight: { label: 'Position', value: '10', prefix: 'P' },
          }),
        })}
      />
    );
    expect(screen.queryByTestId('driverdash-change')).not.toBeInTheDocument();
  });

  it('shows the RPM under the gear when asked', () => {
    render(<DriverDashDisplay {...props({ showRpm: true })} />);
    expect(screen.getByTestId('driverdash-rpm')).toHaveTextContent('7300');
  });
});

describe('driverDashPropsEqual', () => {
  it('treats freshly built but identical tiles and LEDs as equal', () => {
    expect(driverDashPropsEqual(props(), props())).toBe(true);
  });

  it('notices a changed tile value or LED', () => {
    expect(
      driverDashPropsEqual(
        props(),
        props({ tiles: tiles({ leftB: { label: 'km/h', value: '144' } }) })
      )
    ).toBe(false);
    expect(
      driverDashPropsEqual(
        props(),
        props({
          leds: [
            { color: '#22c55e', lit: true },
            { color: '#eab308', lit: true },
            { color: '#ef4444', lit: true },
          ],
        })
      )
    ).toBe(false);
    expect(driverDashPropsEqual(props(), props({ gear: '5' }))).toBe(false);
  });
});
