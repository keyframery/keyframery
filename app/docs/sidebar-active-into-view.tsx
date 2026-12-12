"use client"

import { useSidebar } from "fumadocs-ui/components/sidebar/base"
import { usePathname } from "next/navigation"
import { useEffect } from "react"

/** With ~120 pages, a visitor who lands deep in the docs should see where they are: bring the active
 *  sidebar link into view when it is outside the sidebar's scroll area. Never moves it otherwise. */
export function SidebarActiveIntoView() {
  const pathname = usePathname()
  const { mode, open, setOpen } = useSidebar()

  // Fumadocs exposes a drawer toggle but only binds a keyboard shortcut for the desktop rail.
  useEffect(() => {
    if (mode !== "drawer" || !open) return
    function dismiss(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented || document.querySelector('[aria-modal="true"]')) return
      setOpen(false)
      document.querySelector<HTMLButtonElement>('#nd-subnav [aria-controls="nd-sidebar-mobile"]')?.focus()
    }
    window.addEventListener("keydown", dismiss)
    return () => window.removeEventListener("keydown", dismiss)
  }, [mode, open, setOpen])

  useEffect(() => {
    if (mode === "drawer" && !open) return
    const frame = requestAnimationFrame(() => {
      const rail = document.getElementById(mode === "drawer" ? "nd-sidebar-mobile" : "nd-sidebar")
      const link = rail?.querySelector<HTMLElement>('a[data-active="true"]')
      const viewport = link?.closest<HTMLElement>('[data-id$="-viewport"]')
      if (!link || !viewport) return
      const box = viewport.getBoundingClientRect()
      const item = link.getBoundingClientRect()
      if (item.top >= box.top + 24 && item.bottom <= box.bottom - 24) return
      viewport.scrollTop += item.top - box.top - box.height / 3
    })
    return () => cancelAnimationFrame(frame)
  }, [mode, open, pathname])
  return null
}
