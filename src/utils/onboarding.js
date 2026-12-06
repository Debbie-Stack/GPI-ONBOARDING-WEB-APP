import { onboardingStartDate } from '../data/onboardingMockData'

export function getDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function getEmployeeResumptionDate(account) {
  const savedDate = account?.resumptionDate || account?.startDate ||
    (typeof account?.registeredAt === 'string' ? account.registeredAt.slice(0, 10) : '')
  return /^\d{4}-\d{2}-\d{2}$/.test(savedDate) ? savedDate : onboardingStartDate
}

export function getCurrentOnboardingDay(now = new Date(), startDate = onboardingStartDate) {
  const start = new Date(`${startDate}T12:00:00`)
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12)
  return Math.max(1, Math.min(90, Math.floor((today - start) / 86400000) + 1))
}

export function getOnboardingProgress(tasks) {
  const completed = tasks.filter((task) => task.isCompleted || task.status === 'Completed').length
  const total = tasks.length
  return {
    total,
    completed,
    outstanding: total - completed,
    percentage: total ? Math.round((completed / total) * 100) : 0,
  }
}

export function getDayState(day, tasks, currentDay) {
  const dayTasks = tasks.filter((task) => task.onboardingDay === day)
  if (!dayTasks.length) return 'no-activities'
  const completed = dayTasks.filter((task) => task.isCompleted || task.status === 'Completed').length
  if (completed === dayTasks.length) return 'completed'
  if (day > currentDay) return 'upcoming'
  if (completed > 0) return 'partial'
  return 'incomplete'
}

export function getTaskStatus(task, now = new Date()) {
  if (task.isCompleted || task.status === 'Completed') return 'Completed'
  if (task.status === 'Pending Review') return 'Pending Review'
  if (task.status === 'Overdue' || (task.scheduledDate && task.scheduledDate < getDateKey(now))) return 'Overdue'
  return task.status || 'Not Started'
}
