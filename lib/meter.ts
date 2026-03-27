export interface Meter {
  label: string
  type: 'divisive' | 'additive'
  numerator: number
  denominator: number
  grouping: number[] // beats per group; divisive = all 1s, additive = unequal
}

export const DIVISIVE_PRESETS: Meter[] = [
  { label: '4/4', type: 'divisive', numerator: 4, denominator: 4, grouping: [1, 1, 1, 1] },
  { label: '3/4', type: 'divisive', numerator: 3, denominator: 4, grouping: [1, 1, 1] },
  { label: '2/4', type: 'divisive', numerator: 2, denominator: 4, grouping: [1, 1] },
  { label: '6/8', type: 'divisive', numerator: 6, denominator: 8, grouping: [3, 3] },
  { label: '9/8', type: 'divisive', numerator: 9, denominator: 8, grouping: [3, 3, 3] },
  { label: '12/8', type: 'divisive', numerator: 12, denominator: 8, grouping: [3, 3, 3, 3] },
]

export const ADDITIVE_PRESETS: Meter[] = [
  { label: '5/8 (2+3)', type: 'additive', numerator: 5, denominator: 8, grouping: [2, 3] },
  { label: '5/8 (3+2)', type: 'additive', numerator: 5, denominator: 8, grouping: [3, 2] },
  { label: '7/8 (2+2+3)', type: 'additive', numerator: 7, denominator: 8, grouping: [2, 2, 3] },
  { label: '7/8 (3+2+2)', type: 'additive', numerator: 7, denominator: 8, grouping: [3, 2, 2] },
  { label: '7/4', type: 'additive', numerator: 7, denominator: 4, grouping: [4, 3] },
  { label: '11/8', type: 'additive', numerator: 11, denominator: 8, grouping: [3, 3, 2, 3] },
]

// Seconds per one unit of the denominator at a given BPM
// e.g. denominator=4 → quarter note; denominator=8 → eighth note
export function secPerUnit(bpm: number, denominator: number): number {
  return (60 / bpm) * (4 / denominator)
}

export function barDurationSec(bpm: number, meter: Meter): number {
  const units = meter.grouping.reduce((a, b) => a + b, 0)
  return units * secPerUnit(bpm, meter.denominator)
}

export function loopDurationSec(bpm: number, meter: Meter, bars: number): number {
  return barDurationSec(bpm, meter) * bars
}

// Absolute time offset (in seconds from bar start) for each beat in the bar
export function beatOffsetsInBar(bpm: number, meter: Meter): number[] {
  const spu = secPerUnit(bpm, meter.denominator)
  const offsets: number[] = []
  let acc = 0
  for (const units of meter.grouping) {
    offsets.push(acc * spu)
    acc += units
  }
  return offsets
}
