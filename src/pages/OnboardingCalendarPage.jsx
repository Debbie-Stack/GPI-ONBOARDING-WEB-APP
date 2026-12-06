import { useMemo, useRef, useState } from 'react'
import {
  ArrowRight, Award, BookOpen, Check, CheckCircle2, ChevronLeft,
  ChevronRight, Clock3, Flag, Sparkles, Target,
} from 'lucide-react'
import Modal from '../components/ui/Modal'
import AssignedBuddyCard from '../components/dashboard/AssignedBuddyCard'
import WelcomeBanner from '../components/dashboard/WelcomeBanner'
import WeeklyCheckin from '../components/feedback/WeeklyCheckin'
import { roles } from '../data/mockData'
import { onboardingMilestones, onboardingStartDate } from '../data/onboardingMockData'
import {
  getCurrentOnboardingDay, getDateKey, getDayState, getOnboardingProgress, getTaskStatus,
} from '../utils/onboarding'

const weekNumbers = Array.from({ length: 13 }, (_, index) => index + 1)

function getDayFocus(day) {
  const milestoneFocus = {
    1: ['Welcome to GPI', 'Start with the people, purpose and practical essentials that will help you feel at home.'],
    5: ['Your first-week check-in', 'Reflect on what you have learned and agree your next steps with your manager and Buddy.'],
    14: ['Learning review', 'Connect your training to everyday work and identify the support that will help you grow.'],
    30: ['Your first-month review', 'Recognise your progress and align on priorities for the next stage.'],
    45: ['Development check', 'Pause to review your strengths, learning goals and contribution so far.'],
    60: ['Two-month review', 'Review your performance, confidence and development with your manager.'],
    75: ['Final-stage review', 'Bring your learning together and prepare for the final onboarding assessment.'],
    90: ['A confident next chapter', 'Celebrate your progress and agree how you will continue to develop in your role.'],
  }
  if (milestoneFocus[day]) return milestoneFocus[day]
  if (day <= 5) return ['Build your GPI foundations', 'Get to know your team, department, tools and the ways work gets done.']
  if (day <= 14) return ['Learn by doing', 'Practise your role with guidance, ask questions and share feedback as you settle in.']
  if (day <= 30) return ['Grow your confidence', 'Apply what you have learned through guided work, team connection and reflection.']
  if (day <= 60) return ['Contribute and develop', 'Take on meaningful responsibilities while building skills and reviewing your progress.']
  return ['Strengthen your independence', 'Bring your learning together and prepare to take your next steps with confidence.']
}

function formatScheduledDate(dateString) {
  if (!dateString) return ''
  return new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
    .format(new Date(`${dateString}T12:00:00`))
}

function TaskStatus({ status }) {
  return <span className={`journey-status ${status.toLowerCase().replaceAll(' ', '-')}`}><i />{status}</span>
}

