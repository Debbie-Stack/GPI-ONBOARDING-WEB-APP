import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  AlertTriangle, ArrowRight, ArrowUpRight, Camera, Check, CheckCircle2, CreditCard,
  ChevronDown, Clock3, FileText, Laptop, MessageCircle, MoreHorizontal,
  Plus, Search, Send, History, PackageCheck,
} from 'lucide-react'
import { activities, employees, metrics, onboardingTrend } from '../../data/mockData'
import { WORK_AREAS } from '../../data/accountStore'
import { getInitials } from '../../utils/format'
import WelcomeBanner from '../../components/dashboard/WelcomeBanner'
import Panel from '../../components/ui/Panel'
import ProgressBar from '../../components/ui/ProgressBar'
import StatusBadge from '../../components/ui/StatusBadge'
import Modal from '../../components/ui/Modal'
import LoadingState from '../../components/ui/LoadingState'
import FeedbackInbox from '../../components/feedback/FeedbackInbox'
import BuddyMessagingPage from '../../components/messaging/BuddyMessagingPage'
import { onboardingMilestones } from '../../data/onboardingMockData'
import { getCurrentOnboardingDay, getOnboardingProgress } from '../../utils/onboarding'
import HrOnboardingHandoverPage from './HrOnboardingHandoverPage'

const dateLabel = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())
const shortDate = (value) => value
  ? new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(`${value}T12:00:00`))
  : 'Not set'

export default function DashboardPage({
  role,
  page,
  feedbackSubmissions,
  onAcknowledgeFeedback,
  onSaveFollowupPlan,
  onboardingTasks = [],
  provisioning = [],
  provisioningHistory = [],
  idCards = [],
  idCardHistory = [],
  onUpdateProvisioning,
  onUpdateIdCard,
  onClearProvisioning,
  onAssignEquipment,
  hodFeedback = [],
  hodApprovals = [],
  onSaveHodFeedback,
  onSaveHodApproval,
  buddyObservations = [],
  onSaveBuddyObservation,
  managerReviews = [],
  onSaveManagerReview,
  handovers = [],
  onSaveHandover,
  onAssignEmployeeHod,
  onAcknowledgeHandover,
  onResetDemoData,
  accounts = [],
  employeeMessages = [],
  onMarkEmployeeMessageRead,
  onSaveEmployeeMessageResponse,
  onSubmitEmployeeMessage,
  onMarkEmployeeResponseRead,
  buddyMessages = [],
  buddyMessageEmployees = [],
  assignedBuddy = null,
  onSendBuddyMessage,
  onMarkBuddyMessagesRead,
}) {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All status')
  const [addOpen, setAddOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const [people, setPeople] = useState([])
  const allPeople = useMemo(() => {
    const records = new Map(people.map((person, index) => [person.employeeId || `local-${index}`, person]))
    for (const account of accounts.filter((item) => item.roleId === 'employee')) {
      const current = records.get(account.employeeId) || {}
      const startDate = account.startDate || account.registeredAt
      records.set(account.employeeId, {
        ...current,
        employeeId: account.employeeId,
        name: account.name,
        role: account.jobTitle || account.role || current.role || 'New Employee',
        department: account.department || current.department || 'Not specified',
        start: current.start || shortDate(startDate),
        initials: account.initials,
        color: account.color,
        status: current.status || 'In progress',
        progress: current.progress || 0,
      })
    }
    return [...records.values()]
  }, [accounts, people])
  const journeyProgress = getOnboardingProgress(onboardingTasks)
  const connectedPeople = useMemo(() => allPeople
    .filter((person) => !['buddy', 'hod'].includes(role.id) || (role.employeeIds || []).includes(person.employeeId))
    .map((person) => {
      const personTasks = onboardingTasks.filter((task) => task.employeeId === person.employeeId)
      if (!personTasks.length) return person
      const personProgress = getOnboardingProgress(personTasks)
      return {
        ...person,
        progress: personProgress.percentage,
        status: personProgress.percentage === 100 ? 'On track' : person.status,
      }
    }), [allPeople, onboardingTasks, role.id, role.employeeIds])
  const filteredEmployees = useMemo(() => connectedPeople.filter((person) => {
    const matchesSearch = `${person.name} ${person.role} ${person.department}`.toLowerCase().includes(search.toLowerCase())
    return matchesSearch && (statusFilter === 'All status' || person.status === statusFilter)
  }), [connectedPeople, search, statusFilter])

  const pageHeading = page === 'overview' ? 'Onboarding overview' :
    ({ employees: 'People onboarding', approvals: 'Approvals', training: 'Training progress', provisioning: 'Provisioning queue', 'id-cards': 'ID Card Processing', equipment: 'Equipment readiness', access: 'Access requests', checkins: 'Check-ins', 'weekly-feedback': 'Weekly employee feedback', activity: 'Activity log' }[page] || 'Onboarding overview')
  const welcomeSubtitle = page === 'overview' ? {
    employee: 'Continue your 90-Day Journey and make today a meaningful step in your GPI experience.',
    hr: 'Keep employee readiness and onboarding support moving forward.',
    hod: 'Support your team’s progress, reviews and next steps.',
    it: 'Coordinate equipment, accounts and system access for new starters.',
    buddy: 'Offer practical guidance and help colleagues feel at home.',
  }[role.id] : `A clear view of ${pageHeading.toLowerCase()} and the next steps.`

  function showNotice(message) {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 3500)
  }

  if (role.id === 'employee') {
    if (page === 'employee-feedback') {
      return <EmployeeFeedbackPage
        role={role}
        messages={employeeMessages.filter((item) => item.employeeId === role.employeeId)}
        onSubmitMessage={onSubmitEmployeeMessage}
        onMarkResponsesRead={onMarkEmployeeResponseRead}
      />
    }
  }

  if (page === 'buddy-messages' && ['employee', 'buddy'].includes(role.id)) {
    return <BuddyMessagingPage
      role={role}
      employees={buddyMessageEmployees}
      buddy={assignedBuddy}
      messages={buddyMessages}
      onSendMessage={onSendBuddyMessage}
      onMarkRead={onMarkBuddyMessagesRead}
    />
  }

  if (role.id === 'hr') {
    return <HrOnboardingHandoverPage
      role={role}
      accounts={accounts}
      onboardingTasks={onboardingTasks}
      handovers={handovers}
      onAssignEmployeeHod={onAssignEmployeeHod}
      onSaveHandover={onSaveHandover}
    />
  }

  if (role.id === 'hod') {
    return <HodWorkflowPage
      role={role}
      page={page}
      accounts={accounts}
      onboardingTasks={onboardingTasks}
      handovers={handovers}
      onAcknowledgeHandover={onAcknowledgeHandover}
      hodFeedback={hodFeedback}
      hodApprovals={hodApprovals}
      onSaveHodFeedback={onSaveHodFeedback}
      onSaveHodApproval={onSaveHodApproval}
      checkins={feedbackSubmissions}
      onAcknowledgeFeedback={onAcknowledgeFeedback}
      onSaveFollowupPlan={onSaveFollowupPlan}
      employeeMessages={employeeMessages}
      onMarkEmployeeMessageRead={onMarkEmployeeMessageRead}
      onSaveEmployeeMessageResponse={onSaveEmployeeMessageResponse}
    />
  }

  if (role.id === 'it') {
    if (page === 'id-cards') {
      return <ITIdCardProcessingPage
        role={role}
        accounts={accounts}
        handovers={handovers}
        idCards={idCards}
        idCardHistory={idCardHistory}
        onUpdateIdCard={onUpdateIdCard}
      />
    }
    return <ITProvisioningQueue
      role={role}
      accounts={accounts}
      provisioning={provisioning}
      provisioningHistory={provisioningHistory}
      onUpdateProvisioning={onUpdateProvisioning}
      onClearProvisioning={onClearProvisioning}
      onAssignEquipment={onAssignEquipment}
    />
  }

  return <div className="dashboard-page">
    <WelcomeBanner
      role={role}
      date={dateLabel}
      subtitle={welcomeSubtitle}
      actions={<><button className="secondary-button" onClick={() => showNotice('You’re viewing the latest workspace activity.')}><Clock3 size={15} /> Last 30 days <ChevronDown size={14} /></button><button className="primary-button" onClick={() => setAddOpen(true)}><Plus size={16} /> Add new starter</button></>}
    />
    <MetricsGrid
      role={role}
      journeyProgress={journeyProgress}
      feedbackSubmissions={feedbackSubmissions}
      provisioning={provisioning}
      managerReviews={managerReviews}
      buddyObservations={buddyObservations}
    />
    {page !== 'overview' && <PageSpecific
      role={role}
      page={page}
      assignedEmployees={connectedPeople}
      onReviewFeedback={() => navigate('/app/weekly-feedback')}
      showNotice={showNotice}
      filteredEmployees={filteredEmployees}
      search={search}
      setSearch={setSearch}
      statusFilter={statusFilter}
      setStatusFilter={setStatusFilter}
      feedbackSubmissions={feedbackSubmissions}
      onAcknowledgeFeedback={onAcknowledgeFeedback}
      onSaveFollowupPlan={onSaveFollowupPlan}
      provisioning={provisioning}
      onUpdateProvisioning={onUpdateProvisioning}
      buddyObservations={buddyObservations}
      onSaveBuddyObservation={onSaveBuddyObservation}
      managerReviews={managerReviews}
      onSaveManagerReview={onSaveManagerReview}
      onResetDemoData={onResetDemoData}
      onboardingTasks={onboardingTasks}
      handovers={handovers}
    />}
    {page === 'overview' && <div className="dashboard-grid">
      <TrendChart />
      {role.id === 'hod' ? <TeamReadiness /> : role.id === 'it' ? <ITReadiness provisioning={provisioning} /> : role.id === 'buddy' ? <BuddyReadiness employees={connectedPeople} onboardingTasks={onboardingTasks} feedbackSubmissions={feedbackSubmissions} onReviewFeedback={() => navigate('/app/weekly-feedback')} /> : null}
      {role.id === 'hod' && <PeopleTable role={role} handovers={handovers} search={search} setSearch={setSearch} statusFilter={statusFilter} setStatusFilter={setStatusFilter} rows={filteredEmployees} />}
      {(role.id === 'buddy' || role.id === 'hod') && <FeedbackInbox role={role} submissions={feedbackSubmissions} onAcknowledge={onAcknowledgeFeedback} onSavePlan={onSaveFollowupPlan} />}
      {role.id !== 'buddy' && <ActivityPanel />}
    </div>}
    {notice && <div className="toast-message"><CheckCircle2 size={17} />{notice}</div>}
    <Modal open={addOpen} onOpenChange={setAddOpen} title="Add a new starter" description="Create an onboarding record in this workspace.">
      <form className="starter-form" onSubmit={(event) => {
        event.preventDefault()
        const formData = new FormData(event.currentTarget)
        const name = String(formData.get('name')).trim()
        const date = String(formData.get('startDate'))
        setPeople((current) => [{
          name,
          role: 'New starter',
          department: String(formData.get('department')),
          start: new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(`${date}T12:00:00`)),
          progress: 0,
          status: 'In progress',
          initials: getInitials(name),
          color: '#6586a8',
        }, ...current])
        setAddOpen(false)
        showNotice(`${name} added to the workspace.`)
      }}>
        <label>Full name<input name="name" required placeholder="e.g. Alex Mensah" /></label>
        <div className="form-row"><label>Department<select name="department" defaultValue="" required><option value="" disabled>Select department</option>{WORK_AREAS.map((name) => <option key={name}>{name}</option>)}</select></label><label>Start date<input name="startDate" type="date" required /></label></div>
        <div className="modal-actions"><button className="secondary-button" type="button" onClick={() => setAddOpen(false)}>Cancel</button><button className="primary-button" type="submit"><Plus size={15} /> Add starter</button></div>
      </form>
    </Modal>
  </div>
}

