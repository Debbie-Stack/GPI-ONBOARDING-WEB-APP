
export const DEMO_DATA_STORAGE_KEY = 'gpi-onboarding-demo-data'
export const DEMO_DATA_SCHEMA_VERSION = 12
const LEGACY_DEMO_DATA_SCHEMA_VERSION = 3
const ROLE_ACCESS_DEMO_DATA_SCHEMA_VERSION = 4
const BUDDY_ASSIGNMENT_DEMO_DATA_SCHEMA_VERSION = 5
const PROVISIONING_HISTORY_BASE_SCHEMA_VERSION = 6
const PROVISIONING_HISTORY_DEMO_DATA_SCHEMA_VERSION = 7
const BUDDY_NOTIFICATION_DEMO_DATA_SCHEMA_VERSION = 8
const EMPLOYEE_CELEBRATION_DEMO_DATA_SCHEMA_VERSION = 9
const PREVIOUS_DEMO_DATA_SCHEMA_VERSION = 10
const PREVIOUS_ID_CARD_SCHEMA_VERSION = 11
const SESSION_STORAGE_KEY = 'gpi-onboarding-demo-session'
const SESSION_SCHEMA_VERSION = 1


export function createDefaultDemoData() {
  return {
    schemaVersion: DEMO_DATA_SCHEMA_VERSION,
    journeyTasks: [],
    celebratedDays: [],
    employeeCelebratedDays: {},
    buddyAssignments: {},
    handovers: [],
    checkIns: [],
    checkinDrafts: {},
    provisioning: [],
    provisioningHistory: [],
    idCards: [],
    idCardHistory: [],
    hodFeedback: [],
    hodApprovals: [],
    buddyObservations: [],
    managerReviews: [],
    guidedToursSeen: [],
    buddyNotifications: [],
    employeeMessages: [],
    buddyMessages: [],
  }
}

function isValidBuddyId(userId) {
  return typeof userId === 'string' && Boolean(userId.trim())
}

