'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'

interface Props {
  grouping: number[]
  denominator: number
  loopBars: number
  activeBeat: number // -1 = idle
}

// One color per beat position within a bar
const BEAT_COLORS = ['#f59e0b', '#38bdf8', '#a78bfa', '#34d399', '#fb7185', '#fb923c', '#e879f9']

export function MetronomeGrid({ grouping, denominator, loopBars, activeBeat }: Props) {
  const [showUnits, setShowUnits] = useState(false)
  const beatsPerBar = grouping.length
  const maxGroup = Math.max(...grouping)
  const totalUnitsPerBar = grouping.reduce((a, b) => a + b, 0)
  const isAdditive = new Set(grouping).size > 1

  return (
    <div className="border-b border-zinc-800">
      <div className="flex items-center gap-2 px-4 py-2.5 overflow-x-auto">

        {/* Grid */}
        <div className="flex items-center gap-2 flex-1 min-w-0">
          {Array.from({ length: loopBars }).map((_, barIdx) => (
            <div key={barIdx} className="flex items-center gap-1 shrink-0">
              {barIdx > 0 && <div className="w-px h-5 bg-zinc-700 mx-1" />}

              {showUnits ? (
                // ── Unit view: every subdivision as its own square ──────────
                // Shows the raw atomic units and how they're GROUPED into beats.
                // Additive asymmetry is immediately visible: groups of unequal width.
                <div className="flex items-end gap-0.5">
                  {grouping.map((units, beatIdx) => {
                    const abs = barIdx * beatsPerBar + beatIdx
                    const isActiveBeat = abs === activeBeat
                    const color = BEAT_COLORS[beatIdx % BEAT_COLORS.length]
                    return (
                      <div key={beatIdx} className="flex items-end gap-0.5">
                        {beatIdx > 0 && (
                          <div className="w-px h-3 bg-zinc-700 self-center mx-px" />
                        )}
                        {Array.from({ length: units }).map((_, u) => (
                          <div
                            key={u}
                            className="w-3.5 rounded-sm transition-all duration-75"
                            style={{
                              height: isActiveBeat ? 22 : 14,
                              backgroundColor: color,
                              opacity: isActiveBeat ? 1 : activeBeat === -1 ? 0.22 : 0.1,
                              boxShadow: isActiveBeat && u === 0
                                ? `0 0 8px 1px ${color}90`
                                : 'none',
                            }}
                          />
                        ))}
                      </div>
                    )
                  })}
                </div>
              ) : (
                // ── Beat view: one block per beat, width ∝ unit count ────────
                <div className="flex items-end gap-1">
                  {grouping.map((units, beatIdx) => {
                    const abs = barIdx * beatsPerBar + beatIdx
                    const isActive = abs === activeBeat
                    const isDown = beatIdx === 0
                    const widthPx = Math.round((units / maxGroup) * 32) + 16
                    return (
                      <div
                        key={beatIdx}
                        className="flex flex-col items-center gap-1"
                        style={{ width: widthPx }}
                      >
                        <span
                          className={cn(
                            'text-[10px] font-mono leading-none transition-colors',
                            isActive
                              ? 'text-amber-400 font-bold'
                              : isDown
                              ? 'text-zinc-400'
                              : 'text-zinc-600'
                          )}
                        >
                          {isDown && loopBars > 1 ? `${barIdx + 1}.1` : beatIdx + 1}
                        </span>
                        <div
                          className={cn(
                            'w-full rounded-sm transition-all duration-75',
                            isActive
                              ? 'bg-amber-400 shadow-[0_0_10px_2px_rgba(251,191,36,0.6)]'
                              : isDown
                              ? 'bg-zinc-500'
                              : 'bg-zinc-700'
                          )}
                          style={{ height: isActive ? 22 : isDown ? 16 : 11 }}
                        />
                        {units > 1 && (
                          <div className="flex gap-px w-full">
                            {Array.from({ length: units }).map((_, u) => (
                              <div
                                key={u}
                                className={cn(
                                  'flex-1 h-px rounded-full',
                                  isActive ? 'bg-amber-400/50' : 'bg-zinc-700'
                                )}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Right: live counter + view toggle */}
        <div className="flex items-center gap-2 ml-2 shrink-0">
          {activeBeat >= 0 && (
            <div className="flex items-baseline gap-0.5 font-mono">
              <span className="text-amber-400 text-base font-bold tabular-nums leading-none">
                {(activeBeat % beatsPerBar) + 1}
              </span>
              <span className="text-zinc-600 text-xs">/{beatsPerBar}</span>
            </div>
          )}
          <button
            onClick={() => setShowUnits((v) => !v)}
            title={showUnits ? 'Switch to beat view' : 'Switch to unit view — see how beats are built'}
            className={cn(
              'text-[10px] px-2 py-1 rounded border transition-colors font-mono',
              showUnits
                ? 'border-zinc-500 text-zinc-200 bg-zinc-800'
                : 'border-zinc-700 text-zinc-500 hover:border-zinc-500 hover:text-zinc-300'
            )}
          >
            {showUnits ? 'beats' : 'units'}
          </button>
        </div>
      </div>

      {/* Unit-view legend — explains the structure in plain language */}
      {showUnits && (
        <div className="px-4 pb-2.5 flex flex-wrap items-center gap-x-4 gap-y-1">
          {/* Color-coded grouping formula */}
          <div className="flex items-center gap-1 font-mono text-xs">
            {grouping.map((units, i) => (
              <span key={i} className="flex items-center gap-1">
                {i > 0 && <span className="text-zinc-600">+</span>}
                <span style={{ color: BEAT_COLORS[i % BEAT_COLORS.length] }}>
                  {units}
                </span>
              </span>
            ))}
            <span className="text-zinc-600 ml-1">
              = {totalUnitsPerBar}/{denominator} per bar
            </span>
          </div>

          {/* Plain-language description */}
          <span className="text-zinc-600 text-xs">
            {isAdditive
              ? `additive — ${grouping.length} beats of unequal length (${grouping.join(', ')} ${denominator === 8 ? 'eighth' : 'quarter'} notes)`
              : `divisive — ${grouping.length} equal beats, each ${grouping[0]} ${denominator === 8 ? 'eighth' : 'quarter'} note${grouping[0] > 1 ? 's' : ''}`}
          </span>

          {/* Beat color key */}
          <div className="flex items-center gap-2 ml-auto">
            {grouping.map((_, i) => (
              <span key={i} className="flex items-center gap-1 text-[10px] text-zinc-500">
                <span
                  className="inline-block w-2 h-2 rounded-sm"
                  style={{ backgroundColor: BEAT_COLORS[i % BEAT_COLORS.length] }}
                />
                beat {i + 1}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
