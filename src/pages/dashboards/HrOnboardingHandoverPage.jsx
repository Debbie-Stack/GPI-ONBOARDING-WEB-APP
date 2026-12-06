import { useMemo, useState } from 'react'
import { CheckCircle2, Eye, Search, UserRoundCheck } from 'lucide-react'
import { HSE_INDUCTION_TASK_ID } from '../../data/onboardingMockData'
import { getOnboardingProgress } from '../../utils/onboarding'
import WelcomeBanner from '../../components/dashboard/WelcomeBanner'
import Modal from '../../components/ui/Modal'
import Panel from '../../components/ui/Panel'
import StatusBadge from '../../components/ui/StatusBadge'

const dateLabel = new Intl.DateTimeFormat('en-GB', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
}).format(new Date())

function formatHandoverDate(value) {
  if (!value) return ''
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function formatRegistrationDate(value) {
  if (!value) return 'Not recorded'
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    .format(new Date(value.includes('T') ? value : `${value}T12:00:00`))
}

export default function HrOnboardingHandoverPage({ role, accounts, onboardingTasks, handovers, onSaveHandover }) {
  const [search, setSearch] = useState('')
  const [hseFilter, setHseFilter] = useState('All HSE statuses')
  const [handoverFilter, setHandoverFilter] = useState('All handover statuses')
  const [detailsEmployeeId, setDetailsEmployeeId] = useState('')
  const [confirmationEmployeeId, setConfirmationEmployeeId] = useState('')
  const [notice, setNotice] = useState('')

  const employeeRows = useMemo(() => {
    const employeeAccounts = accounts.filter((account) => account.roleId === 'employee')
    const employeesById = new Map()

    for (const account of employeeAccounts) {
      const startDate = account.startDate || account.registeredAt
      employeesById.set(account.employeeId, {
        employeeId: account.employeeId,
        name: account.name,
        role: account.jobTitle || account.role || 'New Employee',
        department: account.department || 'Not specified',
        registeredAt: account.registeredAt,
        start: startDate
          ? new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
            .format(new Date(`${startDate}T12:00:00`))
          : 'Not set',
        initials: account.initials,
        color: account.color,
        hodId: account.hodId || '',
      })
    }

    return [...employeesById.values()].map((employee) => {
      const employeeAccount = employeeAccounts.find((user) => user.employeeId === employee.employeeId)
      const hod = accounts.find((user) => user.id === (employeeAccount?.hodId || employee.hodId) && user.roleId === 'hod')
      const employeeTasks = onboardingTasks.filter((task) => task.employeeId === employee.employeeId)
      const hseTask = employeeTasks.find((task) => task.id === HSE_INDUCTION_TASK_ID || task.templateId === HSE_INDUCTION_TASK_ID)
      const hseComplete = Boolean(hseTask?.isCompleted || hseTask?.status === 'Completed')
      const handover = handovers.find((record) => record.employeeId === employee.employeeId)
      const handoverState = handover
        ? 'Handed over'
        : !hseComplete
          ? 'Awaiting HSE'
          : hod
            ? 'Ready to hand over'
            : 'HOD not assigned'

      return {
        ...employee,
        employeeAccount,
        employeeTasks,
        progress: getOnboardingProgress(employeeTasks),
        hseTask,
        hseComplete,
        hod,
        handover,
        handoverState,
      }
    })
  }, [accounts, handovers, onboardingTasks])

  const filteredEmployees = employeeRows.filter((employee) => {
    const searchText = `${employee.name} ${employee.employeeId} ${employee.department} ${employee.role} ${employee.hod?.name || ''}`.toLowerCase()
    const matchesSearch = searchText.includes(search.trim().toLowerCase())
    const matchesHse = hseFilter === 'All HSE statuses'
      || (hseFilter === 'HSE Completed' ? employee.hseComplete : !employee.hseComplete)
    const matchesHandover = handoverFilter === 'All handover statuses'
      || (handoverFilter === 'Handed over' ? Boolean(employee.handover)
        : handoverFilter === 'Ready to hand over' ? employee.handoverState === 'Ready to hand over'
          : handoverFilter === 'HOD not assigned' ? employee.handoverState === 'HOD not assigned'
            : employee.handoverState === 'Awaiting HSE')
    return matchesSearch && matchesHse && matchesHandover
  })

  const detailsEmployee = employeeRows.find((employee) => employee.employeeId === detailsEmployeeId)
  const confirmationEmployee = employeeRows.find((employee) => employee.employeeId === confirmationEmployeeId)

  function showNotice(message) {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 3500)
  }

  function confirmHandover() {
    if (!confirmationEmployee || !confirmationEmployee.hseComplete || !confirmationEmployee.hod || confirmationEmployee.handover) {
      setConfirmationEmployeeId('')
      showNotice('Handover was not saved. Confirm that HSE is complete, an HOD is assigned, and no handover already exists.')
      return
    }

    const error = onSaveHandover({
      employeeId: confirmationEmployee.employeeId,
      hodId: confirmationEmployee.hod.id,
      hrUserId: role.userId,
      status: 'HR Approved & Handed Over',
      handedOverAt: new Date().toISOString(),
    })
    setConfirmationEmployeeId('')
    if (error) {
      showNotice(error)
      return
    }
    showNotice(`${confirmationEmployee.name} has been handed over to ${confirmationEmployee.hod.name}.`)
  }

  return (
    <div className="hr-onboarding-page">
      <WelcomeBanner
        role={role}
        date={dateLabel}
        subtitle="Review registered new employees, verify HSE completion from their journey, and formally hand them over to their assigned HOD."
      />

      <Panel
        className="hr-employee-register"
        title="Registered new employees"
        subtitle="HSE status is read directly from each employee’s 90-Day Journey. HR cannot complete the induction on their behalf."
      >
        <div className="hr-register-controls">
          <label className="search-field">
            <Search size={15} />
            <input
              aria-label="Search registered employees"
              placeholder="Search name, employee ID, department or HOD"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
          <label className="hr-filter-label">
            <span>HSE status</span>
            <select value={hseFilter} onChange={(event) => setHseFilter(event.target.value)}>
              <option>All HSE statuses</option>
              <option>HSE Pending</option>
              <option>HSE Completed</option>
            </select>
          </label>
          <label className="hr-filter-label">
            <span>Handover</span>
            <select value={handoverFilter} onChange={(event) => setHandoverFilter(event.target.value)}>
              <option>All handover statuses</option>
              <option>Awaiting HSE</option>
              <option>Ready to hand over</option>
              <option>Handed over</option>
              <option>HOD not assigned</option>
            </select>
          </label>
        </div>
        <div className="table-scroll">
          <table aria-label="Registered new employee records">
            <thead>
              <tr>
                <th>EMPLOYEE</th>
                <th>DEPARTMENT</th>
                <th>JOB TITLE</th>
                <th>REGISTRATION DATE</th>
                <th>START DATE</th>
                <th>HSE INDUCTION</th>
                <th>HOD HANDOVER</th>
                <th>ACTION</th>
              </tr>
            </thead>
            <tbody>
              {filteredEmployees.map((employee) => {
                const blockReason = !employee.hseComplete
                  ? 'Complete HSE in the employee’s 90-Day Journey before handover.'
                  : !employee.hod
                    ? 'No HOD is assigned to this demo employee record.'
                    : ''
                return (
                  <tr key={employee.employeeId}>
                    <td><strong>{employee.name}</strong></td>
                    <td>{employee.department}</td>
                    <td>{employee.role}</td>
                    <td>{formatRegistrationDate(employee.registeredAt)}</td>
                    <td>{employee.start}</td>
                    <td><StatusBadge>{employee.hseComplete ? 'HSE Completed' : 'HSE Pending'}</StatusBadge></td>
                    <td>
                      {employee.handover
                        ? <div className="hr-handover-status"><StatusBadge>HR Approved &amp; Handed Over</StatusBadge><small>{formatHandoverDate(employee.handover.handedOverAt)}</small></div>
                        : <div className="hr-handover-status"><StatusBadge>{employee.handoverState}</StatusBadge>{employee.hod && <small>Assigned HOD · {employee.hod.name}</small>}</div>}
                    </td>
                    <td>
                      <div className="hr-row-actions">
                        <button type="button" className="small-outline" onClick={() => setDetailsEmployeeId(employee.employeeId)}><Eye size={13} /> Details</button>
                        {employee.handover
                          ? <button type="button" className="small-outline" disabled><CheckCircle2 size={13} /> Employee has been handed over to HOD</button>
                          : <button
                            type="button"
                            className="primary-button"
                            disabled={!employee.hseComplete || !employee.hod}
                            title={blockReason || 'Confirm the handover to the assigned HOD'}
                            onClick={() => setConfirmationEmployeeId(employee.employeeId)}
                          ><UserRoundCheck size={14} /> Handover to HOD</button>}
                        {blockReason && !employee.handover && <small className="hr-handover-reason">{blockReason}</small>}
                      </div>
                    </td>
                  </tr>
                )
              })}
              {!filteredEmployees.length && <tr><td colSpan="8"><div className="empty-state"><Search size={20} /><strong>No matching employees</strong><span>Try changing the search text or status filters.</span></div></td></tr>}
            </tbody>
          </table>
        </div>
      </Panel>

      {notice && <div className="toast-message" role="status"><CheckCircle2 size={17} />{notice}</div>}

      <Modal
        open={Boolean(detailsEmployee)}
        onOpenChange={(open) => { if (!open) setDetailsEmployeeId('') }}
        title={detailsEmployee ? `${detailsEmployee.name} · Employee details` : 'Employee details'}
        description={detailsEmployee ? `${detailsEmployee.employeeId} · ${detailsEmployee.department}` : ''}
      >
        {detailsEmployee && <div className="hr-employee-details">
          <dl>
            <div><dt>Job title</dt><dd>{detailsEmployee.role}</dd></div>
            <div><dt>Start date</dt><dd>{detailsEmployee.start}</dd></div>
            <div><dt>Assigned HOD</dt><dd>{detailsEmployee.hod?.name || 'No HOD assigned in this demo record'}</dd></div>
            <div><dt>HSE induction</dt><dd><StatusBadge>{detailsEmployee.hseComplete ? 'HSE Completed' : 'HSE Pending'}</StatusBadge>{detailsEmployee.hseTask?.completedAt && <small>Completed {formatHandoverDate(detailsEmployee.hseTask.completedAt)}</small>}</dd></div>
            <div><dt>90-Day Journey</dt><dd>{detailsEmployee.progress.percentage}% · {detailsEmployee.progress.completed} of {detailsEmployee.progress.total} activities completed</dd></div>
            <div><dt>HR handover</dt><dd>{detailsEmployee.handover?.status || detailsEmployee.handoverState}{detailsEmployee.handover && <small>{formatHandoverDate(detailsEmployee.handover.handedOverAt)}</small>}</dd></div>
          </dl>
          <div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setDetailsEmployeeId('')}>Close</button></div>
        </div>}
      </Modal>

      <Modal
        open={Boolean(confirmationEmployee)}
        onOpenChange={(open) => { if (!open) setConfirmationEmployeeId('') }}
        title="Confirm handover to HOD"
        description="Review the employee and HSE status before saving the HR approval."
      >
        {confirmationEmployee && <div className="hr-handover-confirm">
          <dl>
            <div><dt>Employee</dt><dd>{confirmationEmployee.name}</dd></div>
            <div><dt>Department</dt><dd>{confirmationEmployee.department}</dd></div>
            <div><dt>Assigned HOD</dt><dd>{confirmationEmployee.hod?.name || 'No HOD assigned'}</dd></div>
            <div><dt>HSE induction</dt><dd><StatusBadge>{confirmationEmployee.hseComplete ? 'HSE Completed' : 'HSE Pending'}</StatusBadge></dd></div>
          </dl>
          <p>The confirmed handover will be saved to the shared demo record and shown on the assigned HOD’s dashboard.</p>
          <div className="modal-actions">
            <button type="button" className="secondary-button" onClick={() => setConfirmationEmployeeId('')}>Cancel</button>
            <button type="button" className="primary-button" disabled={!confirmationEmployee.hseComplete || !confirmationEmployee.hod} onClick={confirmHandover}>Confirm handover</button>
          </div>
        </div>}
      </Modal>
    </div>
  )
}