function HodWorkflowPage({ role, page, accounts, onboardingTasks, handovers = [], onAcknowledgeHandover, hodFeedback = [], hodApprovals = [], onSaveHodFeedback, onSaveHodApproval, checkins = [], employeeMessages = [], onMarkEmployeeMessageRead, onSaveEmployeeMessageResponse, onAcknowledgeFeedback, onSaveFollowupPlan }) {
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('')
  const [feedback, setFeedback] = useState('')
  const [approvalOpen, setApprovalOpen] = useState(false)
  const [selectedMilestoneDay, setSelectedMilestoneDay] = useState(1)
  const [notice, setNotice] = useState('')
  const milestoneOptions = onboardingMilestones
  const assignedEmployees = accounts
    .filter((account) => account.roleId === 'employee')
    .filter((account) => (role.employeeIds || []).includes(account.employeeId))
    .map((account) => {
      const tasks = onboardingTasks.filter((task) => task.employeeId === account.employeeId)
      const progress = getOnboardingProgress(tasks)
      const employeeRecord = employees.find((employee) => employee.employeeId === account.employeeId)
      return {
        ...account,
        role: account.jobTitle || account.role || employeeRecord?.role || 'Not specified',
        jobTitle: account.jobTitle || account.role || employeeRecord?.role || 'Not specified',
        department: account.department || employeeRecord?.department || 'Not specified',
        tasks,
        progress,
      }
    })
  const pendingHandoverNotifications = handovers
    .filter((handover) => handover.hodId === role.userId && handover.acknowledged !== true)
    .map((handover) => ({
      handover,
      employee: assignedEmployees.find((item) => item.employeeId === handover.employeeId),
    }))
    .filter((item) => item.employee)
  const selectedEmployee = assignedEmployees.find((employee) => employee.employeeId === selectedEmployeeId) || assignedEmployees[0]
  const employeeFeedback = selectedEmployee
    ? hodFeedback.filter((item) => item.employeeId === selectedEmployee.employeeId)
    : []
  const employeeApprovals = selectedEmployee
    ? hodApprovals.filter((item) => item.employeeId === selectedEmployee.employeeId)
    : []
  const selectedMilestoneTasks = selectedEmployee
    ? selectedEmployee.tasks.filter((task) => task.onboardingDay <= selectedMilestoneDay)
    : []
  const selectedMilestoneComplete = selectedMilestoneTasks.length > 0 &&
    selectedMilestoneTasks.every((task) => task.isCompleted || task.status === 'Completed')

  const pendingFeedback = employeeMessages.filter((item) =>
    assignedEmployees.some((employee) => employee.employeeId === item.employeeId) &&
    !item.read,
  ).length
  const pendingApprovals = assignedEmployees.reduce((count, employee) => {
    const readyMilestones = milestoneOptions.filter((milestone) => {
      const milestoneTasks = employee.tasks.filter((task) => task.onboardingDay <= milestone.day)
      const milestoneComplete = milestoneTasks.length > 0 && milestoneTasks.every((task) => task.isCompleted || task.status === 'Completed')
      return milestoneComplete &&
        !hodApprovals.some((approval) => approval.employeeId === employee.employeeId && approval.milestoneDay === milestone.day)
    }
    )
    return count + readyMilestones.length
  }, 0)

  function submitFeedback(event) {
    event.preventDefault()
    if (!selectedEmployee || !feedback.trim()) return
    onSaveHodFeedback({
      employeeId: selectedEmployee.employeeId,
      employeeName: selectedEmployee.name,
      hodId: role.userId,
      hodName: role.name,
      feedback: feedback.trim(),
    })
    setFeedback('')
    setNotice(`Feedback submitted for ${selectedEmployee.name}.`)
    window.setTimeout(() => setNotice(''), 3500)
  }

  function confirmApproval() {
    if (!selectedEmployee) return
    onSaveHodApproval({
      employeeId: selectedEmployee.employeeId,
      employeeName: selectedEmployee.name,
      hodId: role.userId,
      hodName: role.name,
      milestoneDay: selectedMilestoneDay,
      milestoneTitle: milestoneOptions.find((milestone) => milestone.day === selectedMilestoneDay)?.title || `Day ${selectedMilestoneDay}`,
      progressPercentage: selectedEmployee.progress.percentage,
    })
    setApprovalOpen(false)
    setNotice(`${selectedEmployee.name} progress milestone approved.`)
    window.setTimeout(() => setNotice(''), 3500)
  }

  return (
    <div className="dashboard-page hod-workflow-page">
      <WelcomeBanner role={role} date={dateLabel} subtitle="Review employee progress and manage employee-specific feedback and approvals." />
      <div className="hod-counter-grid">
        <article><span>Pending Approvals</span><strong>{pendingApprovals}</strong><small>{pendingApprovals ? 'Milestones awaiting approval' : 'No pending approvals'}</small></article>
        <article><span>Pending Feedback</span><strong>{pendingFeedback}</strong><small>{pendingFeedback ? 'Employees requiring feedback' : 'No pending feedback'}</small></article>
      </div>
      {pendingHandoverNotifications.length > 0 && <Panel
        className="hod-handover-panel"
        title="New Employee Assigned to You!"
        subtitle="Review and acknowledge each employee handed over to your department."
      >
        {pendingHandoverNotifications.map(({ employee, handover }) => {
          const handedOverDate = handover?.handedOverAt ? new Date(handover.handedOverAt) : null
          const dateLabel = handedOverDate && !Number.isNaN(handedOverDate.getTime())
            ? new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(handedOverDate)
            : ''
          return <div className="notification-item" key={employee.employeeId}>
            <span className="notif-icon blue"><CheckCircle2 size={16} /></span>
            <div>
              <strong>{employee.name}</strong>
              <p>{employee.name} has been handed over to you by HR and is ready to begin GPI departmental induction.</p>
              <small>{employee.department} · {employee.jobTitle || employee.role}{dateLabel ? ` · ${dateLabel}` : ''}</small>
              <small>Assigned by {handover.hrName || 'CG HR Administrator'}</small>
            </div>
            <StatusBadge>Assigned to you</StatusBadge>
            <button type="button" className="small-outline" onClick={() => {
              const error = onAcknowledgeHandover?.(employee.employeeId)
              if (error) {
                setNotice(error)
              } else {
                setNotice(`Handover for ${employee.name} acknowledged.`)
              }
              window.setTimeout(() => setNotice(''), 3500)
            }}>Acknowledge</button>
          </div>
        })}
      </Panel>}
      {page === 'employee-feedback' && <HodEmployeeFeedbackPage
        role={role}
        employees={assignedEmployees}
        messages={employeeMessages.filter((item) => assignedEmployees.some((employee) => employee.employeeId === item.employeeId))}
        onMarkRead={onMarkEmployeeMessageRead}
        onSaveResponse={onSaveEmployeeMessageResponse}
      />}
      {page === 'checkins' && <FeedbackInbox
        role={role}
        submissions={checkins.filter((item) => assignedEmployees.some((employee) => employee.employeeId === item.employeeId))}
        onAcknowledge={onAcknowledgeFeedback}
        onSavePlan={onSaveFollowupPlan}
      />}
      {!['employee-feedback', 'checkins'].includes(page) && (assignedEmployees.length === 0 ? (
        <Panel title="No employees assigned" subtitle="There are no employee accounts linked to this HOD.">
          <div className="hod-empty-state">Assigned employee records will appear here.</div>
        </Panel>
      ) : page === 'approvals' ? (
        <div className="hod-approval-layout">
          <Panel className="hod-employee-picker" title="Employee Approval Page" subtitle="Select an employee to review progress and submit feedback.">
            <div className="hod-employee-list">{assignedEmployees.map((employee) => <button type="button" key={employee.employeeId} className={selectedEmployee?.employeeId === employee.employeeId ? 'selected' : ''} onClick={() => setSelectedEmployeeId(employee.employeeId)}>
              <span className="avatar table-avatar" style={{ '--avatar-color': employee.color }}>{employee.initials}</span>
              <span><strong>{employee.name}</strong><small>{employee.department} · {employee.jobTitle || 'Not specified'}</small></span>
              <b>{employee.progress.percentage}%</b>
            </button>)}</div>
          </Panel>
          {selectedEmployee && <Panel className="hod-employee-review" title={selectedEmployee.name} subtitle={`${selectedEmployee.department} · ${selectedEmployee.jobTitle || 'Not specified'}`}>
            <div className="hod-review-summary">
              <div><span>Onboarding progress</span><strong>{selectedEmployee.progress.percentage}%</strong><ProgressBar value={selectedEmployee.progress.percentage} /></div>
              <div><span>Completed tasks</span><strong>{selectedEmployee.progress.completed}</strong></div>
              <div><span>Pending tasks</span><strong>{selectedEmployee.progress.outstanding}</strong></div>
            </div>
            <label className="hod-milestone-select">
              <span>Milestone</span>
              <select value={selectedMilestoneDay} onChange={(event) => setSelectedMilestoneDay(Number(event.target.value))}>
                {milestoneOptions.map((milestone) => <option value={milestone.day} key={milestone.day}>Day {milestone.day} · {milestone.title}</option>)}
              </select>
            </label>
            <form className="hod-feedback-form" onSubmit={submitFeedback}>
              <label>Employee-specific feedback<textarea required rows="4" value={feedback} onChange={(event) => setFeedback(event.target.value)} placeholder="Add observations, recommendations, areas for improvement and guidance…" /></label>
              <button type="submit" className="primary-button">Submit Feedback</button>
            </form>
            {employeeFeedback.length > 0 && <div className="hod-feedback-history">
              <strong>Previous HOD Feedback</strong>
              {employeeFeedback.map((item) => <article key={item.id}>
                <div><strong>{item.hodName}</strong><time>{new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(item.submittedAt))}</time></div>
                <p>{item.feedback}</p>
              </article>)}
            </div>}
            {employeeApprovals.some((item) => item.milestoneDay === selectedMilestoneDay) ? (
              <button type="button" className="primary-button hod-approve-button" disabled>Milestone Approved</button>
            ) : !selectedMilestoneComplete ? (
              <div className="hod-approval-action-state">
                <div className="hod-approval-warning" role="status">
                  <span><strong>Awaiting Completion</strong><small>This milestone cannot be approved until all required activities are completed.</small></span>
                  <b>{selectedMilestoneTasks.filter((task) => !task.isCompleted && task.status !== 'Completed').length} outstanding</b>
                </div>
                <button type="button" className="primary-button hod-approve-button" disabled>Awaiting Completion</button>
              </div>
            ) : (
              <button type="button" className="primary-button hod-approve-button" onClick={() => setApprovalOpen(true)}>Approve Milestone</button>
            )}
          </Panel>}
        </div>
      ) : (
        <Panel title="Employee Progress Chart" subtitle="Actual onboarding progress for employees assigned to this HOD.">
          <div className="hod-progress-chart">{assignedEmployees.map((employee) => <div className="hod-progress-row" key={employee.employeeId}>
            <div><strong>{employee.name}</strong><span>{employee.progress.completed} completed · {employee.progress.outstanding} pending</span></div>
            <div className="hod-progress-bar"><span style={{ width: `${employee.progress.percentage}%` }} /></div><b>{employee.progress.percentage}%</b>
          </div>)}</div>
        </Panel>
      ))}
      <Modal open={approvalOpen} onOpenChange={setApprovalOpen} title="Confirm progress approval" description="Confirm the milestone approval for this employee.">
        {selectedEmployee && <div className="hod-approval-confirm"><dl><div><dt>Employee</dt><dd>{selectedEmployee.name}</dd></div><div><dt>Milestone</dt><dd>{milestoneOptions.find((milestone) => milestone.day === selectedMilestoneDay)?.title}</dd></div><div><dt>Progress</dt><dd>{selectedEmployee.progress.percentage}%</dd></div></dl><div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setApprovalOpen(false)}>Cancel</button><button type="button" className="primary-button" onClick={confirmApproval}>Confirm approval</button></div></div>}
      </Modal>
      {notice && <div className="toast-message"><CheckCircle2 size={17} />{notice}</div>}
    </div>
  )
}