function isValidDemoData(value) {
  const isLegacyBuddySchema = value?.schemaVersion === LEGACY_DEMO_DATA_SCHEMA_VERSION
  const isRoleAccessSchema = value?.schemaVersion === ROLE_ACCESS_DEMO_DATA_SCHEMA_VERSION
  const isBuddyAssignmentSchema = value?.schemaVersion === BUDDY_ASSIGNMENT_DEMO_DATA_SCHEMA_VERSION
  const isExistingWorkflowSchema = [
    PROVISIONING_HISTORY_BASE_SCHEMA_VERSION,
    PROVISIONING_HISTORY_DEMO_DATA_SCHEMA_VERSION,
    BUDDY_NOTIFICATION_DEMO_DATA_SCHEMA_VERSION,
    EMPLOYEE_CELEBRATION_DEMO_DATA_SCHEMA_VERSION,
    PREVIOUS_DEMO_DATA_SCHEMA_VERSION,
    PREVIOUS_ID_CARD_SCHEMA_VERSION,
  ].includes(value?.schemaVersion)
  const isLegacySchema = isLegacyBuddySchema || isRoleAccessSchema || isBuddyAssignmentSchema || isExistingWorkflowSchema
  const taskStatuses = ['Not Started', 'In Progress', 'Completed', 'Overdue', 'Pending Review']
  const readinessStatuses = ['Pending', 'In progress', 'Ready']
  const idCardStatuses = ['ID in Progress', 'Almost Ready', 'ID Ready', 'Assigned ID']
  const isValidIdCardRecord = (record) => Boolean(
    record &&
    typeof record.id === 'string' &&
    typeof record.employeeId === 'string' &&
    typeof record.employeeName === 'string' &&
    typeof record.employeeDepartment === 'string' &&
    typeof record.designation === 'string' &&
    typeof record.employeeEmail === 'string' &&
    typeof record.handoverId === 'string' &&
    typeof record.handedOverAt === 'string' &&
    idCardStatuses.includes(record.status) &&
    typeof record.informationVerified === 'boolean' &&
    typeof record.photographAvailable === 'boolean' &&
    typeof record.reviewRequired === 'boolean' &&
    typeof record.createdAt === 'string' &&
    typeof record.updatedAt === 'string' &&
    (record.assignedAt === null || typeof record.assignedAt === 'string') &&
    ['reviewedAt', 'reviewedByUserId', 'reviewedByName', 'reviewedHandoverId']
      .every((key) => record[key] === undefined || typeof record[key] === 'string') &&
    Array.isArray(record.history) &&
    record.history.every((event) => event &&
      typeof event.action === 'string' &&
      typeof event.changedAt === 'string' &&
      (event.changedByUserId === null || typeof event.changedByUserId === 'string') &&
      (event.changedByName === null || typeof event.changedByName === 'string'))
  )
  const reviewIsValid = (review) => Boolean(
    review &&
    typeof review.acknowledged === 'boolean' &&
    typeof review.plan === 'string',
  )
  return Boolean(
    value &&
    (value.schemaVersion === DEMO_DATA_SCHEMA_VERSION || isLegacySchema) &&
    (isLegacyBuddySchema || isRoleAccessSchema
      ? value.userAccess && typeof value.userAccess === 'object' && !Array.isArray(value.userAccess)
      : !Object.hasOwn(value, 'userAccess')) &&
    (value.schemaVersion === DEMO_DATA_SCHEMA_VERSION || isExistingWorkflowSchema
      ? !Object.hasOwn(value, 'employeeChecklist')
      : Array.isArray(value.employeeChecklist) &&
        value.employeeChecklist.every((task) => task && typeof task.id === 'string' && typeof task.title === 'string' && typeof task.done === 'boolean')) &&
    Array.isArray(value.journeyTasks) &&
    value.journeyTasks.every((task) => task &&
      typeof task.id === 'string' &&
      typeof task.title === 'string' &&
      Number.isInteger(task.onboardingDay) &&
      task.onboardingDay >= 1 &&
      task.onboardingDay <= 90 &&
      taskStatuses.includes(task.status) &&
      typeof task.isCompleted === 'boolean') &&
    Array.isArray(value.celebratedDays) &&
    value.celebratedDays.every((day) => Number.isInteger(day) && day >= 1 && day <= 90) &&
    (value.schemaVersion !== DEMO_DATA_SCHEMA_VERSION || (
      value.employeeCelebratedDays &&
      typeof value.employeeCelebratedDays === 'object' &&
      !Array.isArray(value.employeeCelebratedDays) &&
      Object.entries(value.employeeCelebratedDays).every(([employeeId, days]) =>
        Boolean(employeeId) &&
        Array.isArray(days) &&
        days.every((day) => Number.isInteger(day) && day >= 1 && day <= 90),
      )
    )) &&
    (isLegacyBuddySchema || (
      value.buddyAssignments &&
      typeof value.buddyAssignments === 'object' &&
      !Array.isArray(value.buddyAssignments) &&
      Object.entries(value.buddyAssignments).every(([employeeId, buddyId]) =>
        Boolean(employeeId) && typeof buddyId === 'string' && Boolean(buddyId),
      )
    )) &&
    Array.isArray(value.checkIns) &&
    value.checkIns.every((item) => item &&
      typeof item.id === 'string' &&
      typeof item.employeeId === 'string' &&
      typeof item.weekKey === 'string' &&
      item.answers &&
      typeof item.answers === 'object' &&
      item.reviews &&
      reviewIsValid(item.reviews.buddy) &&
      reviewIsValid(item.reviews.hod)) &&
    value.checkinDrafts &&
    typeof value.checkinDrafts === 'object' &&
    !Array.isArray(value.checkinDrafts) &&
    Array.isArray(value.provisioning) &&
    value.provisioning.every((item) => item &&
      typeof item.id === 'string' &&
      typeof item.employeeId === 'string' &&
      readinessStatuses.includes(item.laptopStatus) &&
      readinessStatuses.includes(item.emailStatus) &&
      readinessStatuses.includes(item.accessStatus)) &&
    (value.schemaVersion !== DEMO_DATA_SCHEMA_VERSION || (
      Array.isArray(value.idCards) &&
      value.idCards.every(isValidIdCardRecord) &&
      Array.isArray(value.idCardHistory) &&
      value.idCardHistory.every(isValidIdCardRecord) &&
      new Set([...value.idCards, ...value.idCardHistory].map((record) => record.employeeId)).size ===
        value.idCards.length + value.idCardHistory.length
    )) &&
    (value.schemaVersion === DEMO_DATA_SCHEMA_VERSION || value.schemaVersion === PROVISIONING_HISTORY_DEMO_DATA_SCHEMA_VERSION
      ? Array.isArray(value.provisioningHistory) &&
        value.provisioningHistory.every((item) => item &&
          typeof item.id === 'string' &&
          typeof item.employeeId === 'string' &&
          typeof item.handedOverAt === 'string')
      : true) &&
    (value.schemaVersion === DEMO_DATA_SCHEMA_VERSION
      ? Array.isArray(value.hodFeedback) &&
        value.hodFeedback.every((item) => item && typeof item.id === 'string' && typeof item.employeeId === 'string') &&
        Array.isArray(value.hodApprovals) &&
        value.hodApprovals.every((item) => item && typeof item.id === 'string' && typeof item.employeeId === 'string')
      : true) &&
    (value.schemaVersion !== DEMO_DATA_SCHEMA_VERSION || (
      Array.isArray(value.buddyMessages) &&
      value.buddyMessages.every((item) => item &&
        typeof item.id === 'string' &&
        typeof item.employeeId === 'string' &&
        typeof item.buddyId === 'string' &&
        typeof item.senderId === 'string' &&
        ['employee', 'buddy'].includes(item.senderRole) &&
        typeof item.senderName === 'string' &&
        typeof item.body === 'string' &&
        typeof item.sentAt === 'string' &&
        (item.readAt === null || typeof item.readAt === 'string'))
    )) &&
    (value.schemaVersion === DEMO_DATA_SCHEMA_VERSION || isExistingWorkflowSchema
      ? !Object.hasOwn(value, 'hrReadiness')
      : value.hrReadiness &&
        typeof value.hrReadiness === 'object' &&
        !Array.isArray(value.hrReadiness) &&
        Object.values(value.hrReadiness).every((record) => record &&
          ['documents', 'clearance', 'hse', 'handover'].every((key) => ['Pending', 'In progress', 'Completed'].includes(record[key])) &&
          (isLegacyBuddySchema
            ? record.buddyId === undefined || typeof record.buddyId === 'string'
            : !Object.hasOwn(record, 'buddyId')))) &&
    Array.isArray(value.buddyObservations) &&
    value.buddyObservations.every((item) => item && typeof item.id === 'string' && typeof item.note === 'string') &&
    Array.isArray(value.managerReviews) &&
    value.managerReviews.every((item) => item && typeof item.id === 'string' && typeof item.notes === 'string') &&
    Array.isArray(value.guidedToursSeen) &&
    value.guidedToursSeen.every((userId) => typeof userId === 'string') &&
    (value.schemaVersion !== DEMO_DATA_SCHEMA_VERSION || (
      Array.isArray(value.handovers) &&
      value.handovers.every((record) => record &&
        typeof record.employeeId === 'string' &&
        (record.hodId === null || typeof record.hodId === 'string') &&
        typeof record.hrUserId === 'string' &&
        ['HR Approved & Handed Over', 'Cancelled', 'Reversed'].includes(record.status) &&
        typeof record.handedOverAt === 'string' &&
        (record.acknowledged === undefined || typeof record.acknowledged === 'boolean') &&
        ['id', 'employeeName', 'employeeDepartment', 'employeeJobTitle', 'employeeEmail', 'employeeAccountId', 'hodName', 'hrName', 'hrEmail', 'acknowledgedAt', 'acknowledgedByHodId']
          .every((key) => record[key] === undefined || typeof record[key] === 'string')) &&
      new Set(value.handovers.map((record) => record.employeeId)).size === value.handovers.length
    ))
  )
}

