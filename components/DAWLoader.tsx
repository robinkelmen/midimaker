'use client'

import dynamic from 'next/dynamic'

const DAW = dynamic(() => import('@/components/DAW').then((m) => m.DAW), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center h-screen bg-zinc-950 text-zinc-600 text-sm font-mono">
      loading audio engine…
    </div>
  ),
})

export function DAWLoader() {
  return <DAW />
}
