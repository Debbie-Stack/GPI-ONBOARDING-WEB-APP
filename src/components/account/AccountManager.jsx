import { useMemo, useState } from 'react'
import { AlertTriangle, ArrowRight, BriefcaseBusiness, Building2, Search, Trash2, UserPlus } from 'lucide-react'
import { ACCOUNT_ROLE_ORDER, WORK_AREAS } from '../../data/accountStore'
import { roles } from '../../data/mockData'
import Modal from '../ui/Modal'

function getAccountSubtitle(account) {
  const demoDesignation = account.id === 'user-hod'
    ? 'HOD'
    : account.id === 'user-buddy'
      ? 'Back-end Engineer'
      : account.id === 'user-employee'
        ? 'Front-end Engineer'
        : ''
  const designation = demoDesignation || account.jobTitle || account.designation || account.role
  if (demoDesignation) return demoDesignation
  const identity = account.roleId === 'employee' && account.employeeId ? `Employee ID · ${account.employeeId}` : ''
  return [designation, account.department, identity, account.email].filter(Boolean).join(' · ')
}

export default function AccountManager({
  accounts,
  currentAccountId = '',
  initialRoleId = 'employee',
  startInRegistration = false,
  storageWarning = '',
  onSelectAccount,
  onRegisterAccount,
  onDeleteAccount,
  getAccountDeletionBlocker,
}) {
  const [selectedRoleId, setSelectedRoleId] = useState(initialRoleId)
  const [search, setSearch] = useState('')
  const [mode, setMode] = useState(startInRegistration ? 'register' : 'list')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [accountToDelete, setAccountToDelete] = useState(null)

  const role = roles.find((item) => item.id === selectedRoleId) || roles[0]
  const roleAccounts = useMemo(() => accounts
    .filter((account) => account.roleId === selectedRoleId)
    .filter((account) => `${account.name} ${account.department || ''} ${account.jobTitle || ''} ${account.designation || ''} ${account.email}`.toLowerCase().includes(search.trim().toLowerCase())),
  [accounts, search, selectedRoleId])

  function chooseRole(roleId) {
    setSelectedRoleId(roleId)
    setSearch('')
    setError('')
    setSuccess('')
  }

  async function submitRegistration(event) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const values = Object.fromEntries(formData.entries())
    try {
      const result = await onRegisterAccount(selectedRoleId, values)
      if (result.error) {
        setError(result.error)
        setSuccess('')
        return
      }

      setMode('list')
      setSearch('')
      setError('')
      setSuccess(`${result.account.name} was added to ${role.short}'s account list.`)
    } catch (registrationError) {
      console.error('Could not register the demo account.', registrationError)
      setError('The account could not be registered. Please try again.')
    }
  }

  function selectAccount(account) {
    const selectionError = onSelectAccount(account)
    if (selectionError) setError(selectionError)
  }

  function confirmDeleteAccount() {
    if (!accountToDelete) return
    const deletionError = onDeleteAccount(accountToDelete.id)
    if (deletionError) {
      setError(deletionError)
      setSuccess('')
      setAccountToDelete(null)
      return
    }
    setAccountToDelete(null)
    setError('')
    setSuccess(`${accountToDelete.name} was removed from the saved account list. Their onboarding history was not deleted.`)
  }

  return (
    <div className="account-manager">
      <div className="account-role-tabs" role="tablist" aria-label="Account roles">
        {ACCOUNT_ROLE_ORDER.map((roleId) => {
          const item = roles.find((candidate) => candidate.id === roleId)
          const count = accounts.filter((account) => account.roleId === roleId).length
          return <button
            type="button"
            role="tab"
            aria-selected={roleId === selectedRoleId}
            className={`account-role-tab ${roleId === selectedRoleId ? 'selected' : ''}`}
            key={roleId}
            onClick={() => chooseRole(roleId)}
          >
            <span>{item?.short || item?.label}</span>
            <small>{count}</small>
          </button>
        })}
      </div>

      {storageWarning && <p className="account-manager-warning" role="status">{storageWarning}</p>}
      {success && <p className="account-manager-success" role="status">{success}</p>}

      {mode === 'list' ? <>
        <div className="account-manager-heading">
          <div>
            <h3>{role.label} accounts</h3>
            <p>Select a saved account or register another.</p>
          </div>
          <button type="button" className="primary-button account-add-button" onClick={() => { setMode('register'); setError(''); setSuccess('') }}>
            <UserPlus size={15} /> Add account
          </button>
        </div>

        <label className="account-search">
          <Search size={15} aria-hidden="true" />
          <span className="sr-only">Search {role.label} accounts</span>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={`Search ${role.label.toLowerCase()} accounts`}
          />
        </label>

        <div className="account-manager-list" role="tabpanel" aria-label={`${role.label} account list`}>
          {roleAccounts.map((account) => {
            const isCurrent = account.id === currentAccountId
            const isRegistered = account.id.startsWith('registered-')
            const deletionBlocker = isRegistered ? getAccountDeletionBlocker?.(account.id) || '' : ''
            return <div
              className={`account-manager-card ${isCurrent ? 'current' : ''}`}
              key={account.id}
            >
              <span className="avatar account-switcher-avatar" style={{ '--avatar-color': account.color }}>{account.initials}</span>
              <span className="account-manager-card-copy">
                <strong>{account.name}</strong>
                <small>{getAccountSubtitle(account)}</small>
              </span>
              <div className="account-manager-card-actions">
                <button type="button" className="account-manager-card-action" disabled={isCurrent} onClick={() => selectAccount(account)}>
                  {isCurrent ? 'Current account' : 'Select account'} <ArrowRight size={14} />
                </button>
                {onDeleteAccount && isRegistered && !isCurrent && <button
                  type="button"
                  className="account-delete-action"
                  title={deletionBlocker || `Delete ${account.name}'s account`}
                  aria-label={`Delete ${account.name}'s account`}
                  onClick={() => { setAccountToDelete(account); setError('') }}
                ><Trash2 size={14} /><span>Delete</span></button>}
              </div>
            </div>
          })}
          {!roleAccounts.length && <div className="account-manager-empty">
            <Building2 size={20} />
            <strong>{search ? 'No matching accounts' : `No ${role.short} accounts yet`}</strong>
            <span>{search ? 'Try another name, role or email.' : 'Register an account to add it to this role’s list.'}</span>
          </div>}
        </div>
      </> : <>
        <div className="account-manager-heading">
          <div>
            <h3>Register a {role.short} account</h3>
            <p>Required information for this account.</p>
          </div>
          <button type="button" className="small-outline" onClick={() => { setMode('list'); setError('') }}>Back to accounts</button>
        </div>
        <form className="account-registration-form" onSubmit={submitRegistration}>
          <label>Full name<input name="name" autoComplete="name" required maxLength={100} /></label>

          {selectedRoleId === 'employee' && <>
            <label>Employee ID <span className="field-optional">(optional; generated if blank)</span><input name="employeeId" autoComplete="off" maxLength={80} /></label>
            <label>Department / work area<select name="department" required defaultValue=""><option value="" disabled>Select a work area</option>{WORK_AREAS.map((area) => <option key={area} value={area}>{area}</option>)}</select></label>
            <label>Job title<input name="jobTitle" required maxLength={100} /></label>
            <label>Assigned HOD <span className="field-optional">(optional)</span><select name="hodId" defaultValue=""><option value="">Not assigned yet</option>{accounts.filter((account) => account.roleId === 'hod').map((account) => <option key={account.id} value={account.id}>{account.name} · {account.department}</option>)}</select></label>
          </>}

          {(selectedRoleId === 'buddy' || selectedRoleId === 'hod') && <>
            <label>Department / work area<select name="department" required defaultValue=""><option value="" disabled>Select a work area</option>{WORK_AREAS.map((area) => <option key={area} value={area}>{area}</option>)}</select></label>
            <label>{selectedRoleId === 'hod' ? 'Job title' : 'Job title / designation'}<input name="jobTitle" required maxLength={100} /></label>
          </>}

          {selectedRoleId === 'hr' && <label>HR designation<input name="designation" required maxLength={100} /></label>}
          {selectedRoleId === 'it' && <label>IT designation<input name="designation" required maxLength={100} /></label>}

          <label>Email address<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
          <div className="account-registration-grid">
            <label>Password<input name="password" type="password" autoComplete="new-password" minLength={8} required /><small>At least 8 characters.</small></label>
            <label>Confirm password<input name="confirmPassword" type="password" autoComplete="new-password" minLength={8} required /></label>
          </div>
          {error && <p className="account-manager-error" role="alert">{error}</p>}
          <div className="modal-actions">
            <button type="button" className="secondary-button" onClick={() => { setMode('list'); setError('') }}>Cancel</button>
            <button type="submit" className="primary-button"><UserPlus size={15} /> Register account</button>
          </div>
        </form>
        <p className="account-manager-disclaimer"><BriefcaseBusiness size={14} /> This account is created and managed in this browser.</p>
      </>}
      <Modal
        open={Boolean(accountToDelete)}
        onOpenChange={(open) => { if (!open) setAccountToDelete(null) }}
        title="Delete account?"
        description="Are you sure you want to remove this account? Historical onboarding records will be preserved."
      >
        {accountToDelete && (() => {
          const blocker = getAccountDeletionBlocker?.(accountToDelete.id) || ''
          const accountRole = roles.find((item) => item.id === accountToDelete.roleId)?.label || role.label
          return <div className="account-delete-confirm">
            <p><strong>{accountToDelete.name}</strong><br />{accountRole}<br /><small>{accountToDelete.email}</small></p>
            {blocker
              ? <div className="account-delete-warning" role="alert"><AlertTriangle size={17} /><span>{blocker} Existing onboarding records will be retained.</span></div>
              : null}
            <div className="modal-actions">
              <button type="button" className="secondary-button" onClick={() => setAccountToDelete(null)}>Cancel</button>
              <button type="button" className="primary-button danger-button" disabled={Boolean(blocker)} onClick={confirmDeleteAccount}>Delete Account</button>
            </div>
          </div>
        })()}
      </Modal>
    </div>
  )
}
