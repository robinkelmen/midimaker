'use client'

import { useEffect, useRef, useState } from 'react'
import { ADDITIVE_PRESETS, DIVISIVE_PRESETS, type Meter } from '@/lib/meter'
import { useStore } from '@/lib/store'
import { cn } from '@/lib/utils'

export function MeterPicker() {
  const meter = useStore((s) => s.meter)
  const setMeter = useStore((s) => s.setMeter)
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<'divisive' | 'additive'>(meter.type)
  const ref = useRef<HTMLDivElement>(null)

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    if (open) document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  const presets = tab === 'divisive' ? DIVISIVE_PRESETS : ADDITIVE_PRESETS

  const pick = (p: Meter) => {
    setMeter(p)
    setOpen(false)
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'flex items-center gap-1.5 px-3 py-1.5 rounded text-sm font-mono transition-colors',
          open
            ? 'bg-zinc-700 text-zinc-100'
            : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200'
        )}
      >
        {meter.label}
        <span className={cn('text-zinc-500 text-xs transition-transform', open && 'rotate-180')}>▾</span>
      </button>

      {open && (
        <div className="absolute top-full left-0 mt-1 z-50 w-72 rounded-lg border border-zinc-700 bg-zinc-900 shadow-2xl p-3">
          {/* Tabs */}
          <div className="flex gap-1 mb-3">
            {(['divisive', 'additive'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={cn(
                  'flex-1 text-xs py-1.5 rounded transition-colors capitalize font-medium',
                  tab === t
                    ? 'bg-zinc-700 text-zinc-100'
                    : 'text-zinc-500 hover:text-zinc-300'
                )}
              >
                {t}
              </button>
            ))}
          </div>

          {/* Tab description */}
          <p className="text-zinc-600 text-xs mb-2 leading-relaxed">
            {tab === 'divisive'
              ? 'Even grid — beats divide equally (4/4, 3/4, 6/8…)'
              : 'Uneven groups stacked together (7/8 = 2+2+3, 5/8 = 2+3…)'}
          </p>

          {/* Presets */}
          <div className="grid grid-cols-2 gap-1">
            {presets.map((p) => (
              <button
                key={p.label}
                onClick={() => pick(p)}
                className={cn(
                  'text-xs py-2 px-2.5 rounded text-left font-mono transition-colors',
                  meter.label === p.label
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
                )}
              >
                <span className="block">{p.label}</span>
                {p.type === 'additive' && (
                  <span className="text-zinc-600 text-[10px]">
                    {p.grouping.join('+')} / {p.denominator}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Live grouping visualization */}
          <div className="mt-3 pt-3 border-t border-zinc-800">
            <p className="text-zinc-600 text-[10px] mb-1.5 uppercase tracking-widest">Current grouping</p>
            <div className="flex items-end gap-0.5 h-6">
              {meter.grouping.map((u, i) => (
                <div key={i} className="flex items-end gap-0.5">
                  {i > 0 && <div className="w-px h-3 bg-zinc-700 self-center mx-0.5" />}
                  {Array.from({ length: u }).map((_, j) => (
                    <div
                      key={j}
                      className={cn(
                        'w-3 rounded-sm',
                        j === 0 ? 'bg-amber-500/60 h-5' : 'bg-zinc-600 h-3'
                      )}
                    />
                  ))}
                </div>
              ))}
            </div>
            <p className="text-zinc-600 text-[10px] mt-1">
              {meter.grouping.join(' + ')} = {meter.grouping.reduce((a, b) => a + b, 0)} / {meter.denominator}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
