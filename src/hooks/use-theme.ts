import { useSyncExternalStore } from 'react'

const root = () => document.documentElement

export function useIsDark() {
  return useSyncExternalStore(
    cb => {
      const o = new MutationObserver(cb)
      o.observe(root(), { attributes: true, attributeFilter: ['class'] })
      return () => o.disconnect()
    },
    () => root().classList.contains('dark'),
    () => false,
  )
}

/** Toggles dark mode with a circular reveal from (x, y) where supported, otherwise a colour fade. */
export function toggleTheme(x = innerWidth / 2, y = 0) {
  const apply = () => {
    const dark = !root().classList.contains('dark')
    root().classList.toggle('dark', dark)
    try { localStorage.theme = dark ? 'dark' : 'light' } catch { /* storage blocked */ }
  }
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    root().classList.add('theme-fade')
    apply()
    setTimeout(() => root().classList.remove('theme-fade'), 400)
    return
  }
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  document.startViewTransition(apply).ready.then(() =>
    root().animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
      { duration: 550, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' },
    ),
  )
}
