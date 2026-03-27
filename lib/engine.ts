// Client-side only. Import only inside 'use client' components.
import type { Meter } from './meter'
import { barDurationSec, beatOffsetsInBar, loopDurationSec } from './meter'

type BeatCallback = (beat: number) => void

class AudioEngine {
  private ready = false
  private Tone: typeof import('tone') | null = null
  private clickHi: import('tone').Synth | null = null
  private clickLo: import('tone').Synth | null = null
  private players = new Map<string, import('tone').Player>()
  private repeatIds: number[] = []
  private recorder: MediaRecorder | null = null
  private chunks: Blob[] = []

  async init() {
    if (this.ready) return
    const T = await import('tone')
    this.Tone = T
    await T.start()

    // Sine clicks: no odd harmonics, sounds clean and modern rather than
    // old mechanical. Short decay keeps it crisp — the click body is gone
    // before it colors the next note you're about to sing.
    const hiEnv = { attack: 0.001, decay: 0.022, sustain: 0, release: 0.008 }
    const loEnv = { attack: 0.001, decay: 0.016, sustain: 0, release: 0.006 }

    this.clickHi = new T.Synth({ oscillator: { type: 'sine' }, envelope: hiEnv }).toDestination()
    this.clickHi.volume.value = 2   // downbeat punches through clearly

    this.clickLo = new T.Synth({ oscillator: { type: 'sine' }, envelope: loEnv }).toDestination()
    this.clickLo.volume.value = -5  // off-beats present but not competing

    this.ready = true
  }

  async startLoop(bpm: number, meter: Meter, loopBars: number, onBeat: BeatCallback) {
    const T = this.Tone
    if (!T || !this.ready) return

    const transport = T.getTransport()
    transport.stop()
    transport.cancel()
    this.players.forEach((p) => p.stop())
    this.repeatIds = []

    // Let any in-flight Transport.schedule callbacks finish before rescheduling.
    // Without this gap, callbacks from the cancelled schedule can still fire
    // with an audioTime that conflicts with the new schedule's time-0 events.
    await new Promise<void>((resolve) => setTimeout(resolve, 30))

    transport.bpm.value = bpm

    const barDur = barDurationSec(bpm, meter)
    const loopDur = loopDurationSec(bpm, meter, loopBars)
    const offsets = beatOffsetsInBar(bpm, meter)

    transport.loop = true
    transport.loopStart = 0
    transport.loopEnd = loopDur

    // scheduleRepeat (not schedule) so each beat fires on every loop iteration.
    // transport.schedule fires ONCE — it does not repeat when the transport loops.
    // scheduleRepeat(callback, interval=loopDur, startOffset=t) fires at transport
    // position t, then again at t + loopDur (= t after the wrap), and so on.
    for (let bar = 0; bar < loopBars; bar++) {
      offsets.forEach((offset, beatIdx) => {
        const t = bar * barDur + offset
        const absoluteBeat = bar * meter.grouping.length + beatIdx
        const isDown = bar === 0 && beatIdx === 0

        transport.scheduleRepeat((audioTime) => {
          try {
            // A6 = 1760 Hz downbeat (bright, present), A5 = 880 Hz off-beats (warm, recedes)
            if (isDown) {
              this.clickHi?.triggerAttackRelease('A6', '32n', audioTime)
            } else {
              this.clickLo?.triggerAttackRelease('A5', '32n', audioTime)
            }
          } catch {
            // stale callback from a cancelled/restarted loop — safe to ignore
          }
          T.getDraw().schedule(() => onBeat(absoluteBeat), audioTime)
        }, loopDur, t)
      })
    }

    // Clips: also fire on every loop
    this.players.forEach((player) => {
      transport.scheduleRepeat(
        (time) => { try { player.start(time) } catch { /* stale */ } },
        loopDur,
        0
      )
    })

    // '+0.05' start offset: transport position 0 maps to Tone.now() + 50ms,
    // guaranteeing all time-0 events fire in the future, never at Tone.now().
    transport.start('+0.05')
  }

  stopLoop() {
    const T = this.Tone
    if (!T) return
    const transport = T.getTransport()
    transport.stop()
    transport.cancel()
    this.players.forEach((p) => p.stop())
    this.repeatIds = []
  }

  async addClip(id: string, blobUrl: string, bpm: number, meter: Meter, loopBars: number) {
    const T = this.Tone
    if (!T || !this.ready) return

    const existing = this.players.get(id)
    if (existing) { existing.stop(); existing.dispose() }

    const player = new T.Player({ loop: false }).toDestination()
    await player.load(blobUrl)
    this.players.set(id, player)

    const loopDur = loopDurationSec(bpm, meter, loopBars)
    const transport = T.getTransport()

    if (transport.state === 'started') {
      const id2 = transport.scheduleRepeat(
        (time) => { player.start(time) },
        loopDur,
        0
      )
      this.repeatIds.push(id2)
    }
  }

  removeClip(id: string) {
    const p = this.players.get(id)
    if (p) { p.stop(); p.dispose(); this.players.delete(id) }
  }

  setClipMuted(id: string, muted: boolean) {
    const p = this.players.get(id)
    if (p) p.mute = muted
  }

  async startRecording(onDone: (blob: Blob) => void): Promise<void> {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    this.chunks = []
    const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/ogg'
    this.recorder = new MediaRecorder(stream, { mimeType })
    this.recorder.ondataavailable = (e) => { if (e.data.size > 0) this.chunks.push(e.data) }
    this.recorder.onstop = () => {
      const blob = new Blob(this.chunks, { type: mimeType })
      onDone(blob)
      stream.getTracks().forEach((t) => t.stop())
    }
    this.recorder.start()
  }

  stopRecording() {
    if (this.recorder?.state === 'recording') this.recorder.stop()
  }

  updateBpm(bpm: number) {
    if (this.Tone) this.Tone.getTransport().bpm.value = bpm
  }

  isReady() { return this.ready }
}

export const engine = new AudioEngine()
