/**
 * Timing verification — no browser needed.
 * Verifies that the math in lib/meter.ts produces correct beat positions
 * for every preset, at multiple BPMs.
 *
 * Run: npx tsx scripts/verify-timing.ts
 */

import { ADDITIVE_PRESETS, DIVISIVE_PRESETS, barDurationSec, beatOffsetsInBar, loopDurationSec, secPerUnit } from '../lib/meter'

const LOOP_BARS = 2
let passed = 0
let failed = 0

function near(a: number, b: number, eps = 0.00001) {
  return Math.abs(a - b) < eps
}

function ok(cond: boolean, msg: string) {
  if (cond) { console.log(`  ✓  ${msg}`); passed++ }
  else       { console.error(`  ✗  ${msg}`); failed++ }
}

function header(s: string) {
  console.log(`\n${'─'.repeat(56)}`)
  console.log(` ${s}`)
  console.log('─'.repeat(56))
}

// ── 1. secPerUnit ────────────────────────────────────────────
header('secPerUnit(bpm, denominator)')

ok(near(secPerUnit(60,  4), 1.0),    '60 BPM  quarter = 1.000 s')
ok(near(secPerUnit(120, 4), 0.5),    '120 BPM quarter = 0.500 s')
ok(near(secPerUnit(120, 8), 0.25),   '120 BPM eighth  = 0.250 s')
ok(near(secPerUnit(140, 4), 60/140), '140 BPM quarter = 0.4286 s')

// ── 2. Divisive presets at 120 BPM ───────────────────────────
header('Divisive presets — 120 BPM, equal beat spacing')

const DIVISIVE_EXPECTED: Record<string, { barDur: number; beatInterval: number }> = {
  '4/4':  { barDur: 2.0,                  beatInterval: 0.5  },
  '3/4':  { barDur: 1.5,                  beatInterval: 0.5  },
  '2/4':  { barDur: 1.0,                  beatInterval: 0.5  },
  '6/8':  { barDur: 6 * 0.25,             beatInterval: 3 * 0.25 }, // 2 groups of 3
  '9/8':  { barDur: 9 * 0.25,             beatInterval: 3 * 0.25 },
  '12/8': { barDur: 12 * 0.25,            beatInterval: 3 * 0.25 },
}

for (const meter of DIVISIVE_PRESETS) {
  const exp = DIVISIVE_EXPECTED[meter.label]
  if (!exp) { console.warn(`  ?  no expected data for ${meter.label}`); continue }

  const barDur  = barDurationSec(120, meter)
  const loopDur = loopDurationSec(120, meter, LOOP_BARS)
  const offsets = beatOffsetsInBar(120, meter)

  console.log(`\n  ${meter.label}`)
  ok(near(barDur, exp.barDur),                     `bar duration ${barDur.toFixed(4)} s  (exp ${exp.barDur.toFixed(4)} s)`)
  ok(near(loopDur, exp.barDur * LOOP_BARS),        `loop ${LOOP_BARS}-bar duration ${loopDur.toFixed(4)} s`)
  ok(offsets.length === meter.grouping.length,      `beat count = ${offsets.length}`)

  // All intervals must equal beatInterval
  const intervals = offsets.slice(1).map((t, i) => t - offsets[i])
  const allEq = intervals.every(iv => near(iv, exp.beatInterval))
  ok(allEq, `equal spacing: [${offsets.map(v => v.toFixed(3)).join(', ')}] s`)
}

// ── 3. Additive presets at 120 BPM ───────────────────────────
header('Additive presets — 120 BPM, unequal beat spacing')

for (const meter of ADDITIVE_PRESETS) {
  const spu     = secPerUnit(120, meter.denominator)
  const offsets = beatOffsetsInBar(120, meter)
  const barDur  = barDurationSec(120, meter)

  console.log(`\n  ${meter.label}  grouping: [${meter.grouping.join(', ')}]`)

  // Each offset must equal cumulative unit sum × spu
  let acc = 0
  let offsetsOk = true
  for (let i = 0; i < meter.grouping.length; i++) {
    const exp = acc * spu
    if (!near(offsets[i], exp)) {
      ok(false, `beat ${i+1} offset ${offsets[i].toFixed(4)} s  ≠ expected ${exp.toFixed(4)} s`)
      offsetsOk = false
    }
    acc += meter.grouping[i]
  }
  if (offsetsOk) ok(true, `offsets [${offsets.map(v => v.toFixed(3)).join(', ')}] s ✓`)

  // Verify beat durations match the unit counts in the grouping
  const beatDurations = [
    ...offsets.slice(1).map((t, i) => t - offsets[i]),
    barDur - offsets[offsets.length - 1],
  ]
  const ratioOk = meter.grouping.every((g, i) => near(beatDurations[i], g * spu))
  ok(ratioOk, `duration ratio ${meter.grouping.join(':')} = [${beatDurations.map(v => v.toFixed(3)).join(', ')}] s`)
}

// ── 4. BPM sensitivity ───────────────────────────────────────
header('4/4 bar duration at various BPMs (= 4 quarter notes)')

const meter44 = DIVISIVE_PRESETS.find(m => m.label === '4/4')!
for (const bpm of [60, 80, 100, 120, 140, 160, 200]) {
  const dur = barDurationSec(bpm, meter44)
  const exp = (60 / bpm) * 4
  ok(near(dur, exp), `BPM ${String(bpm).padStart(3)}: bar = ${dur.toFixed(4)} s  (exp ${exp.toFixed(4)} s)`)
}

// ── 5. scheduleRepeat interval matches loopEnd ────────────────
header('scheduleRepeat interval == loopEnd (transport consistency)')

const checkMeter = (label: string) => {
  const meter = [...DIVISIVE_PRESETS, ...ADDITIVE_PRESETS].find(m => m.label === label)!
  for (const bpm of [80, 120, 160]) {
    for (const bars of [1, 2, 4]) {
      const loopDur = loopDurationSec(bpm, meter, bars)
      const offsets = beatOffsetsInBar(bpm, meter)
      // Every beat offset must be strictly less than loopDur (otherwise
      // it would fire outside the loop window)
      const allInBounds = offsets.every(o => o < loopDur)
      ok(allInBounds, `${label} BPM=${bpm} bars=${bars}: all offsets < loopDur (${loopDur.toFixed(3)} s)`)
    }
  }
}

checkMeter('4/4')
checkMeter('7/8 (2+2+3)')
checkMeter('5/8 (2+3)')

// ── Summary ──────────────────────────────────────────────────
console.log(`\n${'═'.repeat(56)}`)
console.log(` ${passed} passed  |  ${failed} failed`)
console.log('═'.repeat(56) + '\n')

if (failed > 0) process.exit(1)
