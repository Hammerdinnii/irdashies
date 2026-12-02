import { memo, type CSSProperties, type ReactNode } from 'react';
import { CaretDownIcon, CaretUpIcon } from '@phosphor-icons/react';
import type { ShiftLed } from './driverDashCalculations';

export interface DriverDashDisplayProps {
  accent: string;
  opacity: number;
  valueFontFamily: string;
  /** Size multiplier for numbers, for faces drawn larger than their em. */
  valueScale?: number;
  showShiftLights: boolean;
  leds: readonly ShiftLed[];
  /** At or past the shift point: every LED blinks in the flash colour. */
  shiftFlashActive: boolean;
  /** The on half of the blink while shiftFlashActive. */
  shiftFlashOn: boolean;
  flashColor: string;
  flashGearAtShift: boolean;
  gear: string;
  showRpm: boolean;
  rpm: string;
  fuelPerLap: string;
  speed: string;
  speedUnit: string;
  lastLap: string;
  bestLap: string;
  delta: string;
  deltaSign: number;
  fuelLaps: string;
  incidents: string;
  lap: string;
  totalLaps?: string;
  position: string;
  positionChange?: number;
}

const DELTA_FASTER = '#22c55e';
const DELTA_SLOWER = '#ef4444';
const LED_OFF = '#1e293b';

const fit = (widthCq: number, heightCq: number) =>
  `min(${widthCq}cqw, ${heightCq}cqh)`;

const fitValue = (widthCq: number, heightCq: number) =>
  `calc(${fit(widthCq, heightCq)} * var(--dash-value-scale, 1))`;

const isNumeric = (text: string) => /^[\d.:+-]+$/.test(text);

