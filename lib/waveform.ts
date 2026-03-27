// Draw a min/max waveform onto a canvas element
export function drawWaveform(
  canvas: HTMLCanvasElement,
  blob: Blob,
  color: string
): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  blob.arrayBuffer().then((buf) => {
    const audioCtx = new AudioContext()
    audioCtx.decodeAudioData(buf, (audioBuffer) => {
      audioCtx.close()
      const data = audioBuffer.getChannelData(0)
      const W = canvas.width
      const H = canvas.height
      const step = Math.max(1, Math.floor(data.length / W))
      const amp = H / 2

      ctx.clearRect(0, 0, W, H)
      ctx.strokeStyle = color
      ctx.lineWidth = 1.5
      ctx.beginPath()

      for (let i = 0; i < W; i++) {
        let min = 1,
          max = -1
        for (let j = 0; j < step; j++) {
          const s = data[i * step + j] ?? 0
          if (s < min) min = s
          if (s > max) max = s
        }
        const y1 = Math.round((1 + min) * amp)
        const y2 = Math.round((1 + max) * amp)
        ctx.moveTo(i + 0.5, y1)
        ctx.lineTo(i + 0.5, y2 === y1 ? y2 + 1 : y2)
      }

      ctx.stroke()
    })
  })
}
