'use client'

import { useCallback, useEffect } from 'react'
import { useStore } from '@/lib/store'
import { engine } from '@/lib/engine'
import { loopDurationSec } from '@/lib/meter'
import { Transport } from './Transport'
import { MetronomeGrid } from './MetronomeGrid'
import { TrackLane } from './TrackLane'

export function DAW() {
  const bpm = useStore((s) => s.bpm)
  const meter = useStore((s) => s.meter)
  const loopBars = useStore((s) => s.loopBars)
  const tracks = useStore((s) => s.tracks)
  const transportState = useStore((s) => s.transportState)
  const activeTrackId = useStore((s) => s.activeTrackId)
  const activeBeat = useStore((s) => s.activeBeat)

  const setTransportState = useStore((s) => s.setTransportState)
  const setActiveBeat = useStore((s) => s.setActiveBeat)
  const setActiveTrack = useStore((s) => s.setActiveTrack)
  const addTrack = useStore((s) => s.addTrack)
  const addClip = useStore((s) => s.addClip)

  // Sync mute/solo → engine whenever tracks change
  useEffect(() => {
    const hasSolo = tracks.some((t) => t.solo)
    tracks.forEach((track) => {
      const isMuted = track.muted || (hasSolo && !track.solo)
      track.clips.forEach((clip) => {
        engine.setClipMuted(clip.id, isMuted)
      })
    })
  }, [tracks])

  // Real-time BPM sync — update tempo without restarting the loop
  useEffect(() => {
    if (transportState !== 'idle') {
      engine.updateBpm(bpm)
    }
  }, [bpm, transportState])

  // Meter or loop-bar change while playing → restart loop with new structure
  useEffect(() => {
    if (transportState === 'playing') {
      void engine.startLoop(bpm, meter, loopBars, (beat) => setActiveBeat(beat))
    }
    // intentionally omit transportState and bpm — BPM has its own effect above
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meter, loopBars])

  const startLoop = useCallback(async () => {
    await engine.init()
    await engine.startLoop(bpm, meter, loopBars, (beat) => {
      setActiveBeat(beat)
    })
  }, [bpm, meter, loopBars, setActiveBeat])

  const handlePlay = useCallback(async () => {
    await startLoop()
    setTransportState('playing')
  }, [startLoop, setTransportState])

  const handleStop = useCallback(() => {
    engine.stopLoop()
    engine.stopRecording()
    setTransportState('idle')
    setActiveBeat(-1)
  }, [setTransportState, setActiveBeat])

  const handleRecord = useCallback(async () => {
    if (!activeTrackId) {
      alert('Select a track first, or add one with + Track.')
      return
    }

    await startLoop()
    setTransportState('recording')

    const durationMs = loopDurationSec(bpm, meter, loopBars) * 1000

    await engine.startRecording(async (blob) => {
      const clipId = addClip(activeTrackId, blob, 0)
      // Load clip into engine for immediate playback on next loop
      const blobUrl = URL.createObjectURL(blob)
      await engine.addClip(clipId, blobUrl, bpm, meter, loopBars)
      setTransportState('playing')
    })

    // Auto-stop recording after one loop
    setTimeout(() => {
      engine.stopRecording()
    }, durationMs)
  }, [activeTrackId, startLoop, bpm, meter, loopBars, addClip, setTransportState])

  // Keyboard shortcuts: Space = play/stop, R = record
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return
      if (e.code === 'Space') {
        e.preventDefault()
        transportState === 'idle' ? handlePlay() : handleStop()
      }
      if (e.code === 'KeyR' && transportState === 'idle') {
        handleRecord()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [transportState, handlePlay, handleStop, handleRecord])

  return (
    <div className="flex flex-col h-screen bg-zinc-950 text-zinc-100 overflow-hidden">
      <Transport
        onPlay={handlePlay}
        onStop={handleStop}
        onRecord={handleRecord}
        onAddTrack={() => {
          addTrack()
        }}
      />

      <MetronomeGrid
        grouping={meter.grouping}
        denominator={meter.denominator}
        loopBars={loopBars}
        activeBeat={activeBeat}
      />

      {/* Track list */}
      <div className="flex-1 overflow-y-auto">
        {tracks.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-3 text-zinc-600">
            <p className="text-sm">No tracks yet.</p>
            <button
              onClick={addTrack}
              className="text-xs px-4 py-2 rounded border border-zinc-700 hover:border-zinc-500 hover:text-zinc-400 transition-colors"
            >
              + Add Track
            </button>
          </div>
        ) : (
          tracks.map((track) => (
            <TrackLane
              key={track.id}
              track={track}
              isActive={track.id === activeTrackId}
              isRecording={transportState === 'recording'}
              onSelect={() => setActiveTrack(track.id)}
            />
          ))
        )}
      </div>

      {/* Footer: keyboard hints */}
      <div className="flex items-center gap-4 px-4 h-8 border-t border-zinc-800 text-zinc-600 text-xs font-mono shrink-0">
        <span><kbd className="bg-zinc-800 px-1 rounded">Space</kbd> play/stop</span>
        <span><kbd className="bg-zinc-800 px-1 rounded">R</kbd> record</span>
        <span>double-click track name to rename</span>
        <span className="ml-auto">hover clip → download voice</span>
      </div>
    </div>
  )
}
