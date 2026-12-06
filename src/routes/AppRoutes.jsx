import { useEffect, useMemo, useState } from 'react'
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
import { onboardingStartDate, onboardingTasks as onboardingTaskTemplates } from '../data/onboardingMockData'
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
  const { data, storageWarning, updateJourneyTasks, updateEmployeeCelebratedDays, updateBuddyAssignment, updateProvisioning, addProvisioning, clearProvisioning, assignEquipment, saveHodFeedback, saveEmployeeMessage, markEmployeeMessageRead, saveEmployeeMessageResponse, markEmployeeResponseRead, saveHodApproval, saveCheckinDraft, submitCheckin, updateCheckinReview, saveBuddyObservation, saveManagerReview, saveHandover: persistHandover, markTourSeen, resetDemoData } = useDemoData()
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
  const hodEmployeeIds = account?.roleId === 'hod'
    ? [...new Set([
      ...(account.employeeIds || []),
      ...accounts.filter((item) => item.roleId === 'employee' && item.hodId === account.id).map((item) => item.employeeId),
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
    if (data.handovers.some((record) => record.employeeId === handover.employeeId)) {
      return 'This employee has already been handed over to an HOD.'
    }
    persistHandover(handover)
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
          addProvisioning={addProvisioning}
          clearProvisioning={clearProvisioning}
          assignEquipment={assignEquipment}
          saveHodFeedback={saveHodFeedback}
          saveEmployeeMessage={saveEmployeeMessage}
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
  clearProvisioning,
  assignEquipment,
  saveHodFeedback,
  markEmployeeMessageRead,
  saveEmployeeMessageResponse,
  markEmployeeResponseRead,
  submitEmployeeMessage,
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
        onClearProvisioning={clearProvisioning}
        buddyObservations={buddyObservations}
        onSaveBuddyObservation={saveBuddyObservation}
        managerReviews={managerReviews}
        onSaveManagerReview={saveManagerReview}
        handovers={data.handovers}
        onSaveHandover={saveHandover}
        onAssignEquipment={assignEquipment}
        onSaveHodFeedback={saveHodFeedback}
        onSaveHodApproval={saveHodApproval}
        hodFeedback={data.hodFeedback || []}
        hodApprovals={data.hodApprovals || []}
        employeeMessages={data.employeeMessages || []}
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