const Panel = ({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) => (
  <div
    className={`rounded-[1.2cqmin] border-[0.35cqmin] ${className}`}
    style={{
      borderColor: 'var(--dash-accent)',
      boxShadow:
        '0 0 1.4cqmin color-mix(in srgb, var(--dash-accent) 55%, transparent), inset 0 0 1.4cqmin color-mix(in srgb, var(--dash-accent) 25%, transparent)',
    }}
  >
    {children}
  </div>
);

const Value = ({
  text,
  size,
  color,
}: {
  text: string;
  size: string;
  color?: string;
}) => (
  <span
    className="leading-none tabular-nums whitespace-nowrap"
    style={{
      fontSize: size,
      color,
      fontFamily: isNumeric(text) ? 'var(--dash-value-font)' : undefined,
      fontWeight: 700,
    }}
  >
    {text}
  </span>
);

const Label = ({ children }: { children: ReactNode }) => (
  <span
    className="uppercase tracking-wide text-slate-300 leading-none whitespace-nowrap font-semibold"
    style={{ fontSize: fit(1.8, 4) }}
  >
    {children}
  </span>
);

const Tile = ({
  label,
  children,
  testId,
}: {
  label: string;
  children: ReactNode;
  testId: string;
}) => (
  <div
    data-testid={testId}
    className="flex min-w-0 flex-col items-center justify-center gap-[1cqh] rounded-[0.8cqmin] border-[0.25cqmin] border-slate-600/70 bg-slate-950/80"
  >
    <div className="flex items-baseline gap-[0.6cqw]">{children}</div>
    <Label>{label}</Label>
  </div>
);

const LapTimeTile = ({
  label,
  time,
  testId,
}: {
  label: string;
  time: string;
  testId: string;
}) => (
  <div
    data-testid={testId}
    className="flex min-w-0 items-center justify-between gap-[1cqw] rounded-[0.8cqmin] border-[0.25cqmin] border-slate-600/70 bg-slate-950/80 px-[1.4cqw]"
  >
    <Label>{label}</Label>
    <Value text={time} size={fitValue(4.6, 10)} />
  </div>
);

const ShiftLights = ({
  leds,
  shiftFlashActive,
  shiftFlashOn,
  flashColor,
}: Pick<
  DriverDashDisplayProps,
  'leds' | 'shiftFlashActive' | 'shiftFlashOn' | 'flashColor'
>) => (
  <div
    data-testid="driverdash-shift-lights"
    className="flex h-[9cqh] shrink-0 items-center justify-center gap-[0.8cqw] px-[3cqw]"
  >
    {leds.map((led, index) => {
      const color = shiftFlashActive
        ? shiftFlashOn
          ? flashColor
          : LED_OFF
        : led.lit
          ? led.color
          : LED_OFF;
      const lit = color !== LED_OFF;
      return (
        <div
          key={index}
          data-lit={lit}
          className="aspect-square h-full max-h-[7cqh] rounded-full border-[0.2cqmin] border-slate-600"
          style={{
            backgroundColor: color,
            boxShadow: lit ? `0 0 1.6cqmin ${color}` : 'none',
          }}
        />
      );
    })}
  </div>
);

export const DriverDashDisplay = memo((props: DriverDashDisplayProps) => {
  const {
    accent,
    opacity,
    valueFontFamily,
    valueScale = 1,
    showShiftLights,
    shiftFlashActive,
    shiftFlashOn,
    flashGearAtShift,
    gear,
    positionChange,
    deltaSign,
  } = props;

  const gearFlashing = flashGearAtShift && shiftFlashActive;
  const gearColor = gearFlashing
    ? shiftFlashOn
      ? props.flashColor
      : '#ffffff'
    : '#ffffff';
  const deltaColor =
    deltaSign < 0 ? DELTA_FASTER : deltaSign > 0 ? DELTA_SLOWER : undefined;

  return (
    <div
      data-testid="driverdash"
      className="@container-[size] flex h-full w-full flex-col gap-[1.6cqh] overflow-hidden rounded-[1.4cqmin] bg-slate-950/(--bg-opacity) p-[1.6cqmin] text-white"
      style={
        {
          '--bg-opacity': `${opacity}%`,
          '--dash-accent': accent,
          '--dash-value-font': valueFontFamily,
          '--dash-value-scale': valueScale,
        } as CSSProperties
      }
    >
      {showShiftLights && (
        <ShiftLights
          leds={props.leds}
          shiftFlashActive={shiftFlashActive}
          shiftFlashOn={shiftFlashOn}
          flashColor={props.flashColor}
        />
      )}

      <Panel className="grid min-h-0 flex-[62] grid-cols-[38fr_22fr_38fr] gap-[1.2cqw] p-[1.2cqmin]">
        <div className="grid min-h-0 grid-rows-2 gap-[1.2cqh]">
          <div className="grid min-h-0 grid-cols-[1fr_1.35fr] gap-[1.2cqw]">
            <Tile label="Fuel / Lap" testId="driverdash-fuel-per-lap">
              <Value text={props.fuelPerLap} size={fitValue(4.6, 10)} />
            </Tile>
            <Tile label={props.speedUnit} testId="driverdash-speed">
              <Value text={props.speed} size={fitValue(5.6, 12)} />
            </Tile>
          </div>
          <LapTimeTile
            label="Last"
            time={props.lastLap}
            testId="driverdash-last"
          />
        </div>

        <div
          data-testid="driverdash-gear"
          data-flashing={gearFlashing}
          className="flex min-w-0 flex-col items-center justify-center"
        >
          <span
            className="leading-none font-black"
            style={{
              fontSize: isNumeric(gear) ? fitValue(20, 40) : fit(20, 40),
              color: gearColor,
              textShadow: gearFlashing
                ? `0 0 2cqmin ${props.flashColor}`
                : '0 0 1.6cqmin var(--dash-accent)',
              fontFamily: isNumeric(gear)
                ? 'var(--dash-value-font)'
                : undefined,
            }}
          >
            {gear}
          </span>
          {props.showRpm && (
            <span
              data-testid="driverdash-rpm"
              className="leading-none tabular-nums text-slate-300"
              style={{
                fontSize: fitValue(2.4, 5),
                fontFamily: 'var(--dash-value-font)',
              }}
            >
              {props.rpm}
            </span>
          )}
        </div>

        <div className="grid min-h-0 grid-rows-2 gap-[1.2cqh]">
          <div className="grid min-h-0 grid-cols-[1.35fr_1fr] gap-[1.2cqw]">
            <Tile label="Delta to Best" testId="driverdash-delta">
              <Value
                text={props.delta}
                size={fitValue(5.6, 12)}
                color={deltaColor}
              />
            </Tile>
            <Tile label="Fuel Laps" testId="driverdash-fuel-laps">
              <Value text={props.fuelLaps} size={fitValue(4.6, 10)} />
            </Tile>
          </div>
          <LapTimeTile
            label="Best"
            time={props.bestLap}
            testId="driverdash-best"
          />
        </div>
      </Panel>

      <Panel className="grid min-h-0 flex-[30] grid-cols-3 gap-[3cqw] px-[3cqw] py-[1.2cqmin]">
        <Tile label="Incidents" testId="driverdash-incidents">
          <Value text={props.incidents} size={fitValue(5.6, 12)} />
          <span
            className="font-bold leading-none"
            style={{ fontSize: fit(3.4, 7) }}
          >
            x
          </span>
        </Tile>
        <Tile label="Lap" testId="driverdash-lap">
          <Value text={props.lap} size={fitValue(5.6, 12)} />
          {props.totalLaps && (
            <span
              className="leading-none text-slate-300"
              style={{ fontSize: fit(3, 6.5) }}
            >
              /{props.totalLaps}
            </span>
          )}
        </Tile>
        <Tile label="Position" testId="driverdash-position">
          {positionChange !== undefined && positionChange !== 0 && (
            <span
              data-testid="driverdash-position-change"
              className="flex items-center self-center leading-none font-bold"
              style={{
                fontSize: fit(2.6, 5.5),
                color: positionChange > 0 ? DELTA_FASTER : DELTA_SLOWER,
              }}
            >
              {positionChange > 0 ? (
                <CaretUpIcon weight="fill" />
              ) : (
                <CaretDownIcon weight="fill" />
              )}
              {Math.abs(positionChange)}
            </span>
          )}
          <span
            className="font-bold leading-none"
            style={{ fontSize: fit(3.4, 7) }}
          >
            P
          </span>
          <Value text={props.position} size={fitValue(5.6, 12)} />
        </Tile>
      </Panel>
    </div>
  );
});

DriverDashDisplay.displayName = 'DriverDashDisplay';
