import { useCallback, useEffect, useMemo, useState } from 'react'
import { Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import { roles, roleNavigation } from '../data/mockData'
import {
  createRegisteredAccount,
  loadRegisteredAccounts,
  removeRegisteredAccountCredential,
  saveRegisteredAccountCredential,
  saveRegisteredAccounts,
  verifyRegisteredAccountPassword,
} from '../data/accountStore'
import { HSE_INDUCTION_TASK_ID, onboardingStartDate, onboardingTasks as onboardingTaskTemplates } from '../data/onboardingMockData'
import {
  clearDemoSession,
  restoreDemoSession,
  saveDemoSession,
} from '../data/demoStore'
import useDemoData from '../context/useDemoData'
import { getInitials, getUpcomingFriday } from '../utils/format'
import { getDateKey, getEmployeeResumptionDate } from '../utils/onboarding'
import AppShell from '../components/layout/AppShell'
import Modal from '../components/ui/Modal'
import WelcomePage from '../pages/WelcomePage'
import DashboardPage from '../pages/dashboards/DashboardPage'
import OnboardingCalendarPage from '../pages/OnboardingCalendarPage'

function createEmployeeJourneyTasks(employeeId) {
  return onboardingTaskTemplates.map((task) => ({
    ...task,
    id: `${employeeId}::${task.id}`,
    templateId: task.id,
    employeeId,
    status: 'Not Started',
    isCompleted: false,
    completedAt: null,
    notes: '',
  }))
}

function taskIsComplete(task) {
  return task.isCompleted || task.status === 'Completed'
}

export default function AppRoutes() {
  const [accountRegistry, setAccountRegistry] = useState({ accounts: [], warning: '' })
  const [registryLoaded, setRegistryLoaded] = useState(false)
  const registeredAccounts = accountRegistry.accounts
  const accounts = useMemo(() => [...registeredAccounts], [registeredAccounts])
  const [session, setSession] = useState(null)
  const [pendingAccountId, setPendingAccountId] = useState('')
  const [loginError, setLoginError] = useState('')
  const [sessionWarning, setSessionWarning] = useState('')
  const [logoutOpen, setLogoutOpen] = useState(false)
  const navigate = useNavigate()
  const { data, storageWarning, updateJourneyTasks, updateEmployeeCelebratedDays, updateBuddyAssignment, updateProvisioning, addProvisioning, clearProvisioning, assignEquipment, saveHodFeedback, saveEmployeeMessage, sendBuddyMessage, markBuddyMessagesRead, markEmployeeMessageRead, saveEmployeeMessageResponse, markEmployeeResponseRead, saveHodApproval, saveCheckinDraft, submitCheckin, updateCheckinReview, saveBuddyObservation, saveManagerReview, saveHandover: persistHandover, updateIdCard: persistIdCardUpdate, acknowledgeHandover: persistHandoverAcknowledgement, markTourSeen, resetDemoData } = useDemoData()
  useEffect(() => {
    let active = true
    try {
      const backupKey = 'gpi-onboarding-pre-reset-backup'
      if (!window.localStorage.getItem(backupKey)) {
        const keys = ['gpi-onboarding-registered-accounts', 'gpi-onboarding-account-credentials', 'gpi-onboarding-demo-data', 'gpi-onboarding-demo-session']
        const backup = Object.fromEntries(keys.map((key) => [key, window.localStorage.getItem(key)]))
        window.localStorage.setItem(backupKey, JSON.stringify({ createdAt: new Date().toISOString(), data: backup }))
      }
    } catch (error) {
      console.warn('Could not create the account reset backup.', error)
    }
    loadRegisteredAccounts().then((result) => {
      if (!active) return
      setAccountRegistry(result)
      setSession(restoreDemoSession(result.accounts))
      setRegistryLoaded(true)
    }).catch((error) => {
      console.error('Could not load registered demo accounts.', error)
      if (!active) return
      setAccountRegistry({ accounts: [], warning: 'Saved demo accounts could not be loaded from browser storage.' })
      setRegistryLoaded(true)
    })
    return () => { active = false }
  }, [])
  const account = accounts.find((item) => item.id === session?.userId)
  const assignedEmployeeIds = account
    ? Object.entries(data.buddyAssignments).filter(([, buddyId]) => buddyId === account.id).map(([employeeId]) => employeeId)
    : []
  const registeredEmployeeIds = new Set(
    accounts.filter((item) => item.roleId === 'employee').map((item) => item.employeeId),
  )
  const hodEmployeeIds = account?.roleId === 'hod'
    ? [...new Set([
      ...data.handovers
        .filter((record) => record.hodId === account.id && registeredEmployeeIds.has(record.employeeId))
        .map((record) => record.employeeId),
    ])]
    : []
  const user = account ? {
    ...account,
    employeeIds: account.roleId === 'buddy'
      ? assignedEmployeeIds
      : account.roleId === 'hod'
        ? hodEmployeeIds
        : account.employeeIds,
    employeeId: account.roleId === 'employee'
      ? account.employeeId || 'employee-nadia-owusu'
      : account.employeeId,
  } : null
  const roleTemplate = roles.find((item) => item.id === user?.roleId)
  const role = user && roleTemplate ? {
    ...roleTemplate,
    ...user,
    id: user.roleId,
    userId: user.id,
    name: user.name,
    initials: user.initials,
    department: user.department,
  } : null
  const activeAccountId = account?.id
  const activeAccountName = account?.name
  const activeAccountRoleId = account?.roleId
  const activeEmployeeId = account?.employeeId
  const sendBuddyMessageForUser = useCallback((employeeId, body) => {
    if (!activeAccountRoleId || !['employee', 'buddy'].includes(activeAccountRoleId)) return false
    const buddyId = data.buddyAssignments[employeeId]
    if (
      !buddyId ||
      (activeAccountRoleId === 'employee' && activeEmployeeId !== employeeId) ||
      (activeAccountRoleId === 'buddy' && activeAccountId !== buddyId)
    ) return false

    sendBuddyMessage({
      employeeId,
      buddyId,
      senderId: activeAccountRoleId === 'employee' ? activeEmployeeId : activeAccountId,
      senderRole: activeAccountRoleId,
      senderName: activeAccountName,
      body,
    })
    return true
  }, [activeAccountId, activeAccountName, activeAccountRoleId, activeEmployeeId, data.buddyAssignments, sendBuddyMessage])
  const markBuddyMessagesReadForUser = useCallback((employeeId, buddyId) => {
    if (
      !activeAccountRoleId ||
      !['employee', 'buddy'].includes(activeAccountRoleId) ||
      data.buddyAssignments[employeeId] !== buddyId ||
      (activeAccountRoleId === 'employee' && activeEmployeeId !== employeeId) ||
      (activeAccountRoleId === 'buddy' && activeAccountId !== buddyId)
    ) return

    markBuddyMessagesRead({
      employeeId,
      buddyId,
      readerId: activeAccountRoleId === 'employee' ? activeEmployeeId : activeAccountId,
      readerRole: activeAccountRoleId,
    })
  }, [activeAccountId, activeAccountRoleId, activeEmployeeId, data.buddyAssignments, markBuddyMessagesRead])

  function activateAccount(nextAccount, rememberMe) {
    const roleTemplate = roles.find((item) => item.id === nextAccount.roleId)
    if (!roleTemplate || !roleNavigation[nextAccount.roleId]) {
      return 'That demo account is not assigned to an available role.'
    }

    const warning = saveDemoSession(nextAccount.id, rememberMe)
    setSessionWarning(warning)
    setSession({ userId: nextAccount.id, rememberMe })
    setPendingAccountId('')
    setLoginError('')
    navigate(`/app/${roleNavigation[nextAccount.roleId][0].page}`, { replace: true })
    return ''
  }

  async function login(email, password, rememberMe) {
    const nextAccount = accounts.find((item) => item.email.toLowerCase() === email.trim().toLowerCase())
    if (!nextAccount) {
      setLoginError('Choose a saved account or enter the email address of a registered demo account.')
      return
    }
    const credentialMatches = await verifyRegisteredAccountPassword(nextAccount.id, password)
    if (!credentialMatches) {
      setLoginError('The password is incorrect for the selected account.')
      return
    }
    const error = activateAccount(nextAccount, rememberMe)
    if (error) setLoginError(error)
  }

  function switchAccount(userId) {
    const nextAccount = accounts.find((item) => item.id === userId)
    if (!nextAccount) return 'That demo account is no longer available.'
    clearDemoSession()
    setSession(null)
    setPendingAccountId(nextAccount.id)
    setLoginError('')
    navigate('/login', { replace: true })
    return ''
  }

  function selectAccountForLogin(userId) {
    if (!accounts.some((item) => item.id === userId)) return 'That demo account is no longer available.'
    setPendingAccountId(userId)
    setLoginError('')
    return ''
  }

  function getAccountDeletionBlocker(userId) {
    const target = registeredAccounts.find((item) => item.id === userId)
    if (!target) return 'Only locally registered accounts can be deleted here.'
    if (session?.userId === userId) return 'The signed-in account cannot delete itself. Switch to another account first.'
    return ''
  }

  function assignEmployeeHod(employeeId, hodId) {
    if (role?.id !== 'hr') return 'Only a CG HR Administrator can assign an HOD.'
    const employee = registeredAccounts.find((item) => item.roleId === 'employee' && item.employeeId === employeeId)
    if (!employee) return 'The registered employee account could not be found.'
    if (data.handovers.some((record) => record.employeeId === employeeId)) {
      return 'The HOD assignment cannot be changed after the employee has been handed over.'
    }
    const hod = registeredAccounts.find((item) => item.roleId === 'hod' && item.id === hodId)
    if (!hod) return 'Select a currently registered Head of Department account.'

    const nextRegisteredAccounts = registeredAccounts.map((item) =>
      item.id === employee.id ? { ...item, hodId: hod.id } : item,
    )
    const saveError = saveRegisteredAccounts(nextRegisteredAccounts)
    if (saveError) return saveError
    setAccountRegistry({ accounts: nextRegisteredAccounts, warning: '' })
    return ''
  }

  function deleteAccount(userId) {
    const blocker = getAccountDeletionBlocker(userId)
    if (blocker) return blocker
    const target = registeredAccounts.find((item) => item.id === userId)
    if (!target) return 'Only locally registered accounts can be deleted here.'
    const nextRegisteredAccounts = registeredAccounts
      .filter((item) => item.id !== userId)
      .map((item) => target.roleId === 'hod' && item.roleId === 'employee' && item.hodId === userId
        ? { ...item, hodId: '' }
        : item)
    const saveError = saveRegisteredAccounts(nextRegisteredAccounts)
    if (saveError) return saveError
    const credentialError = removeRegisteredAccountCredential(userId)
    if (credentialError) {
      const rollbackError = saveRegisteredAccounts(registeredAccounts)
      return rollbackError
        ? `${credentialError} The account registry could not be restored: ${rollbackError}`
        : credentialError
    }
    setAccountRegistry({ accounts: nextRegisteredAccounts, warning: '' })
    if (pendingAccountId === userId) setPendingAccountId('')

    const employeeIdsToUnassign = Object.entries(data.buddyAssignments || {})
      .filter(([employeeId, buddyId]) =>
        (target.roleId === 'employee' && employeeId === target.employeeId) ||
        (target.roleId === 'buddy' && buddyId === userId),
      )
      .map(([employeeId]) => employeeId)
    employeeIdsToUnassign.forEach((employeeId) => updateBuddyAssignment(employeeId, ''))

    if (target.roleId === 'employee' && target.employeeId) {
      updateJourneyTasks((current) => current.map((task) => task.employeeId === target.employeeId
        ? {
          ...task,
          employeeName: task.employeeName || target.name,
          employeeEmail: task.employeeEmail || target.email,
          employeeDepartment: task.employeeDepartment || target.department,
          employeeJobTitle: task.employeeJobTitle || target.jobTitle,
        }
        : task))
    }
    return ''
  }

  async function registerAccount(roleId, values) {
    const result = createRegisteredAccount(roleId, values, accounts)
    if (result.error) return result

    const credentialError = await saveRegisteredAccountCredential(result.account.id, result.password)
    if (credentialError) return { account: null, error: credentialError }
    const nextRegisteredAccounts = [...registeredAccounts, result.account]
    const saveError = saveRegisteredAccounts(nextRegisteredAccounts)
    if (saveError) {
      removeRegisteredAccountCredential(result.account.id)
      return { account: null, error: saveError }
    }

    setAccountRegistry({ accounts: nextRegisteredAccounts, warning: '' })
    if (roleId === 'employee') {
      updateJourneyTasks((current) => {
        if (current.some((task) => task.employeeId === result.account.employeeId)) return current
        return [...current, ...createEmployeeJourneyTasks(result.account.employeeId)]
      })
      addProvisioning(result.account)
    }

    return { account: result.account, error: '' }
  }

  function recordHandover(handover) {
    if (role?.id !== 'hr' || !user) return 'Only a CG HR Administrator can confirm an employee handover.'
    if (data.handovers.some((record) => record.employeeId === handover.employeeId)) {
      return 'This employee has already been handed over to an HOD.'
    }
    const employee = registeredAccounts.find((item) =>
      item.roleId === 'employee' && item.employeeId === handover.employeeId,
    )
    const hod = registeredAccounts.find((item) => item.roleId === 'hod' && item.id === handover.hodId)
    if (!employee || !hod || employee.hodId !== hod.id) {
      return 'Assign a registered HOD to this employee before confirming the handover.'
    }
    const employeeTasks = data.journeyTasks.filter((task) => task.employeeId === employee.employeeId)
    const hseTask = employeeTasks.find((task) =>
      task.id === HSE_INDUCTION_TASK_ID || task.templateId === HSE_INDUCTION_TASK_ID,
    )
    if (!hseTask || !taskIsComplete(hseTask)) {
      return 'Complete the employee’s mandatory HSE induction before handover.'
    }
    const hrRequirements = employeeTasks.filter((task) =>
      task.onboardingDay === 1 && (task.assignedTo || task.owner) === 'HR',
    )
    if (hrRequirements.length === 0 || !hrRequirements.every(taskIsComplete)) {
      return 'Complete all Day 1 HR onboarding requirements in the employee’s journey before handover.'
    }

    persistHandover({
      ...handover,
      id: `handover-${employee.employeeId}-${Date.now()}`,
      employeeName: employee.name,
      employeeDepartment: employee.department,
      employeeJobTitle: employee.jobTitle,
      employeeEmail: employee.email,
      employeeAccountId: employee.id,
      hodName: hod.name,
      hrName: user.name,
      hrEmail: user.email,
      acknowledged: false,
    })
    return ''
  }

  function updateIdCard(employeeId, patch) {
    if (role?.id !== 'it' || !user) return 'Only Admin / IT can update ID card processing.'
    const record = [...(data.idCards || []), ...(data.idCardHistory || [])]
      .find((item) => item.employeeId === employeeId)
    if (!record) return 'This employee does not have an ID card processing record.'
    const allowedFields = ['informationVerified', 'photographAvailable', 'status', 'reviewRequired']
    if (!patch || Object.keys(patch).some((field) => !allowedFields.includes(field))) {
      return 'The requested ID card update is not valid.'
    }
    if (['informationVerified', 'photographAvailable', 'reviewRequired'].some((field) =>
      Object.prototype.hasOwnProperty.call(patch, field) && typeof patch[field] !== 'boolean',
    )) {
      return 'ID card verification values must be confirmed or unconfirmed.'
    }
    const statuses = ['ID in Progress', 'Almost Ready', 'ID Ready', 'Assigned ID']
    if (Object.prototype.hasOwnProperty.call(patch, 'status') && !statuses.includes(patch.status)) {
      return 'Select a valid ID card processing status.'
    }

    if (patch.reviewRequired === false) {
      const activeHandoverExists = data.handovers.some((handover) =>
        handover.id === record.handoverId &&
        handover.employeeId === record.employeeId &&
        handover.status === 'HR Approved & Handed Over',
      )
      const reviewRequired = record.reviewRequired ||
        (!activeHandoverExists && record.reviewedHandoverId !== record.handoverId)
      if (!reviewRequired) return 'This ID card record does not need a handover review.'
      persistIdCardUpdate(employeeId, patch, { id: user.id, name: user.name })
      return ''
    }

    const requiredInformation = [
      record.employeeName,
      record.employeeId,
      record.employeeDepartment,
      record.designation,
    ].every((value) => typeof value === 'string' && value.trim())
    if (Object.prototype.hasOwnProperty.call(patch, 'informationVerified') ||
      Object.prototype.hasOwnProperty.call(patch, 'photographAvailable')) {
      if (record.status === 'ID Ready' || record.status === 'Assigned ID') {
        return 'Verification is locked after the ID is marked ready.'
      }
      if (Object.prototype.hasOwnProperty.call(patch, 'informationVerified') &&
        record.status === 'Almost Ready' && patch.informationVerified !== true) {
        return 'Employee information verification cannot be removed after the ID reaches Almost Ready.'
      }
      if (patch.informationVerified === true && !requiredInformation) {
        return 'Complete the required employee identity details before verifying them.'
      }
    }

    if (patch.status) {
      const currentIndex = statuses.indexOf(record.status)
      const nextIndex = statuses.indexOf(patch.status)
      if (nextIndex !== currentIndex + 1) {
        return 'ID card statuses must move forward one step at a time.'
      }
      const informationVerified = patch.informationVerified ?? record.informationVerified
      const photographAvailable = patch.photographAvailable ?? record.photographAvailable
      if (patch.status === 'Almost Ready' && (!requiredInformation || !informationVerified)) {
        return 'Verify all required employee information before moving the ID to Almost Ready.'
      }
      if (patch.status === 'ID Ready' && (!requiredInformation || !informationVerified || !photographAvailable)) {
        return 'Verify the employee information and confirm a photograph is available before marking the ID Ready.'
      }
      if (patch.status === 'Assigned ID' && record.status !== 'ID Ready') {
        return 'The ID must be marked ID Ready before it can be assigned.'
      }
    }

    persistIdCardUpdate(employeeId, patch, { id: user.id, name: user.name })
    return ''
  }

  function acknowledgeHandover(employeeId) {
    if (role?.id !== 'hod' || !user) return 'Only the assigned HOD can acknowledge this handover.'
    const handover = data.handovers.find((record) => record.employeeId === employeeId)
    if (!handover || handover.hodId !== user.id) return 'This handover is not assigned to the signed-in HOD.'
    persistHandoverAcknowledgement(employeeId, user.id)
    return ''
  }

  function endSession() {
    clearDemoSession()
    setSession(null)
    setLogoutOpen(false)
    setSessionWarning('')
    navigate('/login', { replace: true })
  }

  function submitEmployeeCheckin(answers, weekKey) {
    if (!user || user.roleId !== 'employee') return
    if (new Date().getDay() !== 5) return
    const alreadySubmitted = data.checkIns.some((item) =>
      item.employeeId === user.employeeId && item.weekKey === weekKey,
    )
    if (alreadySubmitted) return
    const submittedAt = new Date().toISOString()
    const employeeName = user.name
    submitCheckin({
      id: `${user.employeeId}-${weekKey}`,
      employeeId: user.employeeId,
      weekKey,
      weekLabel: getUpcomingFriday(new Date()),
      submittedAt,
      employeeName,
      initials: getInitials(employeeName),
      buddyId: data.buddyAssignments[user.employeeId] || '',
      hodId: user.hodId || '',
      answers,
      reviews: {
        buddy: { acknowledged: false, plan: '' },
        hod: { acknowledged: false, plan: '' },
      },
    })
  }

  function submitEmployeeMessage(details) {
    if (!user || user.roleId !== 'employee') return
    saveEmployeeMessage({
      employeeId: user.employeeId,
      employeeName: user.name,
      initials: getInitials(user.name),
      buddyId: data.buddyAssignments[user.employeeId] || '',
      hodId: user.hodId || '',
      subject: details.subject,
      message: details.message,
    })
  }

  const currentUserHome = role ? `/app/${roleNavigation[role.id][0].page}` : '/login'
  const currentStorageWarning = sessionWarning || storageWarning
  const sessionLoading = <main className="welcome-page" aria-busy="true"><p>Restoring your saved session…</p></main>

  return <>
    <Routes>
      <Route path="/" element={!registryLoaded ? sessionLoading : <Navigate to={session && role ? currentUserHome : '/login'} replace />} />
      <Route path="/login" element={session && role
        ? <Navigate to={currentUserHome} replace />
        : !registryLoaded
        ? <main className="welcome-page" aria-busy="true"><p>Loading saved accounts…</p></main>
        : <WelcomePage
          accounts={accounts}
        selectedAccount={accounts.find((item) => item.id === pendingAccountId) || null}
          accountStorageWarning={accountRegistry.warning}
          onRegisterAccount={registerAccount}
        onSelectAccount={selectAccountForLogin}
          onLogin={login}
          onClearLoginError={() => setLoginError('')}
          loginError={loginError}
          onDeleteAccount={deleteAccount}
          getAccountDeletionBlocker={getAccountDeletionBlocker}
        />} />
      <Route path="/app" element={!registryLoaded
        ? sessionLoading
        : session && role
          ? <Navigate to={currentUserHome} replace />
          : <Navigate to="/login" replace />} />
      <Route path="/app/:page" element={!registryLoaded
        ? sessionLoading
        : session && role
          ? <Workspace
          user={user}
          role={role}
          data={data}
          storageWarning={currentStorageWarning}
          onExit={() => setLogoutOpen(true)}
          resetDemoData={resetDemoData}
          updateJourneyTasks={updateJourneyTasks}
          updateBuddyAssignment={updateBuddyAssignment}
          updateEmployeeCelebratedDays={updateEmployeeCelebratedDays}
          updateProvisioning={updateProvisioning}
          saveCheckinDraft={saveCheckinDraft}
          submitEmployeeCheckin={submitEmployeeCheckin}
          updateCheckinReview={updateCheckinReview}
          saveBuddyObservation={saveBuddyObservation}
          saveManagerReview={saveManagerReview}
          saveHandover={recordHandover}
          updateIdCard={updateIdCard}
          assignEmployeeHod={assignEmployeeHod}
          acknowledgeHandover={acknowledgeHandover}
          addProvisioning={addProvisioning}
          clearProvisioning={clearProvisioning}
          assignEquipment={assignEquipment}
          saveHodFeedback={saveHodFeedback}
          saveEmployeeMessage={saveEmployeeMessage}
          sendBuddyMessage={sendBuddyMessageForUser}
          markBuddyMessagesRead={markBuddyMessagesReadForUser}
          markEmployeeMessageRead={markEmployeeMessageRead}
          saveEmployeeMessageResponse={saveEmployeeMessageResponse}
          markEmployeeResponseRead={markEmployeeResponseRead}
          submitEmployeeMessage={submitEmployeeMessage}
          saveHodApproval={saveHodApproval}
          markTourSeen={markTourSeen}
          onSwitchAccount={switchAccount}
          onRegisterAccount={registerAccount}
          onDeleteAccount={deleteAccount}
          getAccountDeletionBlocker={getAccountDeletionBlocker}
          accounts={accounts}
          accountStorageWarning={accountRegistry.warning}
        />
          : <Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to={session ? currentUserHome : '/login'} replace />} />
    </Routes>
    <Modal open={logoutOpen} onOpenChange={setLogoutOpen} title="Sign out of the demo?" description="Your saved onboarding progress, reports and workflow updates will stay on this device.">
      <div className="modal-actions logout-confirm-actions">
        <button type="button" className="secondary-button" onClick={() => setLogoutOpen(false)}>Stay signed in</button>
        <button type="button" className="primary-button" onClick={endSession}>Sign out</button>
      </div>
    </Modal>
  </>
}

function Workspace({
  user,
  role,
  data,
  storageWarning,
  onExit,
  resetDemoData: resetDemoDataState,
  updateJourneyTasks,
  updateBuddyAssignment,
  updateEmployeeCelebratedDays,
  updateProvisioning,
  saveCheckinDraft,
  submitEmployeeCheckin,
  updateCheckinReview,
  saveBuddyObservation,
  saveManagerReview,
  saveHandover,
  updateIdCard,
  assignEmployeeHod,
  acknowledgeHandover,
  clearProvisioning,
  assignEquipment,
  saveHodFeedback,
  markEmployeeMessageRead,
  saveEmployeeMessageResponse,
  markEmployeeResponseRead,
  submitEmployeeMessage,
  sendBuddyMessage,
  markBuddyMessagesRead,
  saveHodApproval,
  markTourSeen,
  onSwitchAccount,
  onRegisterAccount,
  onDeleteAccount,
  getAccountDeletionBlocker,
  accounts,
  accountStorageWarning,
}) {
  const { page = 'overview' } = useParams()
  const navigate = useNavigate()
  const allowedPages = roleNavigation[role.id].map((item) => item.page)
  const journeyPage = page === 'onboarding-journey' || page === 'onboarding-calendar'
  const canonicalPage = page === 'onboarding-calendar' ? 'onboarding-journey' : page
  const isAllowed = journeyPage
    ? role.id === 'employee'
    : allowedPages.includes(canonicalPage)
  const assignedEmployeeIds = role.id === 'buddy' ? user.employeeIds || [] : []
  const journeyTasks = data.journeyTasks.filter((task) => {
    if (role.id === 'employee') return !task.employeeId || task.employeeId === user.employeeId
    if (role.id === 'buddy') return Boolean(task.employeeId && assignedEmployeeIds.includes(task.employeeId))
    if (role.id === 'hod') return Boolean(task.employeeId && (role.employeeIds || []).includes(task.employeeId))
    return true
  }).map((task) => {
    if (role.id !== 'employee') return task
    const resumptionDate = getEmployeeResumptionDate(user)
    const taskDate = new Date(`${resumptionDate}T12:00:00`)
    taskDate.setDate(taskDate.getDate() + task.onboardingDay - 1)
    return { ...task, scheduledDate: getDateKey(taskDate) }
  })
  const resumptionDate = role.id === 'employee' ? getEmployeeResumptionDate(user) : onboardingStartDate
  const employeeId = user.employeeId || user.employeeIds?.[0]
  const feedbackSubmissions = data.checkIns.filter((item) => {
    if (role.id === 'hr') return true
    if (role.id === 'buddy') return assignedEmployeeIds.includes(item.employeeId)
    return (employeeId && item.employeeId === employeeId) || (user.employeeIds || []).includes(item.employeeId)
  })
  const visibleEmployeeIds = role.id === 'employee' ? [user.employeeId] : assignedEmployeeIds
  const buddyObservations = role.id === 'buddy' || role.id === 'employee'
    ? data.buddyObservations.filter((item) => visibleEmployeeIds.includes(item.employeeId))
    : data.buddyObservations
  const managerReviews = role.id === 'buddy' || role.id === 'employee'
    ? data.managerReviews.filter((item) => visibleEmployeeIds.includes(item.employeeId))
    : data.managerReviews
  const visibleBuddyMessages = (data.buddyMessages || []).filter((item) =>
    role.id === 'employee'
      ? item.employeeId === user.employeeId && item.buddyId === data.buddyAssignments[user.employeeId]
      : role.id === 'buddy' &&
        assignedEmployeeIds.includes(item.employeeId) &&
        item.buddyId === user.id &&
        data.buddyAssignments[item.employeeId] === user.id,
  )
  const buddyMessageEmployees = accounts.filter((item) =>
    item.roleId === 'employee' &&
    (role.id === 'employee' ? item.employeeId === user.employeeId : assignedEmployeeIds.includes(item.employeeId)),
  )
  const assignedBuddy = role.id === 'employee'
    ? accounts.find((item) => item.roleId === 'buddy' && item.id === data.buddyAssignments[user.employeeId]) || null
    : null
  const buddyMessageReaderId = role.id === 'employee' ? user.employeeId : role.id === 'buddy' ? user.id : ''
  const unreadBuddyMessages = visibleBuddyMessages.filter((item) =>
    item.senderId !== buddyMessageReaderId && !item.readAt,
  ).length

  if (!isAllowed) return <Navigate to={`/app/${roleNavigation[role.id][0].page}`} replace />
  if (page === 'onboarding-calendar') return <Navigate to="/app/onboarding-journey" replace />

  function updateVisibleJourneyTasks(updater) {
    const visibleTaskIds = new Set(journeyTasks.map((task) => task.id))
    updateJourneyTasks((current) => {
      const currentVisibleTasks = current.filter((task) => visibleTaskIds.has(task.id))
      const nextVisibleTasks = typeof updater === 'function' ? updater(currentVisibleTasks) : updater
      return [...current.filter((task) => !visibleTaskIds.has(task.id)), ...nextVisibleTasks]
    })
  }

  function resetAllDemoData() {
    resetDemoDataState()
    updateJourneyTasks((current) => {
      const currentEmployeeIds = new Set(current.map((task) => task.employeeId))
      const extraTasks = accounts
        .filter((account) => account.roleId === 'employee' && !currentEmployeeIds.has(account.employeeId))
        .flatMap((account) => createEmployeeJourneyTasks(account.employeeId))
      return [...current, ...extraTasks]
    })
  }

  return <AppShell
    role={role}
    accounts={accounts.map((account) => {
      const accountRole = roles.find((item) => item.id === account.roleId)
      return {
        id: account.id,
        name: account.name,
        initials: account.initials,
        color: account.color,
        email: account.email,
        department: account.department,
        jobTitle: account.jobTitle,
        designation: account.designation,
        role: account.role,
        employeeId: account.employeeId,
        hodId: account.hodId,
        registeredAt: account.registeredAt,
        startDate: account.startDate,
        resumptionDate: account.resumptionDate,
        roleId: account.roleId,
        roleLabel: accountRole?.label || 'Demo account',
        roleShort: accountRole?.short || 'Demo account',
      }
    })}
    onSwitchAccount={onSwitchAccount}
    onRegisterAccount={onRegisterAccount}
    onDeleteAccount={onDeleteAccount}
    getAccountDeletionBlocker={getAccountDeletionBlocker}
    accountStorageWarning={accountStorageWarning}
    onExit={onExit}
    storageWarning={storageWarning}
    guidedTourSeen={data.guidedToursSeen.includes(user.id)}
    buddyNotifications={data.buddyNotifications || []}
    unreadEmployeeFeedback={(data.employeeMessages || []).filter((item) => item.hodId === user.id && !item.read).length}
    unreadHodResponses={role.id === 'employee'
      ? (data.employeeMessages || []).filter((item) => item.employeeId === user.employeeId && item.response && !item.employeeResponseRead).length
      : 0}
    unreadBuddyMessages={unreadBuddyMessages}
    onMarkTourSeen={() => markTourSeen(user.id)}
    page={canonicalPage}
    onPageChange={(nextPage) => navigate(`/app/${nextPage}`)}
  >
    {journeyPage
      ? <OnboardingCalendarPage
        role={role}
        resumptionDate={resumptionDate}
        tasks={journeyTasks}
        setTasks={updateVisibleJourneyTasks}
        celebratedDays={data.employeeCelebratedDays?.[user.employeeId] || []}
        setCelebratedDays={(updater) => updateEmployeeCelebratedDays(user.employeeId, updater)}
        assignedBuddyId={data.buddyAssignments[user.employeeId] || ''}
        availableBuddies={accounts.filter((item) => item.roleId === 'buddy')}
        guidedTourSeen={data.guidedToursSeen.includes(user.id)}
        onMessageBuddy={() => navigate('/app/buddy-messages')}
        unreadBuddyMessages={unreadBuddyMessages}
        onAssignBuddy={(buddyId) => updateBuddyAssignment(user.employeeId, buddyId, {
          name: user.name,
          department: user.department,
          jobTitle: user.jobTitle,
        })}
        checkinSubmissions={feedbackSubmissions}
        checkinDrafts={data.checkinDrafts}
        onSaveCheckinDraft={saveCheckinDraft}
        onSubmitCheckin={submitEmployeeCheckin}
        buddyObservations={buddyObservations}
        managerReviews={managerReviews}
        hodFeedback={(data.hodFeedback || []).filter((item) => item.employeeId === user.employeeId)}
      />
      : <DashboardPage
        role={role}
        page={canonicalPage}
        accounts={accounts}
        feedbackSubmissions={feedbackSubmissions}
        onAcknowledgeFeedback={(id, reviewer) => updateCheckinReview(id, reviewer, { acknowledged: true })}
        onSaveFollowupPlan={(id, reviewer, plan) => updateCheckinReview(id, reviewer, { plan })}
        onboardingTasks={journeyTasks}
        provisioning={data.provisioning}
        provisioningHistory={data.provisioningHistory || []}
        onUpdateProvisioning={updateProvisioning}
        idCards={data.idCards || []}
        idCardHistory={data.idCardHistory || []}
        onUpdateIdCard={updateIdCard}
        onClearProvisioning={clearProvisioning}
        buddyObservations={buddyObservations}
        onSaveBuddyObservation={saveBuddyObservation}
        managerReviews={managerReviews}
        onSaveManagerReview={saveManagerReview}
        handovers={data.handovers}
        onSaveHandover={saveHandover}
        onAssignEmployeeHod={assignEmployeeHod}
        onAcknowledgeHandover={acknowledgeHandover}
        onAssignEquipment={assignEquipment}
        onSaveHodFeedback={saveHodFeedback}
        onSaveHodApproval={saveHodApproval}
        hodFeedback={data.hodFeedback || []}
        hodApprovals={data.hodApprovals || []}
        employeeMessages={data.employeeMessages || []}
        buddyMessages={visibleBuddyMessages}
        buddyMessageEmployees={buddyMessageEmployees}
        assignedBuddy={assignedBuddy}
        onSendBuddyMessage={sendBuddyMessage}
        onMarkBuddyMessagesRead={markBuddyMessagesRead}
        onSubmitEmployeeMessage={submitEmployeeMessage}
        buddyNotifications={data.buddyNotifications || []}
        onMarkEmployeeMessageRead={markEmployeeMessageRead}
        onSaveEmployeeMessageResponse={saveEmployeeMessageResponse}
        onMarkEmployeeResponseRead={markEmployeeResponseRead}
        onResetDemoData={resetAllDemoData}
        onMarkTourSeen={() => markTourSeen(user.id)}
        guidedTourSeen={data.guidedToursSeen.includes(user.id)}
      />}
  </AppShell>
}