function EmployeeFeedbackPage({ role, messages, onSubmitMessage, onMarkResponsesRead }) {
  const [draft, setDraft] = useState('')
  const [submissionPhase, setSubmissionPhase] = useState('conversation')
  const sortedMessages = [...messages].sort((a, b) => new Date(a.submittedAt) - new Date(b.submittedAt))
  const formatDate = (value) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value))
  const formatTime = (value) => new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(new Date(value))

  useEffect(() => {
    onMarkResponsesRead?.(role.employeeId)
  }, [role.employeeId, onMarkResponsesRead])

  function submitMessage(event) {
    event.preventDefault()
    const message = draft.trim()
    if (!message || submissionPhase !== 'conversation') return
    onSubmitMessage({ subject: 'Onboarding feedback', message })
    setDraft('')
    setSubmissionPhase('sending')
    window.setTimeout(() => setSubmissionPhase('success'), 850)
    window.setTimeout(() => setSubmissionPhase('conversation'), 2200)
  }

  return (
    <div className="dashboard-page employee-feedback-page">
      <WelcomeBanner role={role} date={dateLabel} subtitle="Send feedback to your assigned HOD and view the response." />
      <Panel
        className="employee-message-conversation"
        title="New Employee Feedback"
        subtitle="Your conversations with your HOD"
        action={<span className="conversation-count">{messages.length} {messages.length === 1 ? 'conversation' : 'conversations'}</span>}
      >
        {submissionPhase !== 'conversation' ? (
          <div className={`message-send-stage ${submissionPhase}`} role="status" aria-live="polite">
            {submissionPhase === 'sending' ? (
              <>
                <span className="message-flight-line" />
                <span className="message-flight-plane"><Send size={25} /></span>
              </>
            ) : (
              <div className="message-success-copy">
                <span><CheckCircle2 size={25} /></span>
                <strong>Message sent !!!!</strong>
                <p>Your message is on its way to your HOD.</p>
                <small>Successfully sent</small>
              </div>
            )}
          </div>
        ) : (
          <>
            {sortedMessages.length === 0 ? (
              <div className="conversation-empty">
                <span><MessageCircle size={28} /></span>
                <strong>No messages yet</strong>
                <p>Start a private conversation with your assigned HOD.</p>
              </div>
            ) : (
              <div className="conversation-thread">
                {sortedMessages.map((message) => (
                  <article className="conversation-item" key={message.id}>
                    <div className="conversation-message employee-message">
                      <div className="conversation-meta">
                        <span className="conversation-avatar">{getInitials(role.name)}</span>
                        <div>
                          <strong>Your message</strong>
                          <span>Sent by you · {formatDate(message.submittedAt)}</span>
                          <time dateTime={message.submittedAt}>{formatTime(message.submittedAt)}</time>
                        </div>
                        <span className={`message-status ${message.response ? 'responded' : message.read ? 'read' : 'awaiting'}`}>
                          {message.response ? 'Responded' : message.read ? 'Read' : 'Awaiting response'}
                        </span>
                      </div>
                      <p>{message.message}</p>
                    </div>
                    {message.response && (
                      <div className="conversation-message hod-message">
                        <div className="conversation-meta">
                          <span className="conversation-avatar hod">{getInitials(message.hodName || 'HOD')}</span>
                          <div>
                            <strong>{message.hodName || 'Your HOD'}</strong>
                            <span>Head of Department</span>
                            {message.respondedAt && <time dateTime={message.respondedAt}>{formatDate(message.respondedAt)} · {formatTime(message.respondedAt)}</time>}
                          </div>
                          <span className="message-status responded">Responded</span>
                        </div>
                        <p>{message.response}</p>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}

            <form className="message-composer" onSubmit={submitMessage}>
              <div className="message-composer-heading">
                <div><strong>Send your HOD a message</strong><span>Private onboarding feedback</span></div>
              </div>
              <label className="sr-only" htmlFor="employee-hod-message">Message</label>
              <textarea
                id="employee-hod-message"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                rows="4"
                maxLength="1000"
                required
                placeholder="Share a question, concern or progress update..."
              />
              <div className="message-composer-footer">
                <span>{draft.length}/1000</span>
                <button type="submit" className="primary-button" disabled={!draft.trim()}>Send message <Send size={15} /></button>
              </div>
            </form>
          </>
        )}
      </Panel>
    </div>
  )
}

function HodEmployeeFeedbackPage({ role, messages, onMarkRead, onSaveResponse }) {
  const [selectedMessageId, setSelectedMessageId] = useState('')
  const [response, setResponse] = useState('')
  const [savedNotice, setSavedNotice] = useState('')
  const selectedMessage = messages.find((item) => item.id === selectedMessageId) || messages[0]
  const sortedMessages = [...messages].sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt))

  function openMessage(message) {
    setSelectedMessageId(message.id)
    setResponse(message.response || '')
    if (!message.read) onMarkRead?.(message.id)
  }

  function submitResponse(event) {
    event.preventDefault()
    if (!selectedMessage || !response.trim()) return
    onSaveResponse?.(selectedMessage.id, response.trim(), { hodId: role.userId, hodName: role.name })
    setResponse('')
    setSavedNotice('Response sent successfully.')
    window.setTimeout(() => setSavedNotice(''), 3200)
  }

  if (!messages.length) return <Panel title="New Employee Feedback" subtitle="Messages submitted by assigned employees.">
    <div className="hod-empty-state employee-feedback-empty">
      <MessageCircle size={38} />
      <strong>No messages yet</strong>
      <p>Select an employee message to view the conversation.</p>
    </div>
  </Panel>

  return <section className="hod-feedback-inbox">
    <aside className="hod-feedback-message-list">
      <div className="hod-feedback-list-heading"><strong>Messages</strong><span>{messages.filter((item) => !item.read).length} unread</span></div>
      <div className="hod-feedback-list">
        {sortedMessages.map((message) => (
          <button
            type="button"
            className={`hod-feedback-list-item ${selectedMessage?.id === message.id ? 'selected' : ''}`}
            key={message.id}
            onClick={() => openMessage(message)}
          >
            <span className="hod-feedback-avatar">{message.initials || getInitials(message.employeeName)}</span>
            <span className="hod-feedback-list-copy">
              <strong>{message.employeeName}</strong>
              <span>{message.message}</span>
              <small>{new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(message.submittedAt))}</small>
            </span>
            <b className={message.read ? 'read' : 'unread'}>{message.read ? 'Read' : 'Unread'}</b>
          </button>
        ))}
      </div>
    </aside>
    {selectedMessage ? (
      <div className="hod-feedback-conversation">
        <header className="hod-feedback-conversation-heading">
          <div><strong>{selectedMessage.employeeName}</strong><span>New Employee · Employee feedback</span></div>
          <span className={selectedMessage.read ? 'read' : 'unread'}>{selectedMessage.read ? 'Read' : 'Unread'}</span>
        </header>
        <div className="hod-feedback-thread">
          <div className="hod-conversation-message employee">
            <div><strong>{selectedMessage.employeeName}</strong><time>{new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(selectedMessage.submittedAt))}</time></div>
            <p>{selectedMessage.message}</p>
          </div>
          {selectedMessage.response && (
            <div className="hod-conversation-message hod">
              <div><strong>{selectedMessage.hodName || role.name}</strong><time>{selectedMessage.respondedAt ? new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(selectedMessage.respondedAt)) : 'Response saved'}</time></div>
              <p>{selectedMessage.response}</p>
            </div>
          )}
        </div>
        <form className="hod-feedback-response-composer" onSubmit={submitResponse}>
          <label htmlFor={`hod-response-${selectedMessage.id}`}>Write a response</label>
          <div>
            <textarea id={`hod-response-${selectedMessage.id}`} required rows="3" value={response} onChange={(event) => setResponse(event.target.value)} placeholder="Write a clear, supportive response..." />
            <button type="submit" className="primary-button" disabled={!response.trim()}><Send size={14} /> Send Response</button>
          </div>
        </form>
        {savedNotice && <p className="hod-response-success" role="status"><CheckCircle2 size={14} /> {savedNotice}</p>}
      </div>
    ) : (
      <div className="hod-feedback-conversation-empty"><MessageCircle size={34} /><strong>Select an employee message to view the conversation.</strong></div>
    )}
  </section>
}