function migrateLegacyDemoData(value) {
  if (value.schemaVersion === PREVIOUS_DEMO_DATA_SCHEMA_VERSION) {
    return {
      ...value,
      schemaVersion: DEMO_DATA_SCHEMA_VERSION,
      buddyMessages: Array.isArray(value.buddyMessages) ? value.buddyMessages : [],
      idCards: [],
      idCardHistory: [],
    }
  }

  if (value.schemaVersion === PREVIOUS_ID_CARD_SCHEMA_VERSION) {
    return {
      ...value,
      schemaVersion: DEMO_DATA_SCHEMA_VERSION,
      idCards: [],
      idCardHistory: [],
    }
  }

  if (value.schemaVersion === EMPLOYEE_CELEBRATION_DEMO_DATA_SCHEMA_VERSION) {
    return {
      ...value,
      schemaVersion: DEMO_DATA_SCHEMA_VERSION,
      employeeCelebratedDays: {},
      buddyMessages: Array.isArray(value.buddyMessages) ? value.buddyMessages : [],
      idCards: [],
      idCardHistory: [],
    }
  }

  if ([PROVISIONING_HISTORY_BASE_SCHEMA_VERSION, PROVISIONING_HISTORY_DEMO_DATA_SCHEMA_VERSION, BUDDY_NOTIFICATION_DEMO_DATA_SCHEMA_VERSION].includes(value.schemaVersion)) {
    return {
      ...value,
      schemaVersion: DEMO_DATA_SCHEMA_VERSION,
      employeeCelebratedDays: {},
      handovers: Array.isArray(value.handovers) ? value.handovers : [],
      provisioningHistory: Array.isArray(value.provisioningHistory) ? value.provisioningHistory : [],
      hodFeedback: Array.isArray(value.hodFeedback) ? value.hodFeedback : [],
      hodApprovals: Array.isArray(value.hodApprovals) ? value.hodApprovals : [],
      buddyNotifications: Array.isArray(value.buddyNotifications) ? value.buddyNotifications : [],
      employeeMessages: Array.isArray(value.employeeMessages) ? value.employeeMessages : [],
      buddyMessages: Array.isArray(value.buddyMessages) ? value.buddyMessages : [],
      idCards: [],
      idCardHistory: [],
    }
  }
  const legacyBuddyAssignments = value.schemaVersion === LEGACY_DEMO_DATA_SCHEMA_VERSION
    ? Object.fromEntries(
      Object.entries(value.hrReadiness)
        .filter(([, record]) => isValidBuddyId(record.buddyId))
        .map(([employeeId, record]) => [employeeId, record.buddyId]),
    )
    : value.buddyAssignments
  const buddyAssignments = Object.fromEntries(
    Object.entries(legacyBuddyAssignments).filter(([employeeId, buddyId]) =>
      Boolean(employeeId) && isValidBuddyId(buddyId),
    ),
  )
  const { userAccess: _userAccess, hrReadiness: _hrReadiness, employeeChecklist: _employeeChecklist, ...data } = value
  const journeyTasks = [...value.journeyTasks].filter((task) => Boolean(task.employeeId))
  return {
    ...data,
    schemaVersion: DEMO_DATA_SCHEMA_VERSION,
    buddyAssignments,
    journeyTasks,
    employeeCelebratedDays: {},
    handovers: [],
    provisioningHistory: [],
    idCards: [],
    idCardHistory: [],
    hodFeedback: [],
    hodApprovals: [],
    guidedToursSeen: value.guidedToursSeen.filter((userId) => typeof userId === 'string' && Boolean(userId)),
    buddyMessages: Array.isArray(value.buddyMessages) ? value.buddyMessages : [],
  }
}

