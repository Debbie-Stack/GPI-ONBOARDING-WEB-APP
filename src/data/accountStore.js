import { getInitials } from '../utils/format'
import { roles } from './mockData'
import { demoUsers } from './demoUsers'

export const ACCOUNT_STORAGE_KEY = 'gpi-onboarding-registered-accounts'
export const ACCOUNT_STORAGE_SCHEMA_VERSION = 2
export const ACCOUNT_CREDENTIALS_STORAGE_KEY = 'gpi-onboarding-account-credentials'
export const WORK_AREAS = [
  'Engineering',
  'Software Engineering',
  'Front-End Developer',
  'Back-End Developer',
  'Automation',
]
export const ACCOUNT_ROLE_ORDER = ['employee', 'buddy', 'hod', 'hr', 'it']

const roleColors = Object.fromEntries(roles.map((role) => [role.id, role.color]))
const roleIds = new Set(ACCOUNT_ROLE_ORDER)
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function isValidRegisteredAccount(account) {
  if (!account || typeof account !== 'object') return false
  if (
    typeof account.id !== 'string' ||
    !account.id.trim() ||
    !roleIds.has(account.roleId) ||
    typeof account.name !== 'string' ||
    !account.name.trim() ||
    typeof account.email !== 'string' ||
    !emailPattern.test(account.email) ||
    Object.hasOwn(account, 'password') ||
    typeof account.initials !== 'string' ||
    typeof account.department !== 'string'
  ) return false

  if (account.roleId === 'employee') {
    return typeof account.employeeId === 'string' &&
      Boolean(account.employeeId) &&
      WORK_AREAS.includes(account.department) &&
      typeof account.jobTitle === 'string' &&
      Boolean(account.jobTitle.trim()) &&
      (account.hodId === '' || account.hodId === undefined || typeof account.hodId === 'string')
  }
  if (account.roleId === 'buddy' || account.roleId === 'hod') {
    return WORK_AREAS.includes(account.department) &&
      typeof account.jobTitle === 'string' &&
      Boolean(account.jobTitle.trim())
  }
  return typeof account.designation === 'string' && Boolean(account.designation.trim())
}

function bytesToHex(bytes) {
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

function hexToBytes(hex) {
  return Uint8Array.from(hex.match(/.{1,2}/g) || [], (byte) => Number.parseInt(byte, 16))
}

async function derivePasswordHash(password, salt) {
  const key = await window.crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await window.crypto.subtle.deriveBits({
    name: 'PBKDF2',
    salt,
    iterations: 120000,
    hash: 'SHA-256',
  }, key, 256)
  return bytesToHex(bits)
}

async function createCredential(password) {
  const salt = window.crypto.getRandomValues(new Uint8Array(16))
  return {
    salt: bytesToHex(salt),
    hash: await derivePasswordHash(password, salt),
    iterations: 120000,
  }
}

function readCredentialStore() {
  const raw = window.localStorage.getItem(ACCOUNT_CREDENTIALS_STORAGE_KEY)
  if (!raw) return {}
  const parsed = JSON.parse(raw)
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Stored account credentials are invalid.')
  }
  return parsed
}

export async function verifyRegisteredAccountPassword(accountId, password) {
  try {
    const credential = readCredentialStore()[accountId]
    if (!credential || !/^[a-f0-9]{32}$/i.test(credential.salt) || !/^[a-f0-9]{64}$/i.test(credential.hash)) return false
    const hash = await derivePasswordHash(password, hexToBytes(credential.salt))
    return hash === credential.hash
  } catch (error) {
    console.error('Could not verify the registered demo account credential.', error)
    return false
  }
}