function ITProvisioningQueue({ role, accounts, provisioning, provisioningHistory = [], onUpdateProvisioning, onClearProvisioning, onAssignEquipment }) {
  const [clearOpen, setClearOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const [assignmentEmployeeId, setAssignmentEmployeeId] = useState('')
  const employeeAccounts = accounts.filter((account) => account.roleId === 'employee')
  const rows = provisioning.map((item) => {
    const account = employeeAccounts.find((employee) => employee.employeeId === item.employeeId)
    return {
      ...item,
      name: account?.name || item.name,
      role: account?.jobTitle || account?.role || item.role || 'Not specified',
      department: account?.department || item.department || 'Not specified',
    }
  })
  const allComplete = rows.length > 0 && rows.every((item) =>
    item.laptopStatus === 'Ready' &&
    item.emailStatus === 'Ready' &&
    item.accessStatus === 'Ready',
  )

  function clearQueue() {
    if (!allComplete) return
    onClearProvisioning()
    setClearOpen(false)
    setNotice('Cleared all new employees')
    window.setTimeout(() => setNotice(''), 3500)
  }

  const assignmentEmployee = rows.find((item) => item.employeeId === assignmentEmployeeId)

  function confirmAssignment() {
    if (!assignmentEmployee) return
    onAssignEquipment(assignmentEmployee.employeeId, role)
    setAssignmentEmployeeId('')
    setNotice('Equipment Assigned')
    window.setTimeout(() => setNotice(''), 3500)
  }

  return (
    <div className="dashboard-page it-provisioning-page">
      <WelcomeBanner
        role={role}
        date={dateLabel}
        subtitle="Coordinate equipment, accounts and system access for new starters."
        actions={<button type="button" className="secondary-button" onClick={() => setHistoryOpen(true)} aria-label="Open provisioning history"><History size={16} /> History</button>}
      />
      <Panel
        className="it-provisioning-panel"
        title="Equipment Provisioning Queue"
        subtitle="Manage laptop, email and system-access handovers for newly registered employees."
      >
        <div className="it-queue-toolbar">
          <span>{rows.length} active {rows.length === 1 ? 'record' : 'records'}</span>
          <button type="button" className="primary-button" disabled={!allComplete} title={!allComplete ? 'Complete every equipment handover before clearing the queue.' : 'Archive completed equipment handovers'} onClick={() => setClearOpen(true)}>Clear All</button>
        </div>
        {rows.length === 0 ? (
          <div className="it-empty-state" role="status">
            <span className="it-empty-icon"><PackageCheck size={38} /></span>
            <strong>All new employees have been assigned with equipments</strong>
          </div>
        ) : (
          <div className="table-scroll">
            <table aria-label="Equipment provisioning queue">
              <thead><tr><th>EMPLOYEE</th><th>DEPARTMENT / WORK AREA</th><th>JOB TITLE / ROLE</th><th>REQUIRED EQUIPMENT</th><th>PROVISIONING STATUS</th><th>EQUIPMENT HANDOVER</th></tr></thead>
              <tbody>{rows.map((item) => {
                const complete = item.laptopStatus === 'Ready' && item.emailStatus === 'Ready' && item.accessStatus === 'Ready'
                return <tr key={item.id}>
                  <td><strong>{item.name}</strong></td>
                  <td>{item.department}</td>
                  <td>{item.role}</td>
                  <td>{item.requiredEquipment || 'Laptop, email account and system access'}</td>
                  <td><StatusBadge>{complete ? 'Completed' : 'Provisioning in progress'}</StatusBadge></td>
                  <td><div className="it-handover-controls">
                    {[['laptopStatus', 'Laptop'], ['emailStatus', 'Email'], ['accessStatus', 'System access']].map(([field, label]) =>
                      <label key={field}><span>{label}</span><select value={item[field]} onChange={(event) => onUpdateProvisioning(item.id, field, event.target.value)}><option>Pending</option><option>In progress</option><option>Ready</option></select></label>
                    )}
                    <button type="button" className="primary-button it-assign-button" onClick={() => setAssignmentEmployeeId(item.employeeId)}>Mark Equipment as Assigned</button>
                  </div></td>
                </tr>
              })}</tbody>
            </table>
          </div>
        )}
      </Panel>

      <Modal open={Boolean(assignmentEmployee)} onOpenChange={(open) => { if (!open) setAssignmentEmployeeId('') }} title="Confirm equipment assignment" description="Review and confirm the equipment handover for this employee.">
        {assignmentEmployee && <div className="it-assignment-confirm">
          <dl><div><dt>Employee</dt><dd>{assignmentEmployee.name}</dd></div><div><dt>Department</dt><dd>{assignmentEmployee.department}</dd></div><div><dt>Job title</dt><dd>{assignmentEmployee.role}</dd></div><div><dt>Equipment</dt><dd>{assignmentEmployee.requiredEquipment || 'Laptop, email account and system access'}</dd></div></dl>
          <div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setAssignmentEmployeeId('')}>Cancel</button><button type="button" className="primary-button" onClick={confirmAssignment}>Confirm assignment</button></div>
        </div>}
      </Modal>

      <Modal open={clearOpen} onOpenChange={setClearOpen} title="Clear the provisioning queue?" description="Confirm that all equipment handovers for the employees in the active queue have been completed.">
        <div className="modal-actions logout-confirm-actions">
          <button type="button" className="secondary-button" onClick={() => setClearOpen(false)}>Cancel</button>
          <button type="button" className="primary-button" onClick={clearQueue}>Confirm clear</button>
        </div>
      </Modal>

      <Modal open={historyOpen} onOpenChange={setHistoryOpen} title="Provisioning history" description="Completed equipment handovers retained on this device.">
        {provisioningHistory.length === 0
          ? <div className="it-history-empty"><History size={28} /><strong>No provisioning history yet</strong><span>Completed handovers will appear here after the active queue is cleared.</span></div>
          : <div className="it-history-list">{provisioningHistory.map((item) => {
            const account = employeeAccounts.find((employee) => employee.employeeId === item.employeeId)
            return <article className="it-history-record" key={item.id}>
              <div><span className="avatar table-avatar">{getInitials(account?.name || item.name)}</span><div><strong>{account?.name || item.name}</strong><span>{account?.department || item.department}</span></div></div>
              <dl><div><dt>Job title</dt><dd>{account?.jobTitle || account?.role || item.role || 'Not specified'}</dd></div><div><dt>Equipment</dt><dd>{item.requiredEquipment || 'Laptop, email account and system access'}</dd></div><div><dt>Handover date</dt><dd>{item.handedOverAt ? new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(item.handedOverAt)) : 'Not recorded'}</dd></div><div><dt>Assigned by</dt><dd>{item.assignedByName || 'Admin / IT'}</dd></div></dl>
              <StatusBadge>{item.provisioningStatus || 'Equipment Assigned'}</StatusBadge>
            </article>
          })}</div>}
      </Modal>
      {notice && <div className="toast-message"><CheckCircle2 size={17} />{notice}</div>}
    </div>
  )
}

