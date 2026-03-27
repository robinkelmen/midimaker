'use client'

import { useEffect, useRef } from 'react'
import { drawWaveform } from '@/lib/waveform'

interface Props {
  blob: Blob
  color: string
  className?: string
}

export function Waveform({ blob, color, className }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    drawWaveform(canvas, blob, color)
  }, [blob, color])

  return (
    <canvas
      ref={canvasRef}
      width={480}
      height={48}
      className={className}
      style={{ width: '100%', height: 48 }}
    />
  )
}
