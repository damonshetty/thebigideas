'use client'
import { useState } from 'react'
/** Click-to-load facade: nothing is fetched from ourworldindata.org until the reader asks for the chart. */
export default function OwidEmbed({ src, title }: { src: string; title: string }) {
  const [on, setOn] = useState(false)
  return on
    ? <iframe src={src} title={`${title} (Our World in Data chart)`} loading="lazy" referrerPolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-popups" style={{ width: '100%', height: 600, border: 0 }} allow="fullscreen" />
    : <div className="owid-facade"><p className="small">This chart loads from Our World in Data (a third-party site) only when you ask.</p>
        <button type="button" className="btn" onClick={() => setOn(true)}>Load chart: {title}</button></div>
}
