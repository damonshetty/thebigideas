'use client'
import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
/** Mobile menu button. Without JS the nav stays visible (CSS shows it unless .js-menu is set). */
export default function MenuToggle() {
  const [open, setOpen] = useState(false)
  const path = usePathname()
  useEffect(() => { document.documentElement.classList.add('js-menu') }, [])
  useEffect(() => { setOpen(false) }, [path])
  useEffect(() => { document.getElementById('main-nav')?.classList.toggle('open', open) }, [open])
  return <button type="button" className="menu-btn" aria-controls="main-nav" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Close' : 'Menu'}</button>
}
