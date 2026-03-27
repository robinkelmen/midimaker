'use client'

import { cn } from '@/lib/utils'

interface Props {
  grouping: number[]
  loopBars: number
  activeBeat: number // -1 = idle
}

export function MetronomeGrid({ grouping, loopBars, activeBeat }: Props) {
  const beatsPerBar = grouping.length
  const maxGroup = Math.max(...grouping)
  const totalBeats = beatsPerBar * loopBars

  return (
    <div className="flex flex-col gap-1 px-4 py-3 border-b border-zinc-800 overflow-x-auto">
      {/* Beat number labels */}
      <div className="flex items-center gap-2">
        {Array.from({ length: loopBars }).map((_, barIdx) => (
          <div key={barIdx} className="flex items-center gap-1">
            {barIdx > 0 && <div className="w-px mx-1" />}
            {grouping.map((units, beatIdx) => {
              const abs = barIdx * beatsPerBar + beatIdx
              const isActive = abs === activeBeat
              const isDown = beatIdx === 0
              const widthPx = Math.round((units / maxGroup) * 32) + 16

              return (
                <div
                  key={beatIdx}
                  className={cn(
                    'flex flex-col items-center gap-1',
                  )}
                  style={{ width: widthPx }}
                >
                  {/* Beat number */}
                  <span
                    className={cn(
                      'text-[10px] font-mono transition-colors leading-none',
                      isActive
                        ? 'text-amber-400 font-bold'
                        : isDown
                        ? 'text-zinc-400'
                        : 'text-zinc-600'
                    )}
                  >
                    {isDown && loopBars > 1 ? `${barIdx + 1}.1` : beatIdx + 1}
                  </span>

                  {/* Beat block */}
                  <div
                    className={cn(
                      'w-full rounded-sm transition-all duration-75',
                      isActive
                        ? 'bg-amber-400 shadow-[0_0_10px_2px_rgba(251,191,36,0.6)]'
                        : isDown
                        ? 'bg-zinc-500'
                        : 'bg-zinc-700'
                    )}
                    style={{ height: isActive ? 24 : isDown ? 18 : 12 }}
                  />

                  {/* Unit tick marks for additive groups > 1 */}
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
        ))}

        {/* Big beat counter when playing */}
        {activeBeat >= 0 && (
          <div className="ml-auto flex items-center gap-2 text-zinc-600 text-xs font-mono shrink-0">
            <span className="text-amber-400 text-lg font-bold tabular-nums">
              {(activeBeat % beatsPerBar) + 1}
            </span>
            <span>/ {beatsPerBar}</span>
          </div>
        )}
      </div>
    </div>
  )
}
