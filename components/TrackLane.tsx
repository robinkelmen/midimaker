'use client'

import { useRef, useState } from 'react'
import { Mic, Volume2, VolumeX, Headphones, Trash2, Download, X } from 'lucide-react'
import { useStore, type Track } from '@/lib/store'
import { Waveform } from './Waveform'
import { cn } from '@/lib/utils'

interface Props {
  track: Track
  isActive: boolean
  isRecording: boolean
  onSelect: () => void
}

export function TrackLane({ track, isActive, isRecording, onSelect }: Props) {
  const toggleMute = useStore((s) => s.toggleMute)
  const toggleSolo = useStore((s) => s.toggleSolo)
  const renameTrack = useStore((s) => s.renameTrack)
  const removeTrack = useStore((s) => s.removeTrack)
  const removeClip = useStore((s) => s.removeClip)
  const tracks = useStore((s) => s.tracks)

  const [editing, setEditing] = useState(false)
  const nameRef = useRef<HTMLInputElement>(null)

  const hasSolo = tracks.some((t) => t.solo)
  const isAudible = !track.muted && (!hasSolo || track.solo)

  const downloadClip = (blob: Blob, idx: number) => {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${track.name.replace(/\s+/g, '-').toLowerCase()}-clip-${idx + 1}.webm`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div
      onClick={onSelect}
      className={cn(
        'flex items-stretch border-b border-zinc-800 cursor-pointer transition-colors',
        isActive ? 'bg-zinc-900' : 'hover:bg-zinc-900/50'
      )}
    >
      {/* Color strip */}
      <div
        className="w-1 shrink-0 transition-opacity"
        style={{ backgroundColor: track.color, opacity: isAudible ? 1 : 0.3 }}
      />

      {/* Controls */}
      <div className="flex flex-col justify-center gap-1 px-3 py-3 w-36 shrink-0 border-r border-zinc-800">
        {/* Name */}
        {editing ? (
          <input
            ref={nameRef}
            defaultValue={track.name}
            autoFocus
            onBlur={(e) => {
              renameTrack(track.id, e.target.value || track.name)
              setEditing(false)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') nameRef.current?.blur()
              if (e.key === 'Escape') setEditing(false)
            }}
            onClick={(e) => e.stopPropagation()}
            className="text-xs font-medium bg-zinc-800 text-zinc-100 rounded px-1.5 py-0.5 w-full focus:outline-none focus:ring-1 focus:ring-amber-500/40"
          />
        ) : (
          <button
            onDoubleClick={(e) => { e.stopPropagation(); setEditing(true) }}
            className="text-xs font-medium text-zinc-200 text-left truncate hover:text-white"
          >
            {track.name}
          </button>
        )}

        {/* Mute / Solo / Delete */}
        <div className="flex items-center gap-1">
          <button
            onClick={(e) => { e.stopPropagation(); toggleMute(track.id) }}
            title="Mute"
            className={cn(
              'flex items-center justify-center w-6 h-6 rounded text-xs transition-colors',
              track.muted
                ? 'bg-red-500/20 text-red-400'
                : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800'
            )}
          >
            {track.muted ? <VolumeX size={11} /> : <Volume2 size={11} />}
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); toggleSolo(track.id) }}
            title="Solo"
            className={cn(
              'flex items-center justify-center w-6 h-6 rounded text-xs transition-colors',
              track.solo
                ? 'bg-amber-500/20 text-amber-400'
                : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800'
            )}
          >
            <Headphones size={11} />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); removeTrack(track.id) }}
            title="Delete track"
            className="flex items-center justify-center w-6 h-6 rounded text-zinc-600 hover:text-red-400 hover:bg-zinc-800 transition-colors ml-auto"
          >
            <Trash2 size={10} />
          </button>
        </div>
      </div>

      {/* Clip area */}
      <div className="flex-1 flex items-center gap-2 px-3 py-3 overflow-x-auto min-h-[72px]">
        {track.clips.length === 0 ? (
          <div className="flex items-center gap-2 text-zinc-700 text-xs">
            {isRecording && isActive ? (
              <span className="flex items-center gap-1.5 text-red-400 animate-pulse">
                <Mic size={12} />
                Recording…
              </span>
            ) : (
              <span>empty — press Rec to record</span>
            )}
          </div>
        ) : (
          track.clips.map((clip, idx) => (
            <div
              key={clip.id}
              className="relative flex-shrink-0 w-48 rounded border border-zinc-700 bg-zinc-800/60 overflow-hidden group/clip"
              style={{ borderColor: `${track.color}40` }}
            >
              <Waveform blob={clip.blob} color={track.color} />

              {/* Clip actions overlay */}
              <div className="absolute inset-0 bg-zinc-900/80 opacity-0 group-hover/clip:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <button
                  onClick={(e) => { e.stopPropagation(); downloadClip(clip.blob, idx) }}
                  title="Download voice"
                  className="flex items-center gap-1 px-2 py-1 rounded bg-zinc-700 hover:bg-zinc-600 text-zinc-200 text-xs transition-colors"
                >
                  <Download size={11} />
                  Voice
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); removeClip(track.id, clip.id) }}
                  title="Delete clip"
                  className="flex items-center justify-center w-6 h-6 rounded bg-zinc-700 hover:bg-red-500/30 text-zinc-400 hover:text-red-400 transition-colors"
                >
                  <X size={11} />
                </button>
              </div>
            </div>
          ))
        )}

        {/* Recording pulse on active track */}
        {isRecording && isActive && track.clips.length > 0 && (
          <div className="flex-shrink-0 w-48 h-12 rounded border border-red-500/40 bg-red-500/5 flex items-center justify-center">
            <span className="flex items-center gap-1.5 text-red-400 text-xs animate-pulse">
              <Mic size={12} />
              Recording…
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
