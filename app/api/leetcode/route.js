import { activityRoute } from '../activity'

export const GET = activityRoute(2025, async (year) => {
  const query = `
    query getUserProfile($username: String!, $year: Int) {
      matchedUser(username: $username) {
        submitStatsGlobal { acSubmissionNum { difficulty count } }
        userCalendar(year: $year) { submissionCalendar }
      }
    }
  `
  const res = await fetch('https://leetcode.com/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Referer: 'https://leetcode.com' },
    body: JSON.stringify({ query, variables: { username: 'Swayam2026', year } }),
    next: { revalidate: 3600 },
  })
  if (!res.ok) throw new Error(`LeetCode returned ${res.status}`)
  const { data } = await res.json()
  const user = data.matchedUser
  const calendar = {}
  for (const [timestamp, count] of Object.entries(JSON.parse(user.userCalendar.submissionCalendar))) {
    const date = new Date(Number(timestamp) * 1000).toISOString().slice(0, 10)
    calendar[date] = (calendar[date] || 0) + count
  }
  const solved = {}
  for (const { difficulty, count } of user.submitStatsGlobal.acSubmissionNum) {
    solved[difficulty === 'All' ? 'total' : difficulty.toLowerCase()] = count
  }
  return { calendar, solved }
})
