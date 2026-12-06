import { useState } from 'react'
import { ArrowRight, CalendarDays, CheckCircle2, MessageSquareText, Sparkles } from 'lucide-react'
import { getFridayWeekKey, getUpcomingFriday } from '../../utils/format'
import Modal from '../ui/Modal'
import Panel from '../ui/Panel'
import StatusBadge from '../ui/StatusBadge'

const fields = [
  { key: 'achievements', label: 'What progress or achievements are you proud of this week?', placeholder: 'Share a task, milestone or moment that went well…' },
  { key: 'learning', label: 'What have you learned or practised?', placeholder: 'Describe a new skill, process or insight…' },
  { key: 'challenges', label: 'What challenges or unclear areas came up?', placeholder: 'Share anything that slowed you down or needs clarification…' },
  { key: 'supportNeeded', label: 'What support would help you next week?', placeholder: 'Let your Buddy and manager know what would be useful…' },
  { key: 'selfAssessment', label: 'How confident do you feel in your role?', options: ['Very confident', 'Confident', 'Building confidence', 'Need more support'] },
  { key: 'nextWeekGoals', label: 'What are your priorities for next week?', placeholder: 'Add one or two practical goals…' },
]

const emptyAnswers = {
  achievements: '',
  learning: '',
  challenges: '',
  supportNeeded: '',
  selfAssessment: '',
  nextWeekGoals: '',
}

export default function WeeklyCheckin({ submissions, drafts = {}, onSaveDraft, onSubmit, buddyObservations = [], managerReviews = [], hodFeedback = [] }) {
  const [open, setOpen] = useState(false)
  const [today] = useState(() => new Date())
  const isFriday = today.getDay() === 5
  const weekKey = getFridayWeekKey(today)
  const currentSubmission = submissions.find((item) => item.weekKey === weekKey)
  const [answers, setAnswers] = useState({ ...emptyAnswers, ...(drafts[weekKey] || {}) })
  const [draftSaved, setDraftSaved] = useState(false)
  const previousSubmissions = submissions.filter((item) => item.weekKey !== weekKey)

  function openCheckin() {
    setAnswers({ ...emptyAnswers, ...(drafts[weekKey] || {}) })
    setDraftSaved(false)
    setOpen(true)
  }

  function updateAnswer(key, value) {
    setAnswers((current) => ({ ...current, [key]: value }))
    setDraftSaved(false)
  }

  function saveDraft() {
    onSaveDraft(weekKey, answers)
    setDraftSaved(true)
  }

  function submit(event) {
    event.preventDefault()
    onSubmit(answers, weekKey)
    setOpen(false)
  }

  return <>
    <Panel className="weekly-checkin-panel" title="Your weekly check-in" subtitle="A regular reflection helps your team understand how to support you." action={<span className="weekly-cadence"><CalendarDays size={13} /> Weekly</span>}>
      {currentSubmission ? <div className="checkin-submitted">
        <span className="checkin-success-icon"><CheckCircle2 size={18} /></span>
        <div><strong>Your check-in has been shared</strong><span>Your Buddy and Head of Department can acknowledge it and add follow-up actions.</span></div>
        <StatusBadge>Submitted</StatusBadge>
      </div> : isFriday ? <div className="checkin-prompt">
        <span className="checkin-prompt-icon"><MessageSquareText size={18} /></span>
        <div><strong>{drafts[weekKey] ? 'Continue your saved check-in' : `Check-in for week of ${getUpcomingFriday(today)}`}</strong><span>Share progress, learning, challenges and the support you need.</span></div>
        <button type="button" className="primary-button checkin-open-button" onClick={openCheckin}>{drafts[weekKey] ? 'Continue check-in' : 'Start check-in'} <ArrowRight size={14} /></button>
      </div> : <div className="checkin-prompt">
        <span className="checkin-prompt-icon"><CalendarDays size={18} /></span>
        <div><strong>Your next weekly check-in is on Friday.</strong><span>{`The next scheduled check-in is ${getUpcomingFriday(today)}.`}</span></div>
      </div>}
      {previousSubmissions.length > 0 && <details className="checkin-history">
        <summary>View previous weekly reports ({previousSubmissions.length})</summary>
        <div className="checkin-history-list">{previousSubmissions.map((submission) => <article key={submission.id}>
          <strong>{submission.weekLabel}</strong><span>{new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' }).format(new Date(submission.submittedAt))}</span>
          <p>{submission.answers.achievements || submission.answers.experience || 'Reflection submitted.'}</p>
        </article>)}</div>
      </details>}
      {(buddyObservations.length > 0 || managerReviews.length > 0) && <details className="checkin-history">
        <summary>View Buddy and manager notes ({buddyObservations.length + managerReviews.length})</summary>
        <div className="checkin-history-list">
          {buddyObservations.map((observation) => <article key={observation.id}><strong>Buddy observation · Day {observation.onboardingDay}</strong><span>{new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' }).format(new Date(observation.createdAt))}</span><p>{observation.note}</p></article>)}
          {managerReviews.map((review) => <article key={review.id}><strong>Manager review · Day {review.onboardingDay}</strong><span>{review.performance} · {new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' }).format(new Date(review.createdAt))}</span><p>{review.notes}</p></article>)}
        </div>
      </details>}
      {hodFeedback.length > 0 && <details className="checkin-history">
        <summary>View HOD feedback ({hodFeedback.length})</summary>
        <div className="checkin-history-list">{hodFeedback.map((item) => <article key={item.id}>
          <strong>Head of Department · {item.hodName}</strong>
          <span>{new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(item.submittedAt))}</span>
          <p>{item.feedback}</p>
        </article>)}</div>
      </details>}
    </Panel>
    <Modal open={open} onOpenChange={setOpen} title="Your weekly check-in" description="Your responses are shared with your assigned Buddy and Head of Department.">
      <form className="feedback-form" onSubmit={submit}>
        {fields.map((field) => <label className="feedback-question" key={field.key}>
          <span className="feedback-question-title">{field.label}<i>*</i></span>
          {field.options
            ? <select required value={answers[field.key]} onChange={(event) => updateAnswer(field.key, event.target.value)}>
              <option value="" disabled>Select your confidence level</option>
              {field.options.map((option) => <option key={option}>{option}</option>)}
            </select>
            : <textarea required rows="2" value={answers[field.key]} onChange={(event) => updateAnswer(field.key, event.target.value)} placeholder={field.placeholder} />}
        </label>)}
        <p className="feedback-privacy"><Sparkles size={14} /> Share only work-related information. Avoid including sensitive personal details.</p>
        {draftSaved && <p className="draft-saved-note" role="status"><CheckCircle2 size={14} /> Draft saved on this device.</p>}
        <div className="modal-actions checkin-form-actions">
          <button className="secondary-button" type="button" onClick={() => setOpen(false)}>Close</button>
          <button className="secondary-button" type="button" onClick={saveDraft}>Save draft</button>
          <button className="primary-button" type="submit"><MessageSquareText size={14} /> Submit check-in</button>
        </div>
      </form>
    </Modal>
  </>
}
