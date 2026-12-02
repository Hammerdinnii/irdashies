import { memo, type CSSProperties, type ReactNode } from 'react';
import { CaretDownIcon, CaretUpIcon } from '@phosphor-icons/react';
import type {
  DriverDashShiftLights,
  DriverDashTileSlot,
} from '@irdashies/types';
import type { ShiftLed } from './driverDashCalculations';
import {
  DELTA_FASTER,
  DELTA_SLOWER,
  type DriverDashTileContents,
  type TileContent,
} from './driverDashFields';

export interface DriverDashDisplayProps {
  accent: string;
  opacity: number;
  valueFontFamily: string;
  /** Size multiplier for numbers, for faces drawn larger than their em. */
  valueScale?: number;
  showShiftLights: boolean;
  ledShape?: DriverDashShiftLights['shape'];
  /** % of the default LED size. */
  ledSize?: number;
  ledGlow?: boolean;
  ledUnlit?: DriverDashShiftLights['unlit'];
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
  tiles: DriverDashTileContents;
}

const LED_OFF = '#1e293b';

/** Approximate widths, in container units, of the areas tiles sit in. */
const SIDE_COLUMN_CQW = 36.5;
const BOTTOM_ROW_CQW = 92.6;
const TILE_GAP_CQW = 1.2;
const BOTTOM_GAP_CQW = 3;
const WIDE_TILE_PADDING_CQW = 4;
const LABEL_CHAR_CQW = 1.1;

/** How much of a tile's width text may take, and a bold digit's width in em. */
const FILL = 0.78;
const CHAR_EM = 0.6;

const STACKED_CAP = { width: 5.6, height: 12 };
const WIDE_CAP = { width: 4.6, height: 10 };

const fit = (widthCq: number, heightCq: number) =>
  `min(${widthCq}cqw, ${heightCq}cqh)`;

const fitValue = (widthCq: number, heightCq: number) =>
  `calc(${fit(widthCq, heightCq)} * var(--dash-value-scale, 1))`;

const isNumeric = (text: string) => /^[\d.:+-]+$/.test(text);

const textWidthInChars = (content: TileContent) =>
  content.value.length +
  (content.prefix ? 0.7 : 0) +
  (content.suffix ? content.suffix.length * 0.6 : 0) +
  (content.change ? 1.6 : 0);

const valueSize = (
  content: TileContent,
  budgetCqw: number,
  cap: { width: number; height: number }
) => {
  const chars = Math.max(textWidthInChars(content), 1);
  const width = Math.min(cap.width, (budgetCqw * FILL) / (chars * CHAR_EM));
  return fitValue(width, cap.height);
};

const TYRE_ROW_CHARS = 7;

const tyreSize = (budgetCqw: number, cap: { width: number; height: number }) =>
  fitValue(
    Math.min(cap.width * 0.9, (budgetCqw * FILL) / (TYRE_ROW_CHARS * CHAR_EM)),
    cap.height * 0.6
  );

