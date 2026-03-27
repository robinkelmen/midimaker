import { create } from 'zustand'
import { DIVISIVE_PRESETS, type Meter } from './meter'

export type TransportState = 'idle' | 'playing' | 'recording'

export interface Clip {
  id: string
  blob: Blob
  blobUrl: string
  startBar: number
}

export interface Track {
  id: string
  name: string
  color: string
  muted: boolean
  solo: boolean
  clips: Clip[]
}

const TRACK_COLORS = [
  '#14b8a6', // teal
  '#8b5cf6', // violet
  '#f43f5e', // rose
  '#0ea5e9', // sky
  '#f97316', // orange
  '#a3e635', // lime
]

interface State {
  bpm: number
  meter: Meter
  loopBars: number
  tracks: Track[]
  transportState: TransportState
  activeTrackId: string | null
  activeBeat: number // index into grouping × loopBars, -1 when idle
}

interface Actions {
  setBpm: (bpm: number) => void
  setMeter: (meter: Meter) => void
  setLoopBars: (bars: number) => void
  setTransportState: (s: TransportState) => void
  setActiveBeat: (beat: number) => void
  setActiveTrack: (id: string) => void
  addTrack: () => void
  removeTrack: (id: string) => void
  toggleMute: (id: string) => void
  toggleSolo: (id: string) => void
  renameTrack: (id: string, name: string) => void
  addClip: (trackId: string, blob: Blob, startBar: number) => string
  removeClip: (trackId: string, clipId: string) => void
}

export const useStore = create<State & Actions>((set, get) => ({
  bpm: 120,
  meter: DIVISIVE_PRESETS[0],
  loopBars: 2,
  tracks: [],
  transportState: 'idle',
  activeTrackId: null,
  activeBeat: -1,

  setBpm: (bpm) => set({ bpm }),
  setMeter: (meter) => set({ meter }),
  setLoopBars: (loopBars) => set({ loopBars }),
  setTransportState: (transportState) => set({ transportState }),
  setActiveBeat: (activeBeat) => set({ activeBeat }),
  setActiveTrack: (id) => set({ activeTrackId: id }),

  addTrack: () => {
    const { tracks } = get()
    const color = TRACK_COLORS[tracks.length % TRACK_COLORS.length]
    const track: Track = {
      id: crypto.randomUUID(),
      name: `Track ${tracks.length + 1}`,
      color,
      muted: false,
      solo: false,
      clips: [],
    }
    set({ tracks: [...tracks, track], activeTrackId: track.id })
  },

  removeTrack: (id) => {
    const { tracks, activeTrackId } = get()
    const next = tracks.filter((t) => t.id !== id)
    set({
      tracks: next,
      activeTrackId: activeTrackId === id ? (next[0]?.id ?? null) : activeTrackId,
    })
  },

  toggleMute: (id) =>
    set((s) => ({
      tracks: s.tracks.map((t) => (t.id === id ? { ...t, muted: !t.muted } : t)),
    })),

  toggleSolo: (id) =>
    set((s) => ({
      tracks: s.tracks.map((t) => (t.id === id ? { ...t, solo: !t.solo } : t)),
    })),

  renameTrack: (id, name) =>
    set((s) => ({
      tracks: s.tracks.map((t) => (t.id === id ? { ...t, name } : t)),
    })),

  addClip: (trackId, blob, startBar) => {
    const id = crypto.randomUUID()
    const blobUrl = URL.createObjectURL(blob)
    set((s) => ({
      tracks: s.tracks.map((t) =>
        t.id === trackId
          ? { ...t, clips: [...t.clips, { id, blob, blobUrl, startBar }] }
          : t
      ),
    }))
    return id
  },

  removeClip: (trackId, clipId) =>
    set((s) => ({
      tracks: s.tracks.map((t) =>
        t.id === trackId
          ? { ...t, clips: t.clips.filter((c) => c.id !== clipId) }
          : t
      ),
    })),
}))