function ITIdCardProcessingPage({ role, accounts, handovers, idCards, idCardHistory, onUpdateIdCard }) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [notice, setNotice] = useState('')
  const employeeAccounts = accounts.filter((account) => account.roleId === 'employee')
  const records = [...idCards, ...idCardHistory].map((record) => {
    const account = employeeAccounts.find((item) => item.employeeId === record.employeeId)
    const handoverExists = handovers.some((handover) =>
      handover.id === record.handoverId &&
      handover.employeeId === record.employeeId &&
      handover.status === 'HR Approved & Handed Over',
    )
    return {
      ...record,
      employeeName: account?.name || record.employeeName,
      employeeDepartment: account?.department || record.employeeDepartment,
      designation: account?.jobTitle || record.designation,
      employeeEmail: account?.email || record.employeeEmail,
      reviewRequired: record.reviewRequired ||
        (!handoverExists && record.reviewedHandoverId !== record.handoverId),
    }
  })
  const completedCount = records.filter((record) => record.status === 'Assigned ID').length
  const reviewCount = records.filter((record) => record.reviewRequired).length
  const visibleRecords = records.filter((record) => {
    const matchesSearch = `${record.employeeName} ${record.employeeId} ${record.employeeDepartment} ${record.designation}`
      .toLowerCase().includes(search.trim().toLowerCase())
    const matchesFilter = filter === 'all' ||
      filter === 'pending' && record.status !== 'Assigned ID' ||
      filter === 'completed' && record.status === 'Assigned ID' ||
      record.status === filter
    return matchesSearch && matchesFilter
  })
  const activeRecords = visibleRecords.filter((record) => record.status !== 'Assigned ID')
  const completedRecords = visibleRecords.filter((record) => record.status === 'Assigned ID')

  function updateRecord(employeeId, patch, message) {
    const error = onUpdateIdCard(employeeId, patch)
    setNotice(error || message)
  }

  return (
    <div className="dashboard-page id-card-page">
      <WelcomeBanner
        role={role}
        date={dateLabel}
        subtitle="Track employee identity card readiness separately from equipment provisioning."
      />
      <div className="id-card-summary" aria-label="ID card processing overview">
        <div><span className="id-summary-icon"><CreditCard size={18} /></span><span>Active processing</span><strong>{idCards.length}</strong></div>
        <div><span className="id-summary-icon ready"><CheckCircle2 size={18} /></span><span>Assigned IDs</span><strong>{completedCount}</strong></div>
        <div><span className="id-summary-icon review"><AlertTriangle size={18} /></span><span>Handover reviews</span><strong>{reviewCount}</strong></div>
      </div>
      <Panel
        className="id-card-processing-panel"
        title="ID Card Processing"
        subtitle="Records are created automatically after a confirmed HR handover. Verify the employee details and photo availability before production."
      >
        <div className="id-card-toolbar">
          <label className="id-card-search">
            <Search size={16} aria-hidden="true" />
            <span className="sr-only">Search ID cards</span>
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search employee name or ID" />
          </label>
          <label className="id-card-filter">
            <span>Filter</span>
            <select value={filter} onChange={(event) => setFilter(event.target.value)}>
              <option value="all">All ID cards</option>
              <option value="ID in Progress">ID in Progress</option>
              <option value="Almost Ready">Almost Ready</option>
              <option value="ID Ready">ID Ready</option>
              <option value="Assigned ID">Assigned ID</option>
              <option value="pending">Pending IDs</option>
              <option value="completed">Completed assignments</option>
            </select>
          </label>
        </div>
        <section className="id-card-record-section" aria-labelledby="id-card-active-heading">
          <div className="id-card-section-heading">
            <div><h3 id="id-card-active-heading">Active ID processing</h3><span>{activeRecords.length} {activeRecords.length === 1 ? 'employee' : 'employees'}</span></div>
            <span className="id-card-independent-note"><CreditCard size={15} /> Independent of equipment status</span>
          </div>
          {activeRecords.length === 0
            ? <div className="id-card-empty-state"><CreditCard size={28} /><strong>No active ID cards match this view</strong><span>New ID records appear here after HR completes an employee handover.</span></div>
            : <div className="id-card-record-list">{activeRecords.map((record) => {
              const identityFields = [
                ['Full name', record.employeeName],
                ['Employee ID', record.employeeId],
                ['Department', record.employeeDepartment],
                ['Designation', record.designation],
              ]
              const missingFields = identityFields.filter(([, value]) => !value?.trim()).map(([label]) => label)
              const currentStatusIndex = ['ID in Progress', 'Almost Ready', 'ID Ready', 'Assigned ID'].indexOf(record.status)
              const verificationLocked = currentStatusIndex >= 2
              return <article className="id-card-record" key={record.id}>
                <header className="id-card-record-header">
                  <div className="id-card-employee">
                    <span className="avatar table-avatar">{getInitials(record.employeeName)}</span>
                    <div><strong>{record.employeeName || 'Name not recorded'}</strong><span>{record.designation || 'Designation missing'} · {record.employeeDepartment || 'Department missing'}</span><small>{record.employeeEmail || 'Email not recorded'}</small></div>
                  </div>
                  <div className="id-card-status-wrap"><StatusBadge>{record.status}</StatusBadge><small>Updated {formatIdCardDate(record.updatedAt)}</small></div>
                </header>
                {record.reviewRequired && <div className="id-card-review-alert" role="status"><AlertTriangle size={17} /><div><strong>HR handover needs review</strong><span>The original handover is no longer available. This ID record and its processing history have been preserved.</span></div><button type="button" className="small-outline" onClick={() => updateRecord(record.employeeId, { reviewRequired: false }, 'Handover review marked as reviewed.')}>Mark reviewed</button></div>}
                <div className="id-card-record-meta">
                  <div><span>Employee ID</span><strong>{record.employeeId || 'Missing'}</strong></div>
                  <div><span>Handover date</span><strong>{formatIdCardDate(record.handedOverAt)}</strong></div>
                  <div><span>ID assigned</span><strong>{record.assignedAt ? formatIdCardDate(record.assignedAt) : 'Not yet assigned'}</strong></div>
                </div>
                <div className="id-card-verification">
                  <div className="id-card-verification-title"><div><strong>Identity information and photograph</strong><span>Only confirm items you have actually verified; no details or photo are supplied by this demo record.</span></div>
                    <details className="id-card-history-details"><summary><History size={14} /> Processing history</summary><ol>{record.history.map((event, index) => <li key={`${event.changedAt}-${index}`}><strong>{event.action}</strong><span>{formatIdCardDate(event.changedAt)}{event.changedByName ? ` · ${event.changedByName}` : ''}</span></li>)}</ol></details>
                  </div>
                  <div className="id-card-checklist">
                    {identityFields.map(([label, value]) => <div className={`id-card-check-item${value?.trim() ? ' available' : ' missing'}`} key={label}>{value?.trim() ? <Check size={15} /> : <AlertTriangle size={15} />}<span>{label}</span><strong>{value?.trim() || 'Missing'}</strong></div>)}
                  </div>
                  {missingFields.length > 0 && <p className="id-card-missing-note">Required details missing: {missingFields.join(', ')}. Production cannot be marked ready.</p>}
                  <div className="id-card-verification-controls">
                    <label><input type="checkbox" checked={record.informationVerified} disabled={missingFields.length > 0 || verificationLocked || record.status === 'Almost Ready'} onChange={(event) => updateRecord(record.employeeId, { informationVerified: event.target.checked }, 'Employee information verification updated.')} /><span><strong>Employee information verified</strong><small>Confirm the listed name, ID, department and designation.</small></span></label>
                    <label><input type="checkbox" checked={record.photographAvailable} disabled={verificationLocked} onChange={(event) => updateRecord(record.employeeId, { photographAvailable: event.target.checked }, 'Photograph availability updated.')} /><span><strong>Photograph available</strong><small>Confirm a current photograph is available for ID production.</small></span><Camera size={18} /></label>
                  </div>
                  <div className="id-card-status-action">
                    <label htmlFor={`id-card-status-${record.employeeId}`}>Processing status</label>
                    <select id={`id-card-status-${record.employeeId}`} value={record.status} onChange={(event) => updateRecord(record.employeeId, { status: event.target.value }, `ID card moved to ${event.target.value}.`)}>
                      {['ID in Progress', 'Almost Ready', 'ID Ready', 'Assigned ID'].map((status, index) => {
                        const nextOnly = index > currentStatusIndex + 1
                        const cannotVerifyDetails = status === 'Almost Ready' && (!record.informationVerified || missingFields.length > 0)
                        const cannotProduce = status === 'ID Ready' && (!record.informationVerified || !record.photographAvailable || missingFields.length > 0)
                        const cannotAssign = status === 'Assigned ID' && record.status !== 'ID Ready'
                        return <option key={status} value={status} disabled={index < currentStatusIndex || nextOnly || cannotVerifyDetails || cannotProduce || cannotAssign}>{status}</option>
                      })}
                    </select>
                    {record.status === 'Almost Ready' && !record.photographAvailable && <small className="id-card-status-hint">Confirm that a photograph is available before marking ID Ready.</small>}
                  </div>
                </div>
              </article>
            })}</div>}
        </section>
        <section className="id-card-record-section id-card-completed-section" aria-labelledby="id-card-completed-heading">
          <div className="id-card-section-heading"><div><h3 id="id-card-completed-heading">Completed ID history</h3><span>{completedRecords.length} assigned {completedRecords.length === 1 ? 'ID' : 'IDs'}</span></div></div>
          {completedRecords.length === 0
            ? <div className="id-card-history-empty"><History size={20} /><span>Assigned ID cards and their processing history will be retained here.</span></div>
            : <div className="id-card-completed-list">{completedRecords.map((record) => <article className="id-card-completed-record" key={record.id}>
              <div className="id-card-completed-name"><span className="avatar table-avatar">{getInitials(record.employeeName)}</span><div><strong>{record.employeeName}</strong><span>{record.designation} · {record.employeeDepartment}</span></div></div>
              <StatusBadge>{record.status}</StatusBadge>
              <div><span>Assigned</span><strong>{formatIdCardDate(record.assignedAt)}</strong></div>
              <details className="id-card-history-details"><summary><History size={14} /> View history</summary><ol>{record.history.map((event, index) => <li key={`${event.changedAt}-${index}`}><strong>{event.action}</strong><span>{formatIdCardDate(event.changedAt)}{event.changedByName ? ` · ${event.changedByName}` : ''}</span></li>)}</ol></details>
              {record.reviewRequired && <span className="id-card-review-pill"><AlertTriangle size={14} /> Review needed <button type="button" onClick={() => updateRecord(record.employeeId, { reviewRequired: false }, 'Handover review marked as reviewed.')}>Mark reviewed</button></span>}
            </article>)}</div>}
        </section>
      </Panel>
      {notice && <div className="toast-message" role="status"><CheckCircle2 size={17} />{notice}</div>}
    </div>
  )
}

