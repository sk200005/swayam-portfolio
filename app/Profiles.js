import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowUpRight, CalendarDays, ChevronDown, Github } from 'lucide-react'

const day = 86400000
const dateLabel = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' })
const monthLabel = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' })

function summarize({ start, end, calendar }) {
  const first = Date.parse(start)
  const last = Date.parse(end)
  if (!Number.isFinite(first) || !Number.isFinite(last) || last < first ||
      last - first > 365 * day || !calendar || typeof calendar !== 'object') {
    throw new Error('Invalid activity calendar')
  }
  const days = []
  let total = 0, active = 0, streak = 0, longest = 0, peak = 0, weekend = 0
  for (let time = first; time <= last; time += day) {
    const date = new Date(time)
    const count = calendar[date.toISOString().slice(0, 10)] ?? 0
    if (!Number.isSafeInteger(count) || count < 0) throw new Error('Invalid activity count')
    days.push({ date, count })
    total += count
    if (count) active++
    streak = count ? streak + 1 : 0
    longest = Math.max(longest, streak)
    peak = Math.max(peak, count)
    if ([0, 6].includes(date.getUTCDay())) weekend += count
  }
  return { days, total, active, longest, peak, weekend }
}

function Heatmap({ days, unit }) {
  const [index, setIndex] = useState(days.length - 1)
  const scroll = useRef(null)
  const offset = days[0].date.getUTCDay()
  const weeks = Math.max(53, Math.ceil((days.length + offset) / 7))
  const selected = days[index]
  useEffect(() => {
    scroll.current.scrollLeft = scroll.current.scrollWidth
  }, [])
  function navigate(event) {
    const delta = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }[event.key]
    if (!delta) return
    event.preventDefault()
    const next = Math.max(0, Math.min(days.length - 1, index + delta))
    setIndex(next)
    scroll.current.querySelectorAll('.activity-day')[next].focus()
  }
  return <>
    <div className="activity-scroll" ref={scroll}>
      <div className="activity-grid" style={{ '--weeks': weeks }} onKeyDown={navigate}>
        {['Mon', 'Wed', 'Fri'].map((name, i) =>
          <span key={name} style={{ gridArea: `${3 + 2*i} / 1` }}>{name}</span>)}
        {days.map(({ date }, i) => {
          const week = Math.floor((i + offset) / 7)
          if (date.getUTCDate() !== 1 || week > weeks - 2) return null
          return <span key={i} style={{ gridArea: `1 / ${week + 2}` }}>{monthLabel.format(date)}</span>
        })}
        {days.map(({ date, count }, i) =>
          <button key={i} className="activity-day" tabIndex={i === index ? 0 : -1}
            aria-label={`${dateLabel.format(date)}, ${count} ${unit}${count === 1 ? '' : 's'}`}
            style={{ gridArea: `${date.getUTCDay() + 2} / ${Math.floor((i + offset) / 7) + 2}` }}
            data-level={count >= 8 ? 4 : count >= 4 ? 3 : count >= 2 ? 2 : count}
            onPointerEnter={() => setIndex(i)} onFocus={() => setIndex(i)} onClick={() => setIndex(i)} />)}
      </div>
    </div>
    <div className="activity-footer">
      <span>{dateLabel.format(selected.date)} · {selected.count} {unit}{selected.count === 1 ? '' : 's'}</span>
      <span className="activity-scale">Less {[0,1,2,3,4].map(n => <i key={n} data-level={n} />)} More</span>
    </div>
  </>
}

function Profile({ name, username, url, endpoint, firstYear }) {
  const github = name === 'GitHub'
  const current = new Date().getUTCFullYear()
  const [year, setYear] = useState('')
  const [retry, setRetry] = useState(0)
  const [stats, setStats] = useState(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const request = new AbortController()
    setFailed(false)
    setStats(null)
    // Older cached responses lack the date range required by the heatmap.
    const query = new URLSearchParams({ v: '3' })
    if (year) query.set('year', year)
    fetch('/api/' + endpoint + '?' + query, { signal: request.signal, cache: 'no-cache' })
      .then(response => {
        if (!response.ok) throw new Error()
        return response.json()
      })
      .then(data => {
        if (request.signal.aborted) return
        if (!github && !['total', 'easy', 'medium', 'hard'].every(key => Number.isSafeInteger(data.solved?.[key]))) {
          throw new Error('Invalid LeetCode totals')
        }
        setStats({ ...summarize(data), solved: data.solved, updated: String(data.updated ?? data.end) })
      })
      .catch(() => { if (!request.signal.aborted) setFailed(true) })
    return () => request.abort()
  }, [endpoint, github, year, retry])

  const metrics = [
    [github ? 'Contributions' : 'Problems solved', github ? stats?.total : stats?.solved.total],
    ['Active days', stats?.active], ['Max streak', stats?.longest],
  ]
  const breakdown = github
    ? [['Weekdays', stats && stats.total - stats.weekend], ['Weekends', stats?.weekend], ['Peak day', stats?.peak]]
    : [['Easy', stats?.solved.easy], ['Medium', stats?.solved.medium], ['Hard', stats?.solved.hard]]

  return <article className="panel activity" aria-label={name + ' profile'}>
    <div className="activity-header">
      {github ? <Github size={34} aria-hidden /> :
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
          <path d="M15 2 5 12q-2 2 0 4l5 5q3 2.5 6 0l2-2M9 8q4-4 8 0l1 1M12 14h9"/>
        </svg>}
      <div><h3>{name}</h3>{username}</div>
      <a data-activity={github ? 'github_profile' : 'leetcode_profile'} href={url} target="_blank" rel="noopener" aria-label={'View ' + name + ' profile'}>View Profile <ArrowUpRight size={16} /></a>
    </div>
    <div className="activity-stats">
      {metrics.map(([label, value]) => <div key={label}><strong>{value ?? '—'}</strong>{label}</div>)}
      <div className="activity-badges">
        {breakdown.map(([label, value]) => <span key={label}>{label} <b>{value ?? '—'}</b></span>)}
      </div>
    </div>
    <div className="activity-toolbar">
      <span>{stats && 'Updated ' + stats.updated}</span>
      <label><CalendarDays size={16} />
        <select aria-label={name + ' activity period'} value={year} onChange={event => setYear(event.target.value)}>
          <option value="">Last 365 days</option>
          {Array.from({ length: current - firstYear + 1 }, (_, i) => <option key={i}>{current - i}</option>)}
        </select><ChevronDown size={16} />
      </label>
    </div>
    {stats ? <Heatmap key={year} days={stats.days} unit={github ? 'contribution' : 'submission'} /> :
      <div className="activity-status" role="status">{failed ? <>Activity unavailable. <button onClick={() => setRetry(retry + 1)}>Retry</button></> : 'Loading activity…'}</div>}
  </article>
}

export default function Profiles() {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  if (!mounted) return null
  return <>
    {createPortal(<Profile name="GitHub" username="sk200005" url="https://github.com/sk200005/" endpoint="github-heatmap" firstYear={2024} />, document.getElementById('github-profile'))}
    {createPortal(<Profile name="LeetCode" username="Swayam2026" url="https://leetcode.com/u/Swayam2026/" endpoint="leetcode" firstYear={2025} />, document.getElementById('leetcode-profile'))}
  </>
}