function JourneyTask({ task, selectedDay, currentDay, onToggle, onNoteChange }) {
  const completed = Boolean(task.isCompleted || task.status === 'Completed')
  const isLocked = selectedDay > currentDay
  const status = isLocked ? 'Upcoming' : getTaskStatus(task)

  return (
    <article className={`journey-daily-task ${completed ? 'is-completed' : ''} ${isLocked ? 'is-locked' : ''}`}>
      <label className="journey-task-checkbox" htmlFor={`journey-task-${task.id}`}>
        <input
          id={`journey-task-${task.id}`}
          type="checkbox"
          checked={completed}
          disabled={isLocked}
          onChange={() => onToggle(task)}
          aria-label={`${completed ? 'Reopen' : 'Mark complete'}: ${task.title}`}
        />
        <span aria-hidden="true">{completed && <Check size={14} />}</span>
      </label>
      <div className="journey-daily-task-content">
        <div className="journey-daily-task-heading">
          <div>
            <h3 className={completed ? 'completed-title' : ''}>{task.title}</h3>
            <p>{task.description}</p>
          </div>
          <TaskStatus status={status} />
        </div>
        <div className="journey-task-meta">
          <span className="journey-category">{task.category}</span>
          <span><Target size={13} /> {task.owner === 'New Employee' ? 'Assigned to you' : `Owner · ${task.owner}`}</span>
          <span><Clock3 size={13} /> {task.estimatedDuration}</span>
          <span className={`journey-priority ${task.priority.toLowerCase()}`}>{task.priority} priority</span>
        </div>
        {isLocked && <p className="journey-locked-note">Available on Day {selectedDay}</p>}
        {task.resourceLink && <a className="journey-resource-link" href={task.resourceLink} target="_blank" rel="noreferrer"><BookOpen size={13} /> Open learning resource <ArrowRight size={13} /></a>}
        {completed && task.completedAt && <p className="journey-task-completed-at"><CheckCircle2 size={13} /> Completed {new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' }).format(new Date(task.completedAt))}</p>}
        <details className="journey-task-notes">
          <summary>{task.notes ? 'View or edit note' : 'Add an optional note'}</summary>
          <textarea value={task.notes || ''} onChange={(event) => onNoteChange(task.id, event.target.value)} rows="2" placeholder="Add a note for this activity…" aria-label={`Notes for ${task.title}`} />
        </details>
      </div>
    </article>
  )
}

export default function OnboardingCalendarPage({
  role,
  resumptionDate = onboardingStartDate,
  tasks,
  setTasks,
  celebratedDays,
  setCelebratedDays,
  assignedBuddyId = '',
  availableBuddies = [],
  onAssignBuddy,
  checkinSubmissions = [],
  checkinDrafts = {},
  onSaveCheckinDraft,
  onSubmitCheckin,
  buddyObservations = [],
  managerReviews = [],
  hodFeedback = [],
  guidedTourSeen = false,
}) {
  const currentDay = getCurrentOnboardingDay(undefined, resumptionDate)
  const [selectedDay, setSelectedDay] = useState(currentDay)
  const [selectedWeek, setSelectedWeek] = useState(Math.ceil(currentDay / 7))
  const [celebrationDay, setCelebrationDay] = useState(null)
  const [buddyNotice, setBuddyNotice] = useState('')
  const progressRef = useRef(null)
  const progress = useMemo(() => getOnboardingProgress(tasks), [tasks])
  const selectedTasks = useMemo(() => tasks.filter((task) => task.onboardingDay === selectedDay), [tasks, selectedDay])
  const selectedDayState = getDayState(selectedDay, tasks, currentDay)
  const completedToday = selectedTasks.filter((task) => task.isCompleted || task.status === 'Completed').length
  const dayComplete = selectedTasks.length > 0 && completedToday === selectedTasks.length
  const dayFocus = getDayFocus(selectedDay)
  const weekStart = (selectedWeek - 1) * 7 + 1
  const weekEnd = Math.min(weekStart + 6, 90)
  const weekDays = Array.from({ length: weekEnd - weekStart + 1 }, (_, index) => weekStart + index)
  const currentDate = new Date(`${resumptionDate}T12:00:00`)
  currentDate.setDate(currentDate.getDate() + currentDay - 1)
  const currentDateLabel = formatScheduledDate(getDateKey(currentDate))
  const selectedDate = new Date(`${resumptionDate}T12:00:00`)
  selectedDate.setDate(selectedDate.getDate() + selectedDay - 1)
  const completedMilestones = new Set(onboardingMilestones.filter((milestone) => {
    const milestoneTasks = tasks.filter((task) => task.onboardingDay === milestone.day)
    return milestoneTasks.length > 0 && milestoneTasks.every((task) => task.isCompleted || task.status === 'Completed')
  }).map((milestone) => milestone.day))
  const nextMilestone = onboardingMilestones.find((milestone) => milestone.day > currentDay && !completedMilestones.has(milestone.day))
    || onboardingMilestones.find((milestone) => !completedMilestones.has(milestone.day))
  const completedDayCount = Array.from({ length: 90 }, (_, index) => getDayState(index + 1, tasks, currentDay))
    .filter((state) => state === 'completed').length
  const buddies = availableBuddies.map((buddy) => ({
    ...buddy,
    role: roles.find((item) => item.id === buddy.roleId)?.short || 'Onboarding Buddy',
  }))
  const assignedBuddy = buddies.find((buddy) => buddy.id === assignedBuddyId) || null

  function chooseDay(day) {
    setSelectedDay(day)
    setSelectedWeek(Math.ceil(day / 7))
  }

  function navigateDay(direction) {
    chooseDay(Math.max(1, Math.min(90, selectedDay + direction)))
  }

  function updateTask(taskId, update) {
    setTasks((current) => current.map((task) => task.id === taskId ? { ...task, ...update } : task))
  }

  function toggleTask(task) {
    if (selectedDay > currentDay) return
    const wasCompleted = Boolean(task.isCompleted || task.status === 'Completed')
    const nextTaskStatus = wasCompleted
      ? (task.scheduledDate < getDateKey(new Date()) ? 'Overdue' : 'Not Started')
      : 'Completed'
    const nextTasks = tasks.map((item) => item.id === task.id ? {
      ...item,
      isCompleted: !wasCompleted,
      status: nextTaskStatus,
      completedAt: wasCompleted ? null : new Date().toISOString(),
    } : item)
    setTasks(nextTasks)

    if (!wasCompleted) {
      const nextDayTasks = nextTasks.filter((item) => item.onboardingDay === selectedDay)
      const dayIsComplete = nextDayTasks.length > 0 && nextDayTasks.every((item) => item.isCompleted || item.status === 'Completed')
      if (dayIsComplete && !celebratedDays.includes(selectedDay)) {
        setCelebratedDays((current) => current.includes(selectedDay) ? current : [...current, selectedDay])
        setCelebrationDay(selectedDay)
      }
    }
  }

  function updateTaskNote(taskId, notes) {
    updateTask(taskId, { notes })
  }

  function closeCelebration() {
    setCelebrationDay(null)
  }

  const celebrationProgress = celebrationDay === null ? progress : getOnboardingProgress(tasks)
  const milestoneAtSelectedDay = onboardingMilestones.find((milestone) => milestone.day === selectedDay)
  const selectedDayLabel = selectedDayState === 'completed' ? 'Day complete' : selectedDayState === 'partial' ? 'In progress' : selectedDayState === 'upcoming' ? 'Upcoming' : selectedDayState === 'no-activities' ? 'No activities' : 'Ready to begin'

  return (
    <section className="journey-page journey-daily-page">
      <WelcomeBanner
        role={role}
        date={currentDateLabel}
        subtitle="Your GPI 90-Day Journey is the home for today’s activities, learning and onboarding progress."
      />
      <div className="journey-page-heading" aria-labelledby="journey-page-title">
        <div>
          <h2 id="journey-page-title">My 90-Day Onboarding Journey</h2>
          <p>Every day is a step towards becoming an integral part of the GPI team. Complete your daily activities, learn, grow and progress through your onboarding journey.</p>
          <div className="journey-resumption-date"><span>Date of Resumption</span><strong>{new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${resumptionDate}T12:00:00`))}</strong></div>
        </div>
      </div>

      <section className="journey-dashboard-overview" ref={progressRef} aria-label="Onboarding progress overview">
        <div className="journey-dashboard-progress">
          <div className="journey-dashboard-progress-heading">
            <div><span className="journey-summary-label">YOUR JOURNEY PROGRESS</span><strong>{progress.percentage}<small>%</small></strong></div>
            <span className="journey-dashboard-progress-icon"><Award size={21} /></span>
          </div>
          <div className="journey-progress-track" role="progressbar" aria-label="Overall onboarding task progress" aria-valuenow={progress.percentage} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${progress.percentage}%` }} /></div>
          <div className="journey-progress-counts"><span><CheckCircle2 size={13} /> {progress.completed} completed</span><span>{progress.outstanding} remaining</span></div>
        </div>
        <div className="journey-overview-stat current-day"><span className="journey-summary-label">CURRENT DAY</span><strong>Day {currentDay}</strong><small>{currentDateLabel}</small></div>
        <div className="journey-overview-stat"><span className="journey-summary-label">COMPLETED DAYS</span><strong>{completedDayCount}<small> / 90</small></strong><small>One step at a time</small></div>
        <button type="button" className="journey-overview-next" onClick={() => nextMilestone && chooseDay(nextMilestone.day)} disabled={!nextMilestone}>
          <span className="journey-summary-label">NEXT MILESTONE</span>
          <strong>{nextMilestone ? `Day ${nextMilestone.day}` : 'Journey complete'}</strong>
          <small>{nextMilestone?.title || 'You have reached the end of the plan'}</small>
          {nextMilestone && <ArrowRight size={16} />}
        </button>
      </section>

      <section className="journey-day-progress" aria-label="Day 1 to 90 progress">
        <div className="journey-day-progress-heading"><div><strong>Your 90-day path</strong><span>Current day · {currentDay} of 90</span></div><b>{completedDayCount} days completed</b></div>
        <div className="journey-day-progress-track" role="progressbar" aria-label="Current day in onboarding journey" aria-valuenow={currentDay} aria-valuemin={1} aria-valuemax={90}>
          <span className="journey-day-progress-fill" style={{ width: `${((currentDay - 1) / 89) * 100}%` }} />
          {onboardingMilestones.map((milestone) => <button
            type="button"
            key={milestone.day}
            className={`journey-path-marker ${milestone.day <= currentDay ? 'passed' : ''} ${completedMilestones.has(milestone.day) ? 'completed' : ''}`}
            style={{ left: `${((milestone.day - 1) / 89) * 100}%` }}
            onClick={() => chooseDay(milestone.day)}
            title={`Day ${milestone.day}: ${milestone.title}`}
            aria-label={`Go to Day ${milestone.day}, ${milestone.title}`}
          ><i /></button>)}
          <span className="journey-current-day-marker" style={{ left: `${((currentDay - 1) / 89) * 100}%` }} />
        </div>
        <div className="journey-path-ends"><span>Day 1 · Welcome</span><span>Day 90 · Completion</span></div>
      </section>

      <section className="journey-day-selector" aria-label="Select an onboarding day">
        <div className="journey-selector-heading"><div><h2>Choose your day</h2><p>Explore your journey week by week. Future activities are preview-only until their day arrives.</p></div>
          <button type="button" className="journey-current-day-button" onClick={() => chooseDay(currentDay)}>Go to current day <ArrowRight size={14} /></button>
        </div>
        <div className="journey-week-selector" role="tablist" aria-label="Onboarding weeks">
          {weekNumbers.map((week) => {
            const firstDay = (week - 1) * 7 + 1
            const lastDay = Math.min(firstDay + 6, 90)
            const selectedWeekTasks = tasks.filter((task) => task.onboardingDay >= firstDay && task.onboardingDay <= lastDay)
            const weekCompleted = selectedWeekTasks.length > 0 && selectedWeekTasks.every((task) => task.isCompleted || task.status === 'Completed')
            return <button type="button" role="tab" aria-selected={week === selectedWeek} key={week} className={`journey-week-tab ${week === selectedWeek ? 'active' : ''} ${weekCompleted ? 'completed' : ''}`} onClick={() => { setSelectedWeek(week); setSelectedDay(firstDay) }}>
              <strong>Week {week}</strong><span>Days {firstDay}–{lastDay}</span><small>{selectedWeekTasks.length ? `${selectedWeekTasks.length} activities` : 'Focus week'}</small>
            </button>
          })}
        </div>
        <div className="journey-day-selector-row">
          <button type="button" className="journey-day-arrow" onClick={() => navigateDay(-1)} disabled={selectedDay <= 1} aria-label="Previous day"><ChevronLeft size={18} /></button>
          <div className="journey-day-options">
            {weekDays.map((day) => {
              const status = getDayState(day, tasks, currentDay)
              const dayTasks = tasks.filter((task) => task.onboardingDay === day)
              return <button
                type="button"
                key={day}
                aria-pressed={selectedDay === day}
                aria-label={`Day ${day}, ${status.replaceAll('-', ' ')}, ${dayTasks.length} activities`}
                title={`Day ${day} · ${status.replaceAll('-', ' ')}${dayTasks.length ? ` · ${dayTasks.length} activities` : ''}`}
                className={`journey-day-option ${status} ${selectedDay === day ? 'selected' : ''} ${day === currentDay ? 'is-current' : ''}`}
                onClick={() => chooseDay(day)}
              >
                <span className="journey-day-option-number">{String(day).padStart(2, '0')}</span>
                <span className="journey-day-option-label">{day === currentDay ? 'Today' : `Day ${day}`}</span>
                <i aria-hidden="true">{status === 'completed' ? <Check size={11} /> : null}</i>
              </button>
            })}
          </div>
          <button type="button" className="journey-day-arrow" onClick={() => navigateDay(1)} disabled={selectedDay >= 90} aria-label="Next day"><ChevronRight size={18} /></button>
        </div>
      </section>

      <section className="journey-daily-panel" aria-live="polite">
        <div className="journey-daily-panel-heading">
          <div className="journey-daily-heading-copy">
            <span className={`journey-selected-day-badge ${selectedDayState}`}><Flag size={13} /> DAY {selectedDay} · {selectedDayLabel.toUpperCase()}</span>
            <h2>{dayFocus[0]}</h2>
            <p>{dayFocus[1]}</p>
            <span className="journey-selected-date">{formatScheduledDate(getDateKey(selectedDate))}</span>
          </div>
          <div className="journey-daily-navigation">
            <button type="button" className="journey-day-arrow" onClick={() => navigateDay(-1)} disabled={selectedDay <= 1} aria-label="Previous day"><ChevronLeft size={18} /></button>
            <strong>Day {selectedDay} <small>of 90</small></strong>
            <button type="button" className="journey-day-arrow" onClick={() => navigateDay(1)} disabled={selectedDay >= 90} aria-label="Next day"><ChevronRight size={18} /></button>
          </div>
        </div>

        {milestoneAtSelectedDay && <div className={`journey-milestone-callout ${completedMilestones.has(selectedDay) ? 'completed' : ''}`}>
          <span className="journey-milestone-icon"><Award size={17} /></span>
          <span><strong>{completedMilestones.has(selectedDay) ? 'Milestone achieved' : 'Milestone day'} · {milestoneAtSelectedDay.title}</strong><small>{completedMilestones.has(selectedDay) ? 'A meaningful step in your GPI journey.' : 'Complete today’s activities to mark this milestone.'}</small></span>
          {completedMilestones.has(selectedDay) && <CheckCircle2 size={17} />}
        </div>}

        {selectedTasks.length > 0 ? <>
          <div className="journey-daily-summary">
            <div><strong>{completedToday} of {selectedTasks.length} activities complete</strong><span>{dayComplete ? 'Today’s plan is complete. Well done.' : selectedDay > currentDay ? 'Preview these activities now; they unlock on the scheduled day.' : 'Work through each activity at your own pace.'}</span></div>
            <div className="journey-daily-progress"><span style={{ width: `${(completedToday / selectedTasks.length) * 100}%` }} /></div>
          </div>
          <div className="journey-daily-task-list">
            {selectedTasks.map((task) => <JourneyTask
              key={task.id}
              task={task}
              selectedDay={selectedDay}
              currentDay={currentDay}
              onToggle={toggleTask}
              onNoteChange={updateTaskNote}
            />)}
          </div>
          {dayComplete && !celebrationDay && <div className="journey-day-encouragement"><CheckCircle2 size={18} /><span><strong>A great day of progress.</strong> You have completed every activity for Day {selectedDay}.</span></div>}
        </> : <div className="journey-no-activities">
          <span><BookOpen size={21} /></span><strong>A day for your regular work</strong>
          <p>There are no scheduled onboarding activities for Day {selectedDay}. Keep applying what you have learned and return for your next guided activity.</p>
          {selectedDay > currentDay && <small>This day is part of your upcoming journey.</small>}
        </div>}
      </section>

      <section className="journey-milestones" aria-label="Onboarding milestones">
        <div className="journey-milestones-heading"><div><h2>Milestones along your journey</h2><p>Meaningful moments to recognise your learning and progress.</p></div>{nextMilestone && <span>Next · Day {nextMilestone.day}</span>}</div>
        <div className="journey-milestone-list">
          {onboardingMilestones.map((milestone) => <button
            type="button"
            key={milestone.day}
            className={`journey-milestone-card ${completedMilestones.has(milestone.day) ? 'completed' : ''} ${milestone.day === currentDay ? 'current' : ''}`}
            onClick={() => chooseDay(milestone.day)}
          >
            <span className="journey-milestone-card-day">{completedMilestones.has(milestone.day) ? <Check size={14} /> : milestone.day}</span>
            <span><strong>{milestone.title}</strong><small>{milestone.day === currentDay ? 'Today' : `Day ${milestone.day}`}</small></span>
          </button>)}
        </div>
      </section>

      <div className="journey-support-grid">
        {guidedTourSeen ? <AssignedBuddyCard
          employeeName={role.name}
          assignedBuddy={assignedBuddy}
          buddies={buddies}
          onAssign={onAssignBuddy}
          onContact={(buddy) => setBuddyNotice(`Your message to ${buddy.name} is ready.`)}
        /> : <section className="buddy-tour-placeholder"><strong>Assign your Buddy after the introductory tour</strong><p>Complete or dismiss the welcome guide to choose a registered Buddy.</p></section>}
        <WeeklyCheckin
          submissions={checkinSubmissions}
          drafts={checkinDrafts}
          onSaveDraft={onSaveCheckinDraft}
          onSubmit={onSubmitCheckin}
          buddyObservations={buddyObservations}
          managerReviews={managerReviews}
          hodFeedback={hodFeedback}
        />
      </div>
      {buddyNotice && <p className="employee-inline-notice" role="status">{buddyNotice}</p>}

      <p className="journey-demo-footnote"><Sparkles size={13} /> Progress and task updates are saved in this browser.</p>

      <Modal
        open={celebrationDay !== null}
        onOpenChange={(open) => { if (!open) closeCelebration() }}
        title={`Congratulations, ${role.name}!`}
        description={celebrationDay === null ? '' : "You've completed today's tasks!"}
      >
        {celebrationDay !== null && <div className="journey-celebration">
          <div className="journey-celebration-confetti" aria-hidden="true">{Array.from({ length: 14 }, (_, index) => <i key={index} style={{ left: `${4 + index * 6.8}%`, animationDelay: `${(index % 5) * 0.16}s` }} />)}</div>
          <span className="journey-celebration-icon"><Award size={28} /></span>
          <span className="journey-celebration-day"><CheckCircle2 size={14} /> DAY {celebrationDay} COMPLETE</span>
          <p>Great work, {role.name}. Your progress matters, and every completed day brings you closer to your next step at GPI.</p>
          <div className="journey-celebration-progress"><span><strong>{celebrationProgress.percentage}%</strong> journey progress</span><span>{celebrationProgress.completed} of {celebrationProgress.total} activities completed</span></div>
          <div className="journey-celebration-actions">
            <button type="button" className="primary-button" onClick={closeCelebration}>Continue <ArrowRight size={15} /></button>
          </div>
        </div>}
      </Modal>
    </section>
  )
}
