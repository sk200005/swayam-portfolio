'use client'

import { useEffect, useRef, useState } from 'react'

const preference = 'portfolio-replay-consent-v1'

function startReplay() {
  // Queue consent before the asynchronous Clarity tag starts.
  window.clarity ||= function () {
    (window.clarity.q ||= []).push(arguments)
  }
  window.clarity('consentv2', { analytics_Storage: 'granted', ad_Storage: 'denied' })
  const script = document.createElement('script')
  script.async = true
  script.src = 'https://www.clarity.ms/tag/zw5mebugo2'
  document.head.appendChild(script)
}

function trackClick(event) {
  const action = event.target.closest?.('a[data-activity]')?.dataset.activity
  if (action) window.clarity('event', action)
}

export default function ReplayConsent() {
  const [open, setOpen] = useState(false)
  const [enabled, setEnabled] = useState(false)
  const panel = useRef(null)

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return
    const settings = document.getElementById('privacy-settings')
    if (!settings) return
    settings.hidden = false
    function show() {
      setOpen(true)
      requestAnimationFrame(() => panel.current?.focus())
    }
    let saved
    try {
      saved = localStorage.getItem(preference)
    } catch { /* Storage may be blocked. Ask for this page only. */ }
    setOpen(saved !== 'yes' && saved !== 'no')
    setEnabled(saved === 'yes')
    settings.addEventListener('click', show)
    return () => settings.removeEventListener('click', show)
  }, [])

  useEffect(() => {
    if (!enabled) return
    startReplay()
    document.addEventListener('click', trackClick)
    function onStorage(event) {
      if ((event.key === preference || event.key === null) && event.newValue !== 'yes') {
        window.location.reload()
      }
    }
    window.addEventListener('storage', onStorage)
    return () => {
      document.removeEventListener('click', trackClick)
      window.removeEventListener('storage', onStorage)
    }
  }, [enabled])

  function choose(allow) {
    try {
      localStorage.setItem(preference, allow ? 'yes' : 'no')
    } catch { /* Keep the choice in memory for this page. */ }
    if (enabled && !allow) {
      window.clarity('consentv2', { analytics_Storage: 'denied', ad_Storage: 'denied' })
      // Unload the running recorder as well as revoking cookie consent.
      window.location.reload()
      return
    }
    setEnabled(allow)
    setOpen(false)
  }

  if (!open) return null
  return (
    <aside className="replay-consent" aria-labelledby="replay-title" tabIndex={-1} ref={panel}>
      <strong id="replay-title">Allow session replay?</strong>
      <p>Vercel counts visits. With your permission, Microsoft Clarity uses cookies
        and records clicks and scrolling to help improve this site. Contact fields
        are masked. Change your choice in Privacy settings below.</p>
      <div>
        <button onClick={() => choose(false)}>Decline</button>
        <button onClick={() => choose(true)}>Allow</button>
      </div>
    </aside>
  )
}