function formatIdCardDate(value) {
  if (!value) return 'Not recorded'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Not recorded'
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

function MetricsGrid({ role, journeyProgress, feedbackSubmissions, provisioning, managerReviews, buddyObservations }) {
  const openProvisioning = provisioning.filter((item) => [item.laptopStatus, item.emailStatus, item.accessStatus].some((status) => status !== 'Ready')).length
  const metricValues = {
    hod: [
      ['Active onboarding', role.employeeIds?.length || 0, 'Assigned employee journeys'],
      ['Journey completion', `${journeyProgress.percentage}%`, `${journeyProgress.completed} activities completed`],
      ['Feedback to acknowledge', feedbackSubmissions.filter((item) => !item.reviews?.hod?.acknowledged).length, 'Waiting for manager review'],
      ['Milestone reviews', managerReviews.length, 'Saved manager evaluations'],
    ],
    it: [
      ['Open provisioning', openProvisioning, `Across ${provisioning.length} demo starters`],
      ['Devices ready', provisioning.filter((item) => item.laptopStatus === 'Ready').length, `${provisioning.length} sample records`],
      ['Email accounts ready', provisioning.filter((item) => item.emailStatus === 'Ready').length, 'Updated in the provisioning queue'],
      ['System access ready', provisioning.filter((item) => item.accessStatus === 'Ready').length, 'Updated in the provisioning queue'],
    ],
    buddy: [
      ['Assigned colleagues', role.employeeIds?.length || 0, 'Linked to your Buddy assignments'],
      ['Weekly reports received', feedbackSubmissions.length, 'Shared employee reflections'],
      ['Support observations', buddyObservations.length, 'Saved Buddy follow-up notes'],
      ['Journey progress', `${journeyProgress.percentage}%`, `${journeyProgress.completed} activities completed`],
    ],
  }
  const baseCards = metrics[role.id] || []
  const cards = baseCards.map((card, index) => {
    const updated = metricValues[role.id]?.[index]
    return updated ? { ...card, label: updated[0], value: updated[1], delta: updated[2] } : card
  })
  return <div className="metrics-grid">{cards.map(({ label, value, delta, tone, icon: Icon }) => {
    return <article className="metric-card" key={label}>
      <div className="metric-top"><span className="metric-label">{label}</span><span className={`metric-icon ${tone}`}><Icon size={18} strokeWidth={1.8} /></span></div>
      <strong className="metric-value">{value}</strong><div className="metric-foot"><span className={`metric-delta ${tone}`}><ArrowUpRight size={13} />{delta}</span></div>
    </article>
  })}</div>
}

function TrendChart() {
  return <Panel className="trend-panel" title="Onboarding activity" subtitle="New starters and completions over time" action={<button className="subtle-select">Last 6 months <ChevronDown size={13} /></button>}>
    <div className="chart-legend"><span><i className="legend-dot blue-dot" /> Started</span><span><i className="legend-dot green-dot" /> Completed</span></div>
    <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={onboardingTrend} margin={{ top: 10, right: 7, bottom: 0, left: -20 }}>
      <defs><linearGradient id="startedFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#706843" stopOpacity={0.16} /><stop offset="100%" stopColor="#706843" stopOpacity={0} /></linearGradient><linearGradient id="completedFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#16683d" stopOpacity={0.14} /><stop offset="100%" stopColor="#16683d" stopOpacity={0} /></linearGradient></defs>
      <CartesianGrid vertical={false} stroke="#edf0f4" strokeDasharray="3 4" /><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#8a94a5', fontSize: 11 }} dy={8} /><YAxis axisLine={false} tickLine={false} tick={{ fill: '#8a94a5', fontSize: 11 }} />
      <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #e8edf3', boxShadow: '0 8px 24px #172b4d12', fontSize: 12 }} />
      <Area type="monotone" dataKey="started" stroke="#706843" strokeWidth={2.2} fill="url(#startedFill)" /><Area type="monotone" dataKey="completed" stroke="#16683d" strokeWidth={2.2} fill="url(#completedFill)" />
    </AreaChart></ResponsiveContainer></div>
  </Panel>
}

function PeopleTable({ role, handovers = [], search, setSearch, statusFilter, setStatusFilter, rows }) {
  const isHod = role.id === 'hod'
  return <Panel className="people-panel" title={isHod ? 'Employees handed over by HR' : 'Recent onboarding'} subtitle={isHod ? 'Review HR approval status for employees assigned to your department.' : 'Track each new colleague’s progress'} action={!isHod && <button className="panel-link">View all <ArrowRight size={14} /></button>}>
    <div className="table-controls"><label className="search-field"><Search size={15} /><input placeholder="Search people or teams…" value={search} onChange={(event) => setSearch(event.target.value)} /></label><select className="filter-select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>All status</option><option>In progress</option><option>On track</option><option>Needs attention</option></select></div>
    <div className="table-scroll"><table><thead><tr><th>EMPLOYEE</th><th>DEPARTMENT</th><th>START DATE</th><th>PROGRESS</th><th>STATUS</th>{isHod && <th>HR HANDOVER</th>}<th /></tr></thead><tbody>
      {rows.map((person) => {
        const handover = handovers.find((record) => record.employeeId === person.employeeId)
        const handoverStatus = handover
          ? handover.hodId === role.userId ? 'HR Approved & Handed Over' : 'Handed over to another HOD'
          : 'Pending HR handover'
        return <tr key={person.employeeId}><td><div className="person-cell"><span className="avatar table-avatar" style={{ '--avatar-color': person.color }}>{person.initials}</span><span><strong>{person.name}</strong><small>{person.role}</small></span></div></td><td>{person.department}</td><td>{person.start}</td><td><div className="progress-cell"><ProgressBar value={person.progress} /><span>{person.progress}%</span></div></td><td><StatusBadge>{person.status}</StatusBadge></td>{isHod && <td><div className="handover-cell"><StatusBadge>{handoverStatus}</StatusBadge>{handover && <small>{new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(handover.handedOverAt))}</small>}</div></td>}<td><button className="row-menu" aria-label={`More about ${person.name}`}><MoreHorizontal size={17} /></button></td></tr>
      })}
      {!rows.length && <tr><td colSpan={isHod ? 7 : 6}><div className="empty-state"><Search size={20} /><strong>No matching people</strong><span>Try adjusting your search or status filter.</span></div></td></tr>}
    </tbody></table></div>
  </Panel>
}

