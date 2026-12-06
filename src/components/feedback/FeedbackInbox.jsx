import { useState } from 'react'
import { Check, CheckCheck, MessageSquareText, Send } from 'lucide-react'
import Panel from '../ui/Panel'
import StatusBadge from '../ui/StatusBadge'

const answerLabels = [
  ['achievements', 'Progress and achievements'],
  ['learning', 'Learning this week'],
  ['challenges', 'Challenges or unclear areas'],
  ['supportNeeded', 'Support requested'],
  ['selfAssessment', 'Role confidence'],
  ['nextWeekGoals', 'Next-week priorities'],
]

export default function FeedbackInbox({ role, submissions, onAcknowledge, onSavePlan }) {
  const [drafts, setDrafts] = useState({})
  const reviewer = role.id === 'buddy' ? 'buddy' : role.id === 'hod' ? 'hod' : null
  const reviewerLabel = reviewer === 'buddy' ? 'Buddy' : 'Head of Department'

  return <Panel className="feedback-inbox-panel" title="Weekly employee feedback" subtitle={reviewer ? 'Check-in responses shared for your follow-up.' : 'Read-only view of employee reflections and reviewer updates.'} action={<span className="feedback-count">{submissions.length} {submissions.length === 1 ? 'report' : 'reports'}</span>}>
    {!submissions.length ? <div className="feedback-empty"><span><MessageSquareText size={19} /></span><strong>No weekly check-ins received yet</strong><p>When an employee submits Friday feedback, their responses will appear here for acknowledgement.</p></div> :
      <div className="feedback-message-list">{submissions.map((submission) => {
        const reviews = submission.reviews || {}
        const review = reviewer ? reviews[reviewer] : null
        const draft = reviewer ? (drafts[submission.id] ?? review?.plan ?? '') : ''
        return <article className="feedback-message" key={submission.id}>
          <div className="feedback-message-heading">
            <div className="feedback-sender"><span className="feedback-sender-avatar">{submission.initials}</span><div><strong>{submission.employeeName} <span>· New Employee</span></strong><small>Weekly check-in · {submission.weekLabel} · Sent {new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(new Date(submission.submittedAt))}</small></div></div>
            <StatusBadge>{review ? review.acknowledged ? 'Acknowledged' : 'Needs review' : 'Submitted'}</StatusBadge>
          </div>
          <div className="feedback-answers">{answerLabels.filter(([key]) => submission.answers[key]).map(([key, label]) => <div className="feedback-answer" key={key}><span>{label}</span><strong>{submission.answers[key]}</strong></div>)}</div>
          {reviewer ? <div className="feedback-followup">
            <label htmlFor={`plan-${submission.id}`}>Follow-up plan</label>
            <textarea id={`plan-${submission.id}`} rows="2" value={draft} onChange={(event) => setDrafts((current) => ({ ...current, [submission.id]: event.target.value }))} placeholder="Note how you plan to address any concerns or arrange support…" />
            <div className="feedback-actions">
              <button className="secondary-button" disabled={!draft.trim() || draft === review.plan} onClick={() => onSavePlan(submission.id, reviewer, draft)}><Send size={13} /> Save follow-up plan</button>
              <button className={`primary-button ${review.acknowledged ? 'acknowledged-button' : ''}`} disabled={review.acknowledged} onClick={() => onAcknowledge(submission.id, reviewer)}>
                {review.acknowledged ? <CheckCheck size={14} /> : <Check size={14} />}{review.acknowledged ? `Acknowledged by ${reviewerLabel}` : 'Acknowledge'}
              </button>
            </div>
            {review.plan && <p className="saved-plan"><strong>Saved plan:</strong> {review.plan}</p>}
          </div> : <div className="feedback-review-summary">
            {['buddy', 'hod'].map((reviewerKey) => {
              const label = reviewerKey === 'buddy' ? 'Buddy' : 'Manager'
              const item = reviews[reviewerKey]
              return <p key={reviewerKey}><strong>{label}:</strong> {item?.acknowledged ? 'Acknowledged' : 'Awaiting review'}{item?.plan ? ` · ${item.plan}` : ''}</p>
            })}
          </div>}
        </article>
      })}</div>}
  </Panel>
}
