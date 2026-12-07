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

export default function HrOnboardingHandoverPage({ role, accounts, onboardingTasks, handovers, onAssignEmployeeHod, onSaveHandover }) {
  const [search, setSearch] = useState('')
  const [hseFilter, setHseFilter] = useState('All HSE statuses')
  const [handoverFilter, setHandoverFilter] = useState('All handover statuses')
  const [detailsEmployeeId, setDetailsEmployeeId] = useState('')
  const [assignmentEmployeeId, setAssignmentEmployeeId] = useState('')
  const [selectedHodId, setSelectedHodId] = useState('')
  const [confirmationEmployeeId, setConfirmationEmployeeId] = useState('')
  const [notice, setNotice] = useState('')
  const registeredHods = accounts.filter((account) => account.roleId === 'hod')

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
      const hrRequirements = employeeTasks.filter((task) =>
        task.onboardingDay === 1 && (task.assignedTo || task.owner) === 'HR',
      )
      const completedHrRequirements = hrRequirements.filter((task) => task.isCompleted || task.status === 'Completed').length
      const hrRequirementsComplete = hrRequirements.length > 0 && completedHrRequirements === hrRequirements.length
      const handover = handovers.find((record) => record.employeeId === employee.employeeId)
      const handoverState = handover
        ? 'Handed over'
        : !hod
          ? 'HOD not assigned'
          : !hrRequirementsComplete
            ? 'Awaiting HR requirements'
            : !hseComplete
              ? 'Awaiting HSE'
              : 'Ready to hand over'

      return {
        ...employee,
        employeeAccount,
        employeeTasks,
        progress: getOnboardingProgress(employeeTasks),
        hseTask,
        hseComplete,
        hrRequirements,
        completedHrRequirements,
        hrRequirementsComplete,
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
          : handoverFilter === 'Awaiting HR requirements' ? employee.handoverState === 'Awaiting HR requirements'
            : handoverFilter === 'HOD not assigned' ? employee.handoverState === 'HOD not assigned'
              : employee.handoverState === 'Awaiting HSE')
    return matchesSearch && matchesHse && matchesHandover
  })

  const detailsEmployee = employeeRows.find((employee) => employee.employeeId === detailsEmployeeId)
  const assignmentEmployee = employeeRows.find((employee) => employee.employeeId === assignmentEmployeeId)
  const confirmationEmployee = employeeRows.find((employee) => employee.employeeId === confirmationEmployeeId)

  function showNotice(message) {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 3500)
  }

  function openHodAssignment(employee) {
    setAssignmentEmployeeId(employee.employeeId)
    setSelectedHodId(employee.hod?.id || '')
  }

  function confirmHodAssignment() {
    if (!assignmentEmployee || !selectedHodId) return
    const hod = registeredHods.find((account) => account.id === selectedHodId)
    if (!hod) {
      showNotice('Select a currently registered HOD before saving the assignment.')
      return
    }
    const error = onAssignEmployeeHod(assignmentEmployee.employeeId, hod.id)
    if (error) {
      showNotice(error)
      return
    }
    setAssignmentEmployeeId('')
    showNotice(`${assignmentEmployee.name} has been assigned to ${hod.name}.`)
  }

  function confirmHandover() {
    if (
      !confirmationEmployee ||
      !confirmationEmployee.hseComplete ||
      !confirmationEmployee.hrRequirementsComplete ||
      !confirmationEmployee.hod ||
      confirmationEmployee.handover
    ) {
      setConfirmationEmployeeId('')
      showNotice('Handover was not saved. Assign an HOD and complete all HR onboarding requirements and HSE induction first.')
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
              <option>Awaiting HR requirements</option>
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
                <th>HR REQUIREMENTS</th>
                <th>ASSIGNED HOD</th>
                <th>HOD HANDOVER</th>
                <th>ACTION</th>
              </tr>
            </thead>
            <tbody>
              {filteredEmployees.map((employee) => {
                const pendingHrRequirements = employee.hrRequirements
                  .filter((task) => !task.isCompleted && task.status !== 'Completed')
                  .map((task) => task.title)
                const blockReasons = []
                if (!employee.hod) {
                  blockReasons.push(registeredHods.length
                    ? 'Assign an HOD before handover.'
                    : 'Register a Head of Department account before assigning this employee.')
                }
                if (!employee.hrRequirementsComplete) {
                  blockReasons.push(employee.hrRequirements.length
                    ? `Complete Day 1 HR requirements${pendingHrRequirements.length ? `: ${pendingHrRequirements.join(', ')}` : ''}.`
                    : 'Required Day 1 HR tasks are missing from this employee’s journey.')
                }
                if (!employee.hseComplete) blockReasons.push('Complete mandatory HSE induction in the employee’s 90-Day Journey.')
                const blockReason = blockReasons.join(' ')
                return (
                  <tr key={employee.employeeId}>
                    <td><strong>{employee.name}</strong></td>
                    <td>{employee.department}</td>
                    <td>{employee.role}</td>
                    <td>{formatRegistrationDate(employee.registeredAt)}</td>
                    <td>{employee.start}</td>
                    <td><StatusBadge>{employee.hseComplete ? 'HSE Completed' : 'HSE Pending'}</StatusBadge></td>
                    <td>
                      <div className="hr-handover-status">
                        <StatusBadge>{employee.completedHrRequirements}/{employee.hrRequirements.length} complete</StatusBadge>
                        <small>{employee.hrRequirementsComplete ? 'All Day 1 HR requirements complete' : 'Day 1 HR requirements outstanding'}</small>
                      </div>
                    </td>
                    <td>
                      <div className="hr-handover-status">
                        <strong>{employee.hod?.name || 'No HOD assigned'}</strong>
                        {employee.hod && <small>{employee.hod.jobTitle || employee.hod.role || 'Head of Department'} · {employee.hod.department}</small>}
                        <button type="button" className="small-outline" disabled={Boolean(employee.handover)} onClick={() => openHodAssignment(employee)}>
                          {employee.handover ? 'Assignment locked' : employee.hod ? 'Change HOD' : 'Assign HOD'}
                        </button>
                      </div>
                    </td>
                    <td>
                      {employee.handover
                        ? <div className="hr-handover-status"><StatusBadge>Employee Handed Over to HOD</StatusBadge><small>Assigned HOD · {employee.hod?.name || employee.handover.hodName || 'Former HOD'}</small><small>{formatHandoverDate(employee.handover.handedOverAt)}</small></div>
                        : <div className="hr-handover-status"><StatusBadge>{employee.handoverState}</StatusBadge></div>}
                    </td>
                    <td>
                      <div className="hr-row-actions">
                        <button type="button" className="small-outline" onClick={() => setDetailsEmployeeId(employee.employeeId)}><Eye size={13} /> Details</button>
                        {employee.handover
                          ? <button type="button" className="small-outline" disabled><CheckCircle2 size={13} /> Employee Handed Over to HOD</button>
                          : <button
                            type="button"
                            className="primary-button"
                            disabled={Boolean(blockReason)}
                            title={blockReason || 'Confirm the handover to the assigned HOD'}
                            onClick={() => setConfirmationEmployeeId(employee.employeeId)}
                          ><UserRoundCheck size={14} /> Handover to HOD</button>}
                        {blockReason && !employee.handover && <small className="hr-handover-reason">{blockReason}</small>}
                      </div>
                    </td>
                  </tr>
                )
              })}
              {!filteredEmployees.length && <tr><td colSpan="10"><div className="empty-state"><Search size={20} /><strong>No matching employees</strong><span>Try changing the search text or status filters.</span></div></td></tr>}
            </tbody>
          </table>
        </div>
      </Panel>

      {notice && <div className="toast-message" role="status"><CheckCircle2 size={17} />{notice}</div>}

      <Modal
        open={Boolean(assignmentEmployee)}
        onOpenChange={(open) => { if (!open) setAssignmentEmployeeId('') }}
        title={assignmentEmployee ? `Assign an HOD to ${assignmentEmployee.name}` : 'Assign an HOD'}
        description="HR selects the Head of Department responsible for this employee."
      >
        {assignmentEmployee && <div className="hr-handover-confirm">
          <dl>
            <div><dt>Employee</dt><dd>{assignmentEmployee.name}</dd></div>
            <div><dt>Department</dt><dd>{assignmentEmployee.department}</dd></div>
            <div><dt>Designation</dt><dd>{assignmentEmployee.role}</dd></div>
          </dl>
          {registeredHods.length > 0
            ? <label className="hr-filter-label">
              <span>Registered Head of Department</span>
              <select value={selectedHodId} onChange={(event) => setSelectedHodId(event.target.value)}>
                <option value="">Select an HOD</option>
                {registeredHods.map((hod) => <option key={hod.id} value={hod.id}>
                  {hod.name} · {hod.jobTitle || hod.role || 'Head of Department'} · {hod.department}
                </option>)}
              </select>
            </label>
            : <p className="hr-handover-reason" role="status">No HOD accounts are registered. Please register a Head of Department account first, then return to assign this employee.</p>}
          <div className="modal-actions">
            <button type="button" className="secondary-button" onClick={() => setAssignmentEmployeeId('')}>Cancel</button>
            {registeredHods.length > 0 && <button type="button" className="primary-button" disabled={!selectedHodId} onClick={confirmHodAssignment}>Save HOD Assignment</button>}
          </div>
        </div>}
      </Modal>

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
            <div><dt>HR requirements</dt><dd>{detailsEmployee.completedHrRequirements} of {detailsEmployee.hrRequirements.length} Day 1 HR onboarding tasks completed</dd></div>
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
        description="Review the employee, assigned HOD, HR requirements and HSE status before confirming."
      >
        {confirmationEmployee && <div className="hr-handover-confirm">
          <dl>
            <div><dt>Employee</dt><dd>{confirmationEmployee.name}</dd></div>
            <div><dt>Department</dt><dd>{confirmationEmployee.department}</dd></div>
            <div><dt>Assigned HOD</dt><dd>{confirmationEmployee.hod?.name || 'No HOD assigned'}{confirmationEmployee.hod && <small>{confirmationEmployee.hod.jobTitle || confirmationEmployee.hod.role || 'Head of Department'} · {confirmationEmployee.hod.department}</small>}</dd></div>
            <div><dt>HR requirements</dt><dd>{confirmationEmployee.completedHrRequirements} of {confirmationEmployee.hrRequirements.length} complete</dd></div>
            <div><dt>HSE induction</dt><dd><StatusBadge>{confirmationEmployee.hseComplete ? 'HSE Completed' : 'HSE Pending'}</StatusBadge></dd></div>
          </dl>
          <p>The confirmed handover will be saved to the shared demo record and shown on the assigned HOD’s dashboard.</p>
          <div className="modal-actions">
            <button type="button" className="secondary-button" onClick={() => setConfirmationEmployeeId('')}>Cancel</button>
            <button type="button" className="primary-button" disabled={!confirmationEmployee.hseComplete || !confirmationEmployee.hrRequirementsComplete || !confirmationEmployee.hod} onClick={confirmHandover}>Confirm Handover</button>
          </div>
        </div>}
      </Modal>
    </div>
  )
}