export async function loadRegisteredAccounts() {
  try {
    const raw = window.localStorage.getItem(ACCOUNT_STORAGE_KEY)
    if (!raw) return { accounts: [], warning: '' }

    const stored = JSON.parse(raw)
    if (
      !stored ||
      ![1, ACCOUNT_STORAGE_SCHEMA_VERSION].includes(stored.schemaVersion) ||
      !Array.isArray(stored.accounts)
    ) {
      console.warn('Stored GPI account registry was invalid; registered accounts were not loaded.')
      return { accounts: [], warning: 'Saved demo accounts could not be read. You can register accounts again in this browser.' }
    }

    const ids = new Set(demoUsers.map((account) => account.id))
    const emails = new Set(demoUsers.map((account) => account.email.toLowerCase()))
    const employeeIds = new Set(demoUsers.filter((account) => account.employeeId).map((account) => account.employeeId.toLowerCase()))
    const accounts = []
    const credentials = readCredentialStore()
    let skippedInvalidAccount = false
    let migratedLegacyCredentials = false

    for (const account of stored.accounts) {
      const { password, ...publicAccount } = account || {}
      if (stored.schemaVersion === 1 && typeof password === 'string' && password.length >= 8) {
        credentials[account.id] = await createCredential(password)
        migratedLegacyCredentials = true
      }

      if (!isValidRegisteredAccount(publicAccount)) {
        skippedInvalidAccount = true
        continue
      }
      if (!credentials[account.id]) {
        skippedInvalidAccount = true
        continue
      }

      const normalizedEmail = publicAccount.email.trim().toLowerCase()
      const normalizedEmployeeId = publicAccount.employeeId?.trim().toLowerCase()
      if (
        ids.has(publicAccount.id) ||
        emails.has(normalizedEmail) ||
        (normalizedEmployeeId && employeeIds.has(normalizedEmployeeId))
      ) {
        skippedInvalidAccount = true
        continue
      }

      ids.add(publicAccount.id)
      emails.add(normalizedEmail)
      if (normalizedEmployeeId) employeeIds.add(normalizedEmployeeId)
      accounts.push({
        ...publicAccount,
        name: publicAccount.name.trim(),
        email: normalizedEmail,
        color: roleColors[publicAccount.roleId],
        initials: getInitials(publicAccount.name),
      })
    }

    if (migratedLegacyCredentials || stored.schemaVersion !== ACCOUNT_STORAGE_SCHEMA_VERSION) {
      window.localStorage.setItem(ACCOUNT_CREDENTIALS_STORAGE_KEY, JSON.stringify(credentials))
      window.localStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify({
        schemaVersion: ACCOUNT_STORAGE_SCHEMA_VERSION,
        accounts,
      }))
    }

    return {
      accounts,
      warning: skippedInvalidAccount
        ? 'Some saved accounts had invalid details or missing credentials and were skipped.'
        : '',
    }
  } catch (error) {
    console.error('Could not read the GPI account registry from browser storage.', error)
    return { accounts: [], warning: 'Browser storage is unavailable. New accounts may not be retained after closing this tab.' }
  }
}

export function saveRegisteredAccounts(accounts) {
  try {
    if (accounts.some((account) => Object.hasOwn(account, 'password'))) {
      return 'Account data cannot be saved with readable passwords.'
    }
    window.localStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify({
      schemaVersion: ACCOUNT_STORAGE_SCHEMA_VERSION,
      accounts,
    }))
    return ''
  } catch (error) {
    console.error('Could not save the GPI account registry to browser storage.', error)
    return 'This account could not be saved in browser storage. Check that local storage is available and try again.'
  }
}

function createUniqueId(roleId, existingAccounts) {
  const existingIds = new Set(existingAccounts.map((account) => account.id))
  const randomPart = () => globalThis.crypto?.randomUUID?.()
    || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
  let id = ''
  do {
    id = `registered-${roleId}-${randomPart()}`
  } while (existingIds.has(id))
  return id
}

