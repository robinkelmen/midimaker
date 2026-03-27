'use client'

import { Play, Square, Mic, Plus } from 'lucide-react'
import { useStore } from '@/lib/store'
import { MeterPicker } from './MeterPicker'
import { cn } from '@/lib/utils'

const LOOP_BAR_OPTIONS = [1, 2, 4, 8]

interface Props {
  onPlay: () => void
  onStop: () => void
  onRecord: () => void
  onAddTrack: () => void
}

export function Transport({ onPlay, onStop, onRecord, onAddTrack }: Props) {
  const bpm = useStore((s) => s.bpm)
  const loopBars = useStore((s) => s.loopBars)
  const transportState = useStore((s) => s.transportState)
  const setBpm = useStore((s) => s.setBpm)
  const setLoopBars = useStore((s) => s.setLoopBars)

  const isPlaying = transportState === 'playing'
  const isRecording = transportState === 'recording'
  const isActive = isPlaying || isRecording

  return (
    <div className="flex items-center gap-4 px-4 h-14 border-b border-zinc-800 shrink-0">
      {/* Logo */}
      <span className="text-zinc-500 font-mono text-xs tracking-widest uppercase select-none">
        midi<span className="text-amber-400">maker</span>
      </span>

      <div className="w-px h-5 bg-zinc-800" />

      {/* BPM */}
      <div className="flex items-center gap-1.5">
        <span className="text-zinc-500 text-xs font-mono">BPM</span>
        <button
          onClick={() => setBpm(Math.max(20, bpm - 1))}
          className="text-zinc-500 hover:text-zinc-200 text-sm px-1 transition-colors"
        >
          −
        </button>
        <input
          type="number"
          value={bpm}
          min={20}
          max={300}
          onChange={(e) => {
            const v = parseInt(e.target.value)
            if (!isNaN(v) && v >= 20 && v <= 300) setBpm(v)
          }}
          className="w-12 text-center bg-zinc-800 text-zinc-100 text-sm font-mono rounded py-0.5 border border-zinc-700 focus:outline-none focus:border-amber-500/50"
        />
        <button
          onClick={() => setBpm(Math.min(300, bpm + 1))}
          className="text-zinc-500 hover:text-zinc-200 text-sm px-1 transition-colors"
        >
          +
        </button>
      </div>

      <div className="w-px h-5 bg-zinc-800" />

      {/* Meter */}
      <MeterPicker />

      <div className="w-px h-5 bg-zinc-800" />

      {/* Loop bars */}
      <div className="flex items-center gap-1">
        <span className="text-zinc-500 text-xs font-mono">BARS</span>
        {LOOP_BAR_OPTIONS.map((b) => (
          <button
            key={b}
            onClick={() => setLoopBars(b)}
            className={cn(
              'w-7 h-7 text-xs font-mono rounded transition-colors',
              loopBars === b
                ? 'bg-zinc-700 text-zinc-100'
                : 'text-zinc-500 hover:text-zinc-300'
            )}
          >
            {b}
          </button>
        ))}
      </div>

      <div className="ml-auto flex items-center gap-2">
        {/* Add track */}
        <button
          onClick={onAddTrack}
          className="flex items-center gap-1 px-2.5 py-1.5 text-xs text-zinc-400 hover:text-zinc-200 rounded hover:bg-zinc-800 transition-colors"
        >
          <Plus size={13} />
          Track
        </button>

        <div className="w-px h-5 bg-zinc-800" />

        {/* Record */}
        <button
          onClick={isRecording ? onStop : onRecord}
          className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-all',
            isRecording
              ? 'bg-red-500 text-white animate-pulse'
              : 'bg-zinc-800 text-zinc-300 hover:bg-red-500/20 hover:text-red-400 border border-zinc-700 hover:border-red-500/40'
          )}
        >
          <Mic size={13} />
          {isRecording ? 'Stop' : 'Rec'}
        </button>

        {/* Play / Stop */}
        <button
          onClick={isActive ? onStop : onPlay}
          className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors',
            isActive
              ? 'bg-zinc-700 text-zinc-100 hover:bg-zinc-600'
              : 'bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 border border-amber-500/20 hover:border-amber-500/40'
          )}
        >
          {isActive ? <Square size={12} /> : <Play size={12} />}
          {isActive ? 'Stop' : 'Play'}
        </button>
      </div>
    </div>
  )
}