function ActivityPanel() {
  return <Panel className="activity-panel" title="Recent activity" subtitle="Latest updates from your workspace" action={<button className="row-menu" aria-label="More activity options"><MoreHorizontal size={18} /></button>}>
    <div className="activity-list">{activities.map(({ title, detail, time, icon: Icon, color }) => <div className="activity-item" key={title}>
      <span className={`activity-icon ${color}`}><Icon size={16} /></span><div className="activity-copy"><strong>{title}</strong><span>{detail}</span></div><time>{time}</time>
    </div>)}</div><button className="panel-link">View activity log <ArrowRight size={14} /></button>
  </Panel>
}

function TeamReadiness() {
  return <Panel title="Team training" subtitle="Required learning across your team"><div className="team-progress"><div className="team-ring"><strong>78%</strong><span>complete</span></div><div className="team-legend"><div><i className="green-dot" /> <span>Completed</span><strong>18</strong></div><div><i className="blue-dot" /> <span>In progress</span><strong>5</strong></div><div><i className="gray-dot" /> <span>Not started</span><strong>3</strong></div></div></div><div className="next-approval"><span className="next-approval-icon"><Clock3 size={17} /></span><div><strong>3 approvals need your attention</strong><span>Review team setup and role expectations</span></div><button aria-label="Review approvals"><ArrowRight size={16} /></button></div></Panel>
}

