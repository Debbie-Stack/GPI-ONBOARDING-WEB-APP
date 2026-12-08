import { useState } from 'react'
import { ArrowRight, Check, ChevronDown, CirclePlay, Trash2 } from 'lucide-react'
import AccountManager from '../components/account/AccountManager'
import gpiLogo from '../assets/GPI logo.png'
import Modal from '../components/ui/Modal'
import { ACCOUNT_ROLE_ORDER } from '../data/accountStore'
import { roles } from '../data/mockData'
import { getInitials } from '../utils/format'

export default function WelcomePage({ accounts, selectedAccount, accountStorageWarning, onRegisterAccount, onSelectAccount, onLogin, onClearLoginError, loginError, onDeleteAccount, getAccountDeletionBlocker }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [message, setMessage] = useState('')
  const [accountManagementMessage, setAccountManagementMessage] = useState('')
  const [expandedRoleIds, setExpandedRoleIds] = useState(() => new Set(['employee']))
  const [accountManagementExpanded, setAccountManagementExpanded] = useState(false)
  const [accountToDelete, setAccountToDelete] = useState(null)
  const [accountDeleteError, setAccountDeleteError] = useState('')
  const activeEmail = selectedAccount?.email || email

  function submit(event) {
    event.preventDefault()
    setMessage('')
    onLogin(activeEmail, password, rememberMe)
  }

  function toggleRoleSection(roleId) {
    setExpandedRoleIds((current) => {
      const next = new Set(current)
      if (next.has(roleId)) next.delete(roleId)
      else next.add(roleId)
      return next
    })
  }

  function openAccountRegistration() {
    document.querySelector('.account-add-button')?.click()
    document.querySelector('.account-manager')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  function confirmAccountDeletion() {
    if (!accountToDelete) return
    const blocker = getAccountDeletionBlocker?.(accountToDelete.id) || ''
    if (blocker) {
      setAccountDeleteError(blocker)
      return
    }

    const error = onDeleteAccount(accountToDelete.id)
    if (error) {
      setAccountDeleteError(error)
      return
    }

    setAccountManagementMessage(`${accountToDelete.name}'s account was deleted. Historical onboarding records were preserved.`)
    setAccountToDelete(null)
    setAccountDeleteError('')
  }

  return (
    <main className="welcome-page min-h-screen">
      <header className="welcome-top">
        <div className="welcome-brand"><img className="gpi-welcome-logo" src={gpiLogo} alt="GPI" /></div>
      </header>
      <section className="welcome-layout">
        <div className="welcome-copy">
          <h1><span className="welcome-headline-first">Every new beginning</span>{' '}<span className="welcome-headline-accent">thoughtfully connected</span></h1>
          <p className="welcome-lead">One clear, supportive onboarding journey for every new employee joining GPI.  From first welcome to feeling right at home.</p>
          <div className="welcome-benefits">
            <div><span className="benefit-check"><Check size={14} /></span><span><strong>One connected experience</strong><small>Colleagues, teams and tools in one place</small></span></div>
            <div><span className="benefit-check"><Check size={14} /></span><span><strong>Clear ownership at every step</strong><small>Everyone knows what happens next</small></span></div>
            <div><span className="benefit-check"><Check size={14} /></span><span><strong>Built around people</strong><small>A warm welcome, not another checklist</small></span></div>
          </div>
        </div>
        <section className="role-card login-card">
          <div className="role-card-top"><div className="role-icon"><CirclePlay size={19} /></div><div><h2>Sign in to your workspace</h2><p>Select an account to continue</p></div></div>
          <form className="demo-login-form" onSubmit={submit}>
            {selectedAccount && <div className="selected-login-account" aria-live="polite">
              <span className="avatar" style={{ '--avatar-color': selectedAccount.color }}>{selectedAccount.initials}</span>
              <span><strong>{selectedAccount.name}</strong><small>Selected account</small></span>
            </div>}
            <label className="field-label" htmlFor="demo-email">EMAIL ADDRESS</label>
            <input id="demo-email" autoComplete="username" type="email" required readOnly={Boolean(selectedAccount)} value={activeEmail} onChange={(event) => { setEmail(event.target.value); setMessage(''); onClearLoginError() }} placeholder="name@gpi.ng" />
            <label className="field-label" htmlFor="demo-password">PASSWORD</label>
            <input id="demo-password" autoComplete="current-password" type="password" required value={password} onChange={(event) => { setPassword(event.target.value); setMessage(''); onClearLoginError() }} placeholder="Enter your password" />
            <label className="remember-me"><input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} /><span>Remember me on this device</span></label>
            {(loginError || message) && <p className="login-error" role="alert">{loginError || message}</p>}
            <button type="submit" className="primary-button enter-button">Sign in <ArrowRight size={17} /></button>
            <button type="button" className="forgot-password" onClick={() => { onClearLoginError(); setMessage('Password recovery is not available. Choose a saved account below.') }}>Forgot password?</button>
          </form>
          <AccountManager
            accounts={accounts}
            initialRoleId="employee"
            storageWarning={accountStorageWarning}
            onRegisterAccount={onRegisterAccount}
            onSelectAccount={(account) => {
              setMessage('')
              onClearLoginError()
              setPassword('')
              onSelectAccount(account.id)
            }}
          />
          {onDeleteAccount && <section className="landing-manage-accounts" aria-labelledby="landing-manage-title">
            <button
              type="button"
              className="landing-manage-toggle"
              aria-expanded={accountManagementExpanded}
              aria-controls="landing-manage-content"
              onClick={() => setAccountManagementExpanded((expanded) => !expanded)}
            >
              <span className="landing-manage-toggle-copy">
                <strong id="landing-manage-title">Manage Accounts</strong>
                <small>Review saved accounts by role and manage registrations.</small>
              </span>
              <ChevronDown size={18} className={accountManagementExpanded ? 'expanded' : ''} aria-hidden="true" />
            </button>
            <div className="landing-manage-content" id="landing-manage-content" hidden={!accountManagementExpanded}>
              <header className="landing-manage-header">
                <p>Historical onboarding records are preserved when an account is deleted.</p>
                <button type="button" className="primary-button landing-add-account" onClick={openAccountRegistration}>
                  Add / Register Account
                </button>
              </header>
              {accountManagementMessage && <p className="landing-manage-status" role="status">{accountManagementMessage}</p>}
              <div className="landing-managed-list">
                {ACCOUNT_ROLE_ORDER.map((roleId) => {
                  const roleItem = roles.find((item) => item.id === roleId)
                  const roleAccounts = accounts
                    .filter((account) => account.roleId === roleId && account.id.startsWith('registered-'))
                    .sort((left, right) => left.name.localeCompare(right.name))
                  const expanded = expandedRoleIds.has(roleId)
                  const roleName = roleItem?.label || roleId
                  const sectionId = `landing-managed-${roleId}`
                  return <section className="landing-managed-role" key={roleId}>
                    <button
                      type="button"
                      className="landing-managed-role-toggle"
                      aria-expanded={expanded}
                      aria-controls={sectionId}
                      onClick={() => toggleRoleSection(roleId)}
                    >
                      <span className="landing-managed-role-heading">
                        <strong>{roleName}</strong>
                        <span className="landing-managed-role-count">{roleAccounts.length} {roleAccounts.length === 1 ? 'account' : 'accounts'}</span>
                      </span>
                      <ChevronDown size={17} className={expanded ? 'expanded' : ''} aria-hidden="true" />
                    </button>
                    <div className="landing-managed-role-content" id={sectionId} hidden={!expanded}>
                      {roleAccounts.length > 0 ? roleAccounts.map((account) => (
                        <article className="landing-managed-account" key={account.id}>
                          <span className="landing-account-avatar" style={{ '--avatar-color': account.color }} aria-hidden="true">
                            {account.initials || getInitials(account.name)}
                          </span>
                          <div className="landing-account-details">
                            <strong>{account.name}</strong>
                            <span className="landing-account-designation">{account.jobTitle || account.designation || account.role || roleName}</span>
                            <span className="landing-account-email">{account.email}</span>
                          </div>
                          <button
                            type="button"
                            className="landing-account-delete"
                            aria-label={`Delete ${account.name}'s ${roleName} account`}
                            title={`Delete ${account.name}'s account`}
                            onClick={() => {
                              setAccountDeleteError('')
                              setAccountToDelete(account)
                            }}
                          >
                            <Trash2 size={17} aria-hidden="true" />
                          </button>
                        </article>
                      )) : (
                        <div className="landing-managed-empty" role="status">
                          <strong>No {roleName} accounts yet</strong>
                          <span>Newly registered accounts for this role will appear here.</span>
                        </div>
                      )}
                    </div>
                  </section>
                })}
              </div>
            </div>
          </section>}
        </section>
      </section>
      <Modal
        open={Boolean(accountToDelete)}
        onOpenChange={(open) => {
          if (!open) {
            setAccountToDelete(null)
            setAccountDeleteError('')
          }
        }}
        title="Delete account?"
        description="Are you sure you want to remove this account? Historical onboarding records will be preserved."
      >
        {accountToDelete && (() => {
          const blocker = getAccountDeletionBlocker?.(accountToDelete.id) || ''
          const roleName = roles.find((item) => item.id === accountToDelete.roleId)?.label || 'Account'
          return <div className="account-delete-confirm">
            <div className="landing-delete-account-summary">
              <span className="landing-account-avatar" style={{ '--avatar-color': accountToDelete.color }} aria-hidden="true">
                {accountToDelete.initials || getInitials(accountToDelete.name)}
              </span>
              <div><strong>{accountToDelete.name}</strong><span>{roleName}</span><small>{accountToDelete.email}</small></div>
            </div>
            {blocker && <p className="account-delete-warning" role="alert">{blocker} Existing onboarding history will be retained.</p>}
            {accountDeleteError && <p className="landing-account-delete-error" role="alert">{accountDeleteError}</p>}
            <div className="modal-actions">
              <button type="button" className="secondary-button" onClick={() => {
                setAccountToDelete(null)
                setAccountDeleteError('')
              }}>Cancel</button>
              <button type="button" className="primary-button danger-button" disabled={Boolean(blocker)} onClick={confirmAccountDeletion}>Delete Account</button>
            </div>
          </div>
        })()}
      </Modal>
      <footer className="welcome-footer"><span>Designed for people. Connected by Century Group.</span><span>GPI · Employee Induction & Onboarding</span></footer>
    </main>
  )
}
