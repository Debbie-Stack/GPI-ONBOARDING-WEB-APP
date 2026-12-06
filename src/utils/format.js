export function getWelcomeMessage(date = new Date()) {
  const hour = date.getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export function getInitials(name) {
  return name.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()
}

export function getFridayWeekKey(date) {
  const friday = new Date(date)
  friday.setHours(0, 0, 0, 0)
  friday.setDate(friday.getDate() - ((friday.getDay() - 5 + 7) % 7))
  return `${friday.getFullYear()}-${String(friday.getMonth() + 1).padStart(2, '0')}-${String(friday.getDate()).padStart(2, '0')}`
}

export function getUpcomingFriday(date) {
  const friday = new Date(date)
  friday.setHours(12, 0, 0, 0)
  friday.setDate(friday.getDate() + ((5 - friday.getDay() + 7) % 7))
  return new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(friday)
}