function ITReadiness({ provisioning }) {
  const categories = [
    ['Laptop & workstation', 'laptopStatus', Laptop],
    ['Email & user accounts', 'emailStatus', Send],
    ['System access', 'accessStatus', FileText],
  ]
  return <Panel title="IT readiness" subtitle="Provisioning status across demo starters"><div className="it-check-list">{categories.map(([label, field, Icon]) => {
    const ready = provisioning.filter((item) => item[field] === 'Ready').length
    const percentage = provisioning.length ? Math.round(ready / provisioning.length * 100) : 0
    return <div className="it-check-row" key={field}><span className="it-item-icon"><Icon size={17} /></span><div><strong>{label}</strong><span>{ready} of {provisioning.length} ready</span></div><ProgressBar value={percentage} color="blue" /><b>{percentage}%</b></div>
  })}</div><button className="panel-link">Open provisioning queue <ArrowRight size={14} /></button></Panel>
}

function BuddyReadiness({ employees: assignedEmployees = [], onboardingTasks = [], feedbackSubmissions = [], onReviewFeedback }) {
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('')
  const selectedEmployee = assignedEmployees.find((person) => person.employeeId === selectedEmployeeId)
  const selectedTasks = onboardingTasks.filter((task) => task.employeeId === selectedEmployeeId)
  const selectedProgress = getOnboardingProgress(selectedTasks)
  const selectedReports = feedbackSubmissions.filter((item) => item.employeeId === selectedEmployeeId)
  const nextMilestone = onboardingMilestones.find((milestone) => milestone.day > getCurrentOnboardingDay())

  return <>
    <Panel title="Your assigned colleagues" subtitle="Only colleagues assigned to you as their Buddy appear here." action={<span className="small-count">{assignedEmployees.length} assigned</span>}>
      {assignedEmployees.length ? <div className="buddy-assigned-list">
        {assignedEmployees.map((person) => {
          const progress = getOnboardingProgress(onboardingTasks.filter((task) => task.employeeId === person.employeeId))
          return <article className="buddy-assigned-row" key={person.employeeId}>
            <span className="avatar table-avatar" style={{ '--avatar-color': person.color }}>{person.initials}</span>
            <div className="buddy-assigned-copy">
              <strong>{person.name}</strong>
              <span>{person.role} · {person.department}</span>
              <ProgressBar value={progress.percentage} color="blue" label={`${person.name} journey ${progress.percentage}% complete`} />
              <small>{progress.percentage}% of their 90-Day Journey complete</small>
            </div>
            <button type="button" className="secondary-button" onClick={() => setSelectedEmployeeId(person.employeeId)}>View progress</button>
          </article>
        })}
      </div> : <div className="buddy-assignment-empty">
        <strong>No colleagues assigned yet</strong>
        <span>When an employee selects you as their Buddy, their journey and weekly check-ins will appear here.</span>
      </div>}
    </Panel>
    <Modal
      open={Boolean(selectedEmployee)}
      onOpenChange={(open) => {
        if (!open) setSelectedEmployeeId('')
      }}
      title={selectedEmployee ? `${selectedEmployee.name}’s onboarding progress` : 'Onboarding progress'}
      description={selectedEmployee ? `${selectedEmployee.role} · ${selectedEmployee.department}` : ''}
    >
      {selectedEmployee && <div className="buddy-progress-details">
        <ProgressBar value={selectedProgress.percentage} color="blue" label={`${selectedEmployee.name} journey ${selectedProgress.percentage}% complete`} />
        <div className="buddy-progress-stats">
          <span><strong>{selectedProgress.completed}</strong> activities completed</span>
          <span><strong>{selectedProgress.outstanding}</strong> outstanding</span>
          <span><strong>{selectedReports.length}</strong> weekly check-ins</span>
        </div>
        <p>Next milestone: Day {nextMilestone?.day || 90} · {nextMilestone?.title || 'Programme completion'}</p>
        <div className="modal-actions">
          <button type="button" className="secondary-button" onClick={() => setSelectedEmployeeId('')}>Close</button>
          <button type="button" className="primary-button" onClick={onReviewFeedback}>Review weekly check-ins</button>
        </div>
      </div>}
    </Modal>
  </>
}

function PageSpecific({
  role,
  page,
  assignedEmployees,
  onReviewFeedback,
  showNotice,
  filteredEmployees,
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
  feedbackSubmissions,
  onAcknowledgeFeedback,
  onSaveFollowupPlan,
  provisioning,
  onUpdateProvisioning,
  onboardingTasks,
  handovers,
}) {
  const [queueLoading, setQueueLoading] = useState(false)

  if (page === 'weekly-feedback' && (role.id === 'buddy' || role.id === 'hod')) return <div className="page-specific"><FeedbackInbox role={role} submissions={feedbackSubmissions} onAcknowledge={onAcknowledgeFeedback} onSavePlan={onSaveFollowupPlan} /></div>
  if (page === 'employees' || page === 'approvals') return <div className="page-specific"><PeopleTable role={role} handovers={handovers} search={search} setSearch={setSearch} statusFilter={statusFilter} setStatusFilter={setStatusFilter} rows={filteredEmployees} /></div>
  if (page === 'provisioning' || page === 'equipment' || (page === 'access' && role.id === 'it')) return <div className="page-specific"><Panel title={page === 'equipment' ? 'Equipment readiness' : 'Starter provisioning queue'} subtitle="Update readiness to share progress with the employee and onboarding team"><div aria-live="polite">{queueLoading ? <LoadingState rows={3} /> : <div className="table-scroll"><table><thead><tr><th>EMPLOYEE</th><th>ROLE</th><th>START DATE</th><th>LAPTOP</th><th>EMAIL</th><th>SYSTEM ACCESS</th></tr></thead><tbody>{provisioning.map((item) => <tr key={item.id}><td><strong>{item.name}</strong></td><td>{item.role}</td><td>{item.due} 2026</td>{[['laptopStatus', 'Laptop'], ['emailStatus', 'Email'], ['accessStatus', 'System access']].map(([field, label]) => <td key={field}><label className="table-status-control"><span className="sr-only">{label} status for {item.name}</span><select value={item[field]} onChange={(event) => onUpdateProvisioning(item.id, field, event.target.value)}><option>Pending</option><option>In progress</option><option>Ready</option></select></label></td>)}</tr>)}</tbody></table></div>}</div><div className="queue-footer"><span>Statuses are shared with linked demo journey activities.</span><button className="primary-button" disabled={queueLoading} aria-busy={queueLoading} onClick={() => { setQueueLoading(true); window.setTimeout(() => { setQueueLoading(false); showNotice('Provisioning queue refreshed with sample data.') }, 400) }}><Laptop size={15} /> {queueLoading ? 'Refreshing…' : 'Refresh queue'}</button></div></Panel></div>
  if (page === 'training') return <div className="page-specific"><Panel title="Training & induction" subtitle="Required learning modules and completion status"><div className="requirement-list">{[['Health & Safety induction', 'Completed', 100], ['Information security essentials', 'In progress', 65], ['Century Group culture & values', 'Not started', 0], ['Role-specific introduction', 'Not started', 0]].map(([name, state, value]) => <div className="training-row" key={name}><span className="training-icon"><FileText size={17} /></span><div><strong>{name}</strong><span>{state}</span></div><ProgressBar value={value} color={value === 100 ? 'green' : 'blue'} /><b>{value}%</b><button className="small-outline" onClick={() => showNotice(`Opened demo training: ${name}`)}>{value ? 'Continue' : 'Start'}</button></div>)}</div></Panel></div>
  if (page === 'checkins') return <div className="page-specific">
    <BuddyReadiness employees={assignedEmployees} onboardingTasks={onboardingTasks} feedbackSubmissions={feedbackSubmissions} onReviewFeedback={onReviewFeedback} />
  </div>
  return <div className="page-specific"><Panel title={page === 'departments' ? 'Department onboarding' : page === 'activity' ? 'Activity history' : page === 'access' ? 'User access overview' : 'Onboarding overview'} subtitle="A focused view of onboarding activity"><ActivityPanel /></Panel></div>
}