function discardStoredData() {
  try {
    window.localStorage.removeItem(DEMO_DATA_STORAGE_KEY)
  } catch (error) {
    console.warn('Could not clear invalid GPI demo data from browser storage.', error)
  }
}

export function loadDemoData() {
  try {
    const raw = window.localStorage.getItem(DEMO_DATA_STORAGE_KEY)
    if (!raw) return { data: createDefaultDemoData(), warning: '' }

    let parsed
    try {
      parsed = JSON.parse(raw)
    } catch (error) {
      console.warn('Stored GPI demo data was malformed; using fresh demo defaults.', error)
      discardStoredData()
      return { data: createDefaultDemoData(), warning: 'Saved demo data was unreadable. Fresh sample data has been loaded.' }
    }

    let data = parsed?.schemaVersion !== DEMO_DATA_SCHEMA_VERSION && isValidDemoData(parsed)
      ? migrateLegacyDemoData(parsed)
      : parsed

    const seededEmployeeIds = new Set([
      'employee-nadia-owusu',
      'employee-kofi-addo',
      'employee-esi-nyarko',
      'employee-samuel-tetteh',
      'employee-abena-frimpong',
    ])
    if (data && typeof data === 'object') {
      data = {
        ...data,
        journeyTasks: Array.isArray(data.journeyTasks)
          ? data.journeyTasks.filter((item) => !seededEmployeeIds.has(item.employeeId))
          : [],
        checkIns: Array.isArray(data.checkIns)
          ? data.checkIns.filter((item) => !seededEmployeeIds.has(item.employeeId))
          : [],
        provisioning: Array.isArray(data.provisioning)
          ? data.provisioning.filter((item) => !seededEmployeeIds.has(item.employeeId))
          : [],
        provisioningHistory: Array.isArray(data.provisioningHistory)
          ? data.provisioningHistory.filter((item) => !seededEmployeeIds.has(item.employeeId))
          : [],
        idCards: Array.isArray(data.idCards)
          ? data.idCards.filter((item) => !seededEmployeeIds.has(item.employeeId))
          : [],
        idCardHistory: Array.isArray(data.idCardHistory)
          ? data.idCardHistory.filter((item) => !seededEmployeeIds.has(item.employeeId))
          : [],
        buddyAssignments: Object.fromEntries(
          Object.entries(data.buddyAssignments || {}).filter(([employeeId]) => !seededEmployeeIds.has(employeeId)),
        ),
        hodFeedback: Array.isArray(data.hodFeedback)
          ? data.hodFeedback.filter((item) => !seededEmployeeIds.has(item.employeeId))
          : [],
        hodApprovals: Array.isArray(data.hodApprovals)
          ? data.hodApprovals.filter((item) => !seededEmployeeIds.has(item.employeeId))
          : [],
        buddyObservations: Array.isArray(data.buddyObservations)
          ? data.buddyObservations.filter((item) => !seededEmployeeIds.has(item.employeeId))
          : [],
        managerReviews: Array.isArray(data.managerReviews)
          ? data.managerReviews.filter((item) => !seededEmployeeIds.has(item.employeeId))
          : [],
        handovers: Array.isArray(data.handovers)
          ? data.handovers.filter((item) => !seededEmployeeIds.has(item.employeeId))
          : [],
        employeeMessages: Array.isArray(data.employeeMessages)
          ? data.employeeMessages.filter((item) => !seededEmployeeIds.has(item.employeeId))
          : [],
        buddyNotifications: Array.isArray(data.buddyNotifications)
          ? data.buddyNotifications.filter((item) => !seededEmployeeIds.has(item.employeeId))
          : [],
        buddyMessages: Array.isArray(data.buddyMessages)
          ? data.buddyMessages.filter((item) => !seededEmployeeIds.has(item.employeeId))
          : [],
      }
    }

    if (!isValidDemoData(data)) {
      console.warn('Stored GPI demo data used an unsupported schema; using fresh demo defaults.')
      discardStoredData()
      return { data: createDefaultDemoData(), warning: 'Saved demo data used an older format. Fresh sample data has been loaded.' }
    }

    return { data, warning: '' }
  } catch (error) {
    console.error('Browser storage is unavailable; GPI demo changes will remain in memory only.', error)
    return { data: createDefaultDemoData(), warning: 'Browser storage is unavailable. Changes may not persist after closing this tab.' }
  }
}

