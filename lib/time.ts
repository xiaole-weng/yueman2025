export function todayRange() {
  const now = new Date()
  const sh = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Shanghai' }))
  const start = new Date(sh.getFullYear(), sh.getMonth(), sh.getDate())
  const end = new Date(start); end.setDate(end.getDate() + 1)
  return { start, end }
}