import { activityRoute } from '../activity'

export const GET = activityRoute(2024, async (year) => {
  const response = await fetch(
    `https://github.com/users/sk200005/contributions?from=${year}-01-01&to=${year}-12-31`,
    { headers: { 'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'en' }, next: { revalidate: 3600 } }
  )
  if (!response.ok) throw new Error(`GitHub returned ${response.status}`)
  const html = await response.text()
  // GitHub stores exact counts in tooltips associated with each day by ID.
  const counts = new Map()
  for (const [, id, count] of html.matchAll(/<tool-tip[^>]*for="([^"]+)"[^>]*>\s*(No|[\d,]+) contributions?/gi)) {
    counts.set(id, count === 'No' ? 0 : Number(count.replaceAll(',', '')))
  }
  const calendar = {}
  for (const [, date, id] of html.matchAll(/data-date="([\d-]+)"[^>]*id="([^"]+)"/g)) {
    if (counts.has(id)) calendar[date] = counts.get(id)
  }
  if (Object.keys(calendar).length < 365) throw new Error('Missing contribution calendar')
  return { calendar }
})
