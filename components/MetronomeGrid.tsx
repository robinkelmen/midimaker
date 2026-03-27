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

  return (
    <div className="flex items-center gap-2 px-4 py-3 border-b border-zinc-800 overflow-x-auto">
      {Array.from({ length: loopBars }).map((_, barIdx) => (
        <div key={barIdx} className="flex items-center gap-1">
          {barIdx > 0 && <div className="w-px h-5 bg-zinc-700 mx-1" />}
          {grouping.map((units, beatIdx) => {
            const abs = barIdx * beatsPerBar + beatIdx
            const isActive = abs === activeBeat
            const isDown = beatIdx === 0
            const widthPx = Math.round((units / maxGroup) * 32) + 16

            return (
              <div
                key={beatIdx}
                className={cn(
                  'rounded-sm transition-all duration-75',
                  isActive
                    ? 'bg-amber-400 shadow-[0_0_10px_2px_rgba(251,191,36,0.6)]'
                    : isDown
                    ? 'bg-zinc-500'
                    : 'bg-zinc-700'
                )}
                style={{
                  width: widthPx,
                  height: isActive ? 28 : isDown ? 20 : 14,
                }}
              />
            )
          })}
        </div>
      ))}
    </div>
  )
}
