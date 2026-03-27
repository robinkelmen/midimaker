'use client'

import { useState } from 'react'
import { ADDITIVE_PRESETS, DIVISIVE_PRESETS, type Meter } from '@/lib/meter'
import { useStore } from '@/lib/store'
import { cn } from '@/lib/utils'

export function MeterPicker() {
  const meter = useStore((s) => s.meter)
  const setMeter = useStore((s) => s.setMeter)
  const [tab, setTab] = useState<'divisive' | 'additive'>(meter.type)

  const presets = tab === 'divisive' ? DIVISIVE_PRESETS : ADDITIVE_PRESETS

  return (
    <div className="relative group">
      <button className="flex items-center gap-1 px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-sm font-mono text-zinc-200 transition-colors">
        {meter.label}
        <span className="text-zinc-500 text-xs ml-1">▾</span>
      </button>

      <div className="absolute top-full left-0 mt-1 z-50 hidden group-focus-within:block group-hover:block w-64 rounded-lg border border-zinc-700 bg-zinc-900 shadow-xl p-2">
        {/* Tabs */}
        <div className="flex gap-1 mb-2">
          {(['divisive', 'additive'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn(
                'flex-1 text-xs py-1 rounded transition-colors capitalize',
                tab === t
                  ? 'bg-zinc-700 text-zinc-100'
                  : 'text-zinc-500 hover:text-zinc-300'
              )}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Presets */}
        <div className="grid grid-cols-2 gap-1">
          {presets.map((p) => (
            <button
              key={p.label}
              onClick={() => setMeter(p)}
              className={cn(
                'text-xs py-1.5 px-2 rounded text-left font-mono transition-colors',
                meter.label === p.label
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
              )}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Grouping preview */}
        <div className="mt-2 pt-2 border-t border-zinc-800 flex gap-1 items-center">
          {meter.grouping.map((u, i) => (
            <div key={i} className="flex gap-0.5">
              {i > 0 && <span className="text-zinc-600 text-xs self-center">+</span>}
              <span className="text-xs font-mono text-zinc-400">{u}</span>
            </div>
          ))}
          <span className="text-zinc-600 text-xs ml-1">/ {meter.denominator}</span>
        </div>
      </div>
    </div>
  )
}