const Panel = ({
  children,
  className = '',
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) => (
  <div
    className={`rounded-[1.2cqmin] border-[0.35cqmin] ${className}`}
    style={{
      borderColor: 'var(--dash-accent)',
      boxShadow:
        '0 0 1.4cqmin color-mix(in srgb, var(--dash-accent) 55%, transparent), inset 0 0 1.4cqmin color-mix(in srgb, var(--dash-accent) 25%, transparent)',
      ...style,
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

const TileValue = ({
  content,
  size,
  tyreFontSize,
}: {
  content: TileContent;
  size: string;
  tyreFontSize: string;
}) => {
  if (content.tyres) {
    return (
      <div
        data-testid="driverdash-tyres"
        className="grid grid-cols-2 gap-x-[1.4cqw] gap-y-[0.6cqh] justify-items-center"
      >
        {content.tyres.map((reading, corner) => (
          <Value key={corner} text={reading} size={tyreFontSize} />
        ))}
      </div>
    );
  }

  const { change } = content;
  return (
    <div className="flex items-baseline gap-[0.6cqw]">
      {change !== undefined && change !== 0 && (
        <span
          data-testid="driverdash-change"
          className="flex items-center self-center leading-none font-bold"
          style={{
            fontSize: `calc(${size} * 0.46)`,
            color: change > 0 ? DELTA_FASTER : DELTA_SLOWER,
          }}
        >
          {change > 0 ? (
            <CaretUpIcon weight="fill" />
          ) : (
            <CaretDownIcon weight="fill" />
          )}
          {Math.abs(change)}
        </span>
      )}
      {content.prefix && (
        <span
          className="font-bold leading-none"
          style={{ fontSize: `calc(${size} * 0.6)` }}
        >
          {content.prefix}
        </span>
      )}
      <Value text={content.value} size={size} color={content.color} />
      {content.suffix && (
        <span
          className="font-bold leading-none text-slate-300"
          style={{ fontSize: `calc(${size} * 0.58)` }}
        >
          {content.suffix}
        </span>
      )}
    </div>
  );
};

const TILE_FRAME =
  'min-w-0 min-h-0 overflow-hidden rounded-[0.8cqmin] border-[0.25cqmin] border-slate-600/70 bg-slate-950/80';

const StackedTile = ({
  slot,
  content,
  budgetCqw,
  grow = 1,
}: {
  slot: DriverDashTileSlot;
  content: TileContent;
  budgetCqw: number;
  grow?: number;
}) => (
  <div
    data-testid={`driverdash-tile-${slot}`}
    className={`flex flex-col items-center justify-center gap-[1cqh] ${TILE_FRAME}`}
    style={{ flexGrow: grow, flexBasis: 0 }}
  >
    <TileValue
      content={content}
      size={valueSize(content, budgetCqw, STACKED_CAP)}
      tyreFontSize={tyreSize(budgetCqw, STACKED_CAP)}
    />
    <Label>{content.label}</Label>
  </div>
);

const WideTile = ({
  slot,
  content,
}: {
  slot: DriverDashTileSlot;
  content: TileContent;
}) => {
  const budget =
    SIDE_COLUMN_CQW -
    WIDE_TILE_PADDING_CQW -
    content.label.length * LABEL_CHAR_CQW;
  return (
    <div
      data-testid={`driverdash-tile-${slot}`}
      className={`flex flex-1 items-center justify-between gap-[1cqw] px-[1.4cqw] ${TILE_FRAME}`}
    >
      <Label>{content.label}</Label>
      <TileValue
        content={content}
        size={valueSize(content, budget, WIDE_CAP)}
        tyreFontSize={tyreSize(budget, WIDE_CAP)}
      />
    </div>
  );
};

const SideColumn = ({
  tiles,
  first,
  second,
  wide,
  weights,
}: {
  tiles: DriverDashTileContents;
  first: DriverDashTileSlot;
  second: DriverDashTileSlot;
  wide: DriverDashTileSlot;
  weights: readonly [number, number];
}) => {
  const pair = [
    { slot: first, content: tiles[first], weight: weights[0] },
    { slot: second, content: tiles[second], weight: weights[1] },
  ].filter(
    (entry): entry is typeof entry & { content: TileContent } =>
      entry.content !== null
  );
  const wideContent = tiles[wide];
  const totalWeight = pair.reduce((sum, entry) => sum + entry.weight, 0);
  const rowWidth = SIDE_COLUMN_CQW - TILE_GAP_CQW * (pair.length - 1);

  return (
    <div className="flex min-h-0 min-w-0 flex-col gap-[1.2cqh]">
      {pair.length > 0 && (
        <div className="flex min-h-0 flex-1 gap-[1.2cqw]">
          {pair.map((entry) => (
            <StackedTile
              key={entry.slot}
              slot={entry.slot}
              content={entry.content}
              grow={entry.weight}
              budgetCqw={(rowWidth * entry.weight) / totalWeight}
            />
          ))}
        </div>
      )}
      {wideContent && (
        <div className="flex min-h-0 flex-1">
          <WideTile slot={wide} content={wideContent} />
        </div>
      )}
    </div>
  );
};

const BOTTOM_SLOTS = ['bottomLeft', 'bottomCenter', 'bottomRight'] as const;

const LED_STRIP_CQH = 9;

const ledShapeClass: Record<DriverDashShiftLights['shape'], string> = {
  circle: 'aspect-square h-[78%] rounded-full',
  square: 'aspect-square h-[78%] rounded-[22%]',
  bar: 'h-[62%] min-w-0 flex-1 rounded-[0.4cqmin]',
};

const unlitColor = (
  color: string,
  unlit: DriverDashShiftLights['unlit']
): string => {
  if (unlit === 'hidden') return 'transparent';
  if (unlit === 'dim') return `color-mix(in srgb, ${color} 22%, ${LED_OFF})`;
  return LED_OFF;
};

const ShiftLights = ({
  leds,
  shiftFlashActive,
  shiftFlashOn,
  flashColor,
  shape,
  size,
  glow,
  unlit,
}: Pick<
  DriverDashDisplayProps,
  'leds' | 'shiftFlashActive' | 'shiftFlashOn' | 'flashColor'
> & {
  shape: DriverDashShiftLights['shape'];
  size: number;
  glow: boolean;
  unlit: DriverDashShiftLights['unlit'];
}) => (
  <div
    data-testid="driverdash-shift-lights"
    data-shape={shape}
    className="flex shrink-0 items-center justify-center px-[3cqw]"
    style={{
      height: `${(LED_STRIP_CQH * size) / 100}cqh`,
      gap: shape === 'bar' ? '0.5cqw' : '0.8cqw',
    }}
  >
    {leds.map((led, index) => {
      const lit = shiftFlashActive ? shiftFlashOn : led.lit;
      const litColor = shiftFlashActive ? flashColor : led.color;
      const color = lit ? litColor : unlitColor(led.color, unlit);
      const hidden = !lit && unlit === 'hidden';
      return (
        <div
          key={index}
          data-lit={lit}
          className={`${ledShapeClass[shape]} border-[0.2cqmin] ${
            hidden ? 'border-transparent' : 'border-slate-600'
          }`}
          style={{
            backgroundColor: color,
            boxShadow: lit && glow ? `0 0 1.6cqmin ${color}` : 'none',
          }}
        />
      );
    })}
  </div>
);

const tileEqual = (a: TileContent | null, b: TileContent | null) =>
  a === b ||
  (a !== null &&
    b !== null &&
    a.label === b.label &&
    a.value === b.value &&
    a.color === b.color &&
    a.prefix === b.prefix &&
    a.suffix === b.suffix &&
    a.change === b.change &&
    (a.tyres === b.tyres ||
      (a.tyres !== undefined &&
        b.tyres !== undefined &&
        a.tyres.length === b.tyres.length &&
        a.tyres.every((reading, index) => reading === b.tyres?.[index]))));

const ledsEqual = (a: readonly ShiftLed[], b: readonly ShiftLed[]) =>
  a === b ||
  (a.length === b.length &&
    a.every(
      (led, index) => led.lit === b[index].lit && led.color === b[index].color
    ));

/** Skips a render when only data no tile shows has changed. */
export const driverDashPropsEqual = (
  prev: DriverDashDisplayProps,
  next: DriverDashDisplayProps
): boolean => {
  for (const key of Object.keys(next) as (keyof DriverDashDisplayProps)[]) {
    if (key === 'leds') {
      if (!ledsEqual(prev.leds, next.leds)) return false;
    } else if (key === 'tiles') {
      const slots = Object.keys(next.tiles) as DriverDashTileSlot[];
      if (
        !slots.every((slot) => tileEqual(prev.tiles[slot], next.tiles[slot]))
      ) {
        return false;
      }
    } else if (!Object.is(prev[key], next[key])) {
      return false;
    }
  }
  return true;
};

export const DriverDashDisplay = memo((props: DriverDashDisplayProps) => {
  const {
    accent,
    opacity,
    valueFontFamily,
    valueScale = 1,
    showShiftLights,
    ledShape = 'circle',
    ledSize = 100,
    ledGlow = true,
    ledUnlit = 'dark',
    shiftFlashActive,
    shiftFlashOn,
    flashGearAtShift,
    gear,
    tiles,
  } = props;

  const gearFlashing = flashGearAtShift && shiftFlashActive;
  const gearColor = gearFlashing && shiftFlashOn ? props.flashColor : '#ffffff';

  const bottom = BOTTOM_SLOTS.flatMap((slot) => {
    const content = tiles[slot];
    return content ? [{ slot, content }] : [];
  });
  const bottomTileWidth =
    (BOTTOM_ROW_CQW - BOTTOM_GAP_CQW * (bottom.length - 1)) /
    Math.max(bottom.length, 1);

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
          shape={ledShape}
          size={ledSize}
          glow={ledGlow}
          unlit={ledUnlit}
        />
      )}

      <Panel className="grid min-h-0 flex-[62] grid-cols-[38fr_22fr_38fr] gap-[1.2cqw] p-[1.2cqmin]">
        <SideColumn
          tiles={tiles}
          first="leftA"
          second="leftB"
          wide="leftWide"
          weights={[1, 1.35]}
        />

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

        <SideColumn
          tiles={tiles}
          first="rightA"
          second="rightB"
          wide="rightWide"
          weights={[1.35, 1]}
        />
      </Panel>

      {bottom.length > 0 && (
        <Panel
          className="grid min-h-0 flex-[30] gap-[3cqw] px-[3cqw] py-[1.2cqmin]"
          style={{
            gridTemplateColumns: `repeat(${bottom.length}, minmax(0, 1fr))`,
          }}
        >
          {bottom.map(({ slot, content }) => (
            <div key={slot} className="flex min-h-0 min-w-0">
              <StackedTile
                slot={slot}
                content={content}
                budgetCqw={bottomTileWidth}
              />
            </div>
          ))}
        </Panel>
      )}
    </div>
  );
}, driverDashPropsEqual);

DriverDashDisplay.displayName = 'DriverDashDisplay';
