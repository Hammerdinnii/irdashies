import { describe, expect, it } from 'vitest';
import { TrackLocation } from '@irdashies/types';
import { getTrackGaps } from './trackGaps';

const ON = TrackLocation.OnTrack;

describe('getTrackGaps', () => {
  it('finds the nearest car ahead and behind', () => {
    expect(
      getTrackGaps({
        focusCarIdx: 0,
        relativePcts: [0, 0.02, 0.01, -0.03, -0.005],
        deltas: [0, 2.4, 1.2, -3.6, -0.6],
        trackSurfaces: [ON, ON, ON, ON, ON],
      })
    ).toEqual({ ahead: 1.2, behind: 0.6 });
  });

  it('skips cars that are not on the racing line', () => {
    expect(
      getTrackGaps({
        focusCarIdx: 0,
        relativePcts: [0, 0.01, 0.02, -0.01, -0.02],
        deltas: [0, 1, 2, -1, -2],
        trackSurfaces: [
          ON,
          TrackLocation.InPitStall,
          ON,
          TrackLocation.NotInWorld,
          ON,
        ],
      })
    ).toEqual({ ahead: 2, behind: 2 });
  });

  it('skips excluded cars, such as the pace car', () => {
    expect(
      getTrackGaps({
        focusCarIdx: 0,
        relativePcts: [0, 0.01, 0.02],
        deltas: [0, 1, 2],
        trackSurfaces: [ON, ON, ON],
        excludedCarIdxs: [1],
      })
    ).toEqual({ ahead: 2, behind: undefined });
  });

  it('ignores cars without a reading', () => {
    expect(
      getTrackGaps({
        focusCarIdx: 1,
        relativePcts: [null, 0, 0.01],
        deltas: [null, 0, null],
        trackSurfaces: [ON, ON, ON],
      })
    ).toEqual({ ahead: undefined, behind: undefined });
  });

  it('returns nothing without a focus car', () => {
    expect(
      getTrackGaps({
        focusCarIdx: null,
        relativePcts: [0.1],
        deltas: [1],
        trackSurfaces: [ON],
      })
    ).toEqual({});
  });
});
