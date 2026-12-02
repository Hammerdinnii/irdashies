import { TrackLocation } from '@irdashies/types';

export interface TrackGapsInput {
  focusCarIdx: number | null | undefined;
  /** Signed wrapped track distance from the focus car, indexed by CarIdx. */
  relativePcts: readonly (number | null)[];
  /** Signed time delta from the focus car, indexed by CarIdx. */
  deltas: readonly (number | null)[];
  /** CarIdxTrackSurface, indexed by CarIdx. */
  trackSurfaces: readonly number[];
  /** Cars that are never a neighbour, such as the pace car. */
  excludedCarIdxs?: readonly number[];
}

export interface TrackGaps {
  /** Seconds to the nearest car ahead on track, always positive. */
  ahead?: number;
  /** Seconds to the nearest car behind on track, always positive. */
  behind?: number;
}

const isRaceable = (surface: number | undefined) =>
  surface !== undefined &&
  surface !== TrackLocation.NotInWorld &&
  surface !== TrackLocation.InPitStall;

/**
 * Time to the nearest car ahead and behind the focus car on track, as the
 * Relative shows them. Cars out of the world or parked in their pit stall are
 * passed over, since they are not on the racing line.
 */
export const getTrackGaps = ({
  focusCarIdx,
  relativePcts,
  deltas,
  trackSurfaces,
  excludedCarIdxs = [],
}: TrackGapsInput): TrackGaps => {
  if (focusCarIdx === null || focusCarIdx === undefined || focusCarIdx < 0) {
    return {};
  }

  let aheadPct = Infinity;
  let behindPct = -Infinity;
  let ahead: number | undefined;
  let behind: number | undefined;

  for (let carIdx = 0; carIdx < relativePcts.length; carIdx++) {
    if (carIdx === focusCarIdx || excludedCarIdxs.includes(carIdx)) continue;
    const pct = relativePcts[carIdx];
    const delta = deltas[carIdx];
    if (
      typeof pct !== 'number' ||
      !Number.isFinite(pct) ||
      pct === 0 ||
      typeof delta !== 'number' ||
      !Number.isFinite(delta) ||
      !isRaceable(trackSurfaces[carIdx])
    ) {
      continue;
    }
    if (pct > 0 && pct < aheadPct) {
      aheadPct = pct;
      ahead = Math.abs(delta);
    } else if (pct < 0 && pct > behindPct) {
      behindPct = pct;
      behind = Math.abs(delta);
    }
  }

  return { ahead, behind };
};
