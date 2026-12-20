const day = 86400000

export function activityRoute(firstYear, load) {
  return async function GET(request) {
    const today = new Date().toISOString().slice(0, 10)
    const current = Number(today.slice(0, 4))
    const value = new URL(request.url).searchParams.get('year')
    const year = Number(value)
    if (value !== null && (!/^\d{4}$/.test(value) || year < firstYear || year > current)) {
      return Response.json({ error: 'Invalid year' }, { status: 400 })
    }
    const start = year ? year + '-01-01' : new Date(Date.parse(today) - 364 * day).toISOString().slice(0, 10)
    const end = year && year < current ? year + '-12-31' : today
    try {
      const last = Number(end.slice(0, 4))
      const first = Number(start.slice(0, 4))
      const years = first === last || first < firstYear ? [last] : [last, first]
      const [data, previous] = await Promise.all(years.map(load))
      const days = { ...previous?.calendar, ...data.calendar }
      data.calendar = Object.fromEntries(
        Object.entries(days).filter(([date]) => date >= start && date <= end)
      )
      return Response.json({ ...data, start, end, updated: today }, {
        headers: { 'Cache-Control': 'public, max-age=3600, stale-while-revalidate=3600' },
      })
    } catch (error) {
      console.error('Activity unavailable', error)
      return Response.json({ error: 'Activity unavailable' }, { status: 502 })
    }
  }
}
