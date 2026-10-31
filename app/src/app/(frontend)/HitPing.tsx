'use client'
import { usePathname } from 'next/navigation'
import { useEffect } from 'react'
export default function HitPing() {
  const p = usePathname()
  useEffect(() => { navigator.sendBeacon?.('/track', JSON.stringify({ path: p })) }, [p])
  return null
}