export function saveDemoData(data) {
  try {
    window.localStorage.setItem(DEMO_DATA_STORAGE_KEY, JSON.stringify(data))
    return ''
  } catch (error) {
    console.error('Could not persist GPI demo data to browser storage.', error)
    const warning = 'Browser storage is unavailable. Changes may not persist after closing this tab.'
    window.dispatchEvent(new CustomEvent('gpi-demo-storage-warning', { detail: warning }))
    return warning
  }
}

function clearStoredSession() {
  try {
    window.localStorage.removeItem(SESSION_STORAGE_KEY)
  } catch (error) {
    console.warn('Could not clear the remembered GPI demo session from browser storage.', error)
  }
  try {
    window.sessionStorage.removeItem(SESSION_STORAGE_KEY)
  } catch (error) {
    console.warn('Could not clear the temporary GPI demo session from browser storage.', error)
  }
}

function readSession(storage, accounts) {
  try {
    const raw = storage.getItem(SESSION_STORAGE_KEY)
    if (!raw) return null
    const session = JSON.parse(raw)
    if (
      !session ||
      session.schemaVersion !== SESSION_SCHEMA_VERSION ||
      !accounts.some((user) => user.id === session.userId)
    ) {
      console.warn('Stored GPI demo session was invalid; it has been cleared.')
      clearStoredSession()
      return null
    }
    return { userId: session.userId, rememberMe: Boolean(session.rememberMe) }
  } catch (error) {
    console.warn('Stored GPI demo session could not be read; it has been cleared.', error)
    clearStoredSession()
    return null
  }
}

export function restoreDemoSession(accounts = []) {
  try {
    return readSession(window.localStorage, accounts) || readSession(window.sessionStorage, accounts)
  } catch (error) {
    console.error('Browser session storage is unavailable.', error)
    return null
  }
}

export function saveDemoSession(userId, rememberMe) {
  clearStoredSession()
  try {
    const storage = rememberMe ? window.localStorage : window.sessionStorage
    storage.setItem(SESSION_STORAGE_KEY, JSON.stringify({
      schemaVersion: SESSION_SCHEMA_VERSION,
      userId,
      rememberMe,
    }))
    return ''
  } catch (error) {
    console.error('Could not save the GPI demo session.', error)
    return 'Your demo session could not be saved in this browser.'
  }
}

export function clearDemoSession() {
  clearStoredSession()
}