function createEmployeeId(name, existingAccounts) {
  const existingEmployeeIds = new Set(existingAccounts.filter((account) => account.employeeId).map((account) => account.employeeId.toLowerCase()))
  let employeeId = `employee-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`
  while (existingEmployeeIds.has(employeeId.toLowerCase())) {
    employeeId = `employee-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
  }
  return employeeId
}

export function createRegisteredAccount(roleId, values, existingAccounts) {
  if (!roleIds.has(roleId)) return { account: null, error: 'Select one of the five available roles.' }

  const name = values.name?.trim() || ''
  const email = values.email?.trim().toLowerCase() || ''
  const password = values.password || ''
  const confirmPassword = values.confirmPassword || ''
  if (!name || !email || !password || !confirmPassword) {
    return { account: null, error: 'Complete all required fields before registering.' }
  }
  if (!emailPattern.test(email)) return { account: null, error: 'Enter a valid email address.' }
  if (password.length < 8) return { account: null, error: 'Use a password with at least 8 characters.' }
  if (password !== confirmPassword) return { account: null, error: 'The passwords do not match.' }
  if (existingAccounts.some((account) => account.email.toLowerCase() === email)) {
    return { account: null, error: 'An account already uses this email address.' }
  }

  const registeredAt = new Date()
  const resumptionDate = `${registeredAt.getFullYear()}-${String(registeredAt.getMonth() + 1).padStart(2, '0')}-${String(registeredAt.getDate()).padStart(2, '0')}`
  const account = {
    id: createUniqueId(roleId, existingAccounts),
    roleId,
    name,
    email,
    initials: getInitials(name),
    color: roleColors[roleId],
    department: '',
    registeredAt: registeredAt.toISOString(),
    ...(roleId === 'employee' ? { resumptionDate } : {}),
  }

  if (roleId === 'employee') {
    const department = values.department || ''
    const jobTitle = values.jobTitle?.trim() || ''
    const requestedEmployeeId = values.employeeId?.trim() || ''
    if (!WORK_AREAS.includes(department)) return { account: null, error: 'Select a valid department or work area.' }
    if (!jobTitle) return { account: null, error: 'Enter the employee’s job title.' }
    const employeeId = requestedEmployeeId || createEmployeeId(name, existingAccounts)
    if (
      existingAccounts.some((item) => item.employeeId?.toLowerCase() === employeeId.toLowerCase())
    ) {
      return { account: null, error: 'That Employee ID is already in use.' }
    }
    const hodId = values.hodId || ''
    if (hodId && !existingAccounts.some((item) => item.id === hodId && item.roleId === 'hod')) {
      return { account: null, error: 'Select a valid registered HOD or leave the field unassigned.' }
    }
    Object.assign(account, {
      employeeId,
      department,
      jobTitle,
      role: jobTitle,
      hodId,
      startDate: resumptionDate,
    })
  } else if (roleId === 'buddy' || roleId === 'hod') {
    const department = values.department || ''
    const jobTitle = values.jobTitle?.trim() || ''
    if (!WORK_AREAS.includes(department)) return { account: null, error: 'Select a valid department or work area.' }
    if (!jobTitle) return { account: null, error: 'Enter a job title or designation.' }
    Object.assign(account, { department, jobTitle, role: jobTitle })
  } else {
    const designation = values.designation?.trim() || ''
    if (!designation) return { account: null, error: `Enter the ${roleId === 'hr' ? 'HR' : 'IT'} designation.` }
    Object.assign(account, {
      designation,
      department: roleId === 'hr' ? 'Human Resources' : 'Administration / IT',
      role: designation,
    })
  }

  return { account, password, error: '' }
}

export async function saveRegisteredAccountCredential(accountId, password) {
  try {
    const credentials = readCredentialStore()
    credentials[accountId] = await createCredential(password)
    window.localStorage.setItem(ACCOUNT_CREDENTIALS_STORAGE_KEY, JSON.stringify(credentials))
    return ''
  } catch (error) {
    console.error('Could not save an individual demo account credential.', error)
    return 'This account credential could not be saved in browser storage.'
  }
}

export function removeRegisteredAccountCredential(accountId) {
  try {
    const credentials = readCredentialStore()
    delete credentials[accountId]
    window.localStorage.setItem(ACCOUNT_CREDENTIALS_STORAGE_KEY, JSON.stringify(credentials))
    return ''
  } catch (error) {
    console.error('Could not remove an unsaved demo account credential.', error)
    return 'This account credential could not be removed from browser storage.'
  }
}

export function getAccountLabel(account) {
  return roles.find((role) => role.id === account.roleId)?.label || 'Demo account'
}
