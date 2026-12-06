import { useState } from 'react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { Bell, ChevronDown, ChevronRight, CircleHelp, LogOut, Moon, Search, ShieldCheck, Sun, UserPlus, UserRound, UsersRound } from 'lucide-react'
import Modal from '../ui/Modal'
import AccountManager from '../account/AccountManager'
import useTheme from '../../context/useTheme'

const tourSteps = [
  {
    title: 'Your role-specific workspace',
    detail: 'Use the left navigation for your role’s tools. Switch between saved accounts in the five role-specific lists; each account opens only its permitted pages.',
  },
  {
    title: 'Work together on one employee record',
    detail: 'Journey activity, employee check-ins, reviews and readiness updates are shared with the relevant employee records.',
  },
  {
    title: 'Your workspace updates stay available',
    detail: 'Updates are saved to this browser only. Signing out does not remove your saved progress.',
  },
]

export default function Topbar({ role, accounts = [], onSwitchAccount, onRegisterAccount, accountStorageWarning, onExit, pageTitle, guidedTourSeen, onMarkTourSeen, buddyNotifications = [] }) {
  const { theme, toggleTheme } = useTheme()
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [guideOpen, setGuideOpen] = useState(!guidedTourSeen)
  const [guideStep, setGuideStep] = useState(0)
  const [profileOpen, setProfileOpen] = useState(false)
  const [accountManagerOpen, setAccountManagerOpen] = useState(false)
  const [accountManagerMode, setAccountManagerMode] = useState('list')

  function closeGuide(open) {
    setGuideOpen(open)
    if (!open) onMarkTourSeen()
  }

  function restartGuide() {
    setGuideStep(0)
    setGuideOpen(true)
  }

  return (
    <header className="topbar">
      <div className="breadcrumbs"><span>GPI onboarding</span><ChevronRight size={14} /><strong>{pageTitle}</strong></div>
      <div className="topbar-actions">
        <button className="top-icon theme-toggle" aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'} title={theme === 'light' ? 'Dark mode' : 'Light mode'} onClick={toggleTheme}>
          {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
        </button>
        <button className="top-icon search-toggle" aria-label="Search" onClick={() => setSearchOpen(!searchOpen)}><Search size={18} /></button>
        {searchOpen && <input className="quick-search" autoFocus placeholder="Search this workspace…" onKeyDown={(event) => { if (event.key === 'Escape') setSearchOpen(false) }} />}
        <div className="notification-wrap">
          <button className={`top-icon ${notificationsOpen ? 'selected' : ''}`} aria-label="Notifications" onClick={() => setNotificationsOpen(!notificationsOpen)}><Bell size={18} /><i className="notification-dot" /></button>
          {notificationsOpen && <div className="notification-popover">
            <div className="popover-heading"><strong>Notifications</strong><span>Onboarding updates</span></div>
            {role.id === 'buddy' && buddyNotifications.filter((item) => item.buddyId === role.userId).map((item) => <div className="notification-item" key={item.id}>
              <span className="notif-icon amber"><Bell size={16} /></span>
              <div><strong>{item.message}</strong><p>{item.employeeName} · {item.employeeDepartment} · {item.employeeJobTitle}</p><small>Buddy assignment</small></div>
            </div>)}
            <div className="notification-item"><span className="notif-icon blue"><ShieldCheck size={16} /></span><div><strong>Shared onboarding data</strong><p>Journey tasks, Buddy assignments and HR handovers stay available in this workspace.</p></div></div>
            <div className="notification-item"><span className="notif-icon amber"><Bell size={16} /></span><div><strong>Role-specific access</strong><p>Switch accounts to review the employee, HR, Buddy and HOD workflows.</p><small>Five role-based account lists</small></div></div>
            <button className="popover-link" onClick={() => setNotificationsOpen(false)}>View all notifications</button>
          </div>}
        </div>
        <div className="top-divider" />
        <DropdownMenu.Root>
          <DropdownMenu.Trigger className="profile-trigger" aria-label={`Account menu for ${role.name}`}>
            <span className="avatar top-avatar" style={{ '--avatar-color': role.color }}>{role.initials}</span>
            <span className="profile-copy"><strong>{role.name}</strong><small>{role.department ? `${role.short} · ${role.department}` : role.short}</small></span><ChevronDown size={15} />
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content className="dropdown-content" align="end" sideOffset={10}>
              <div className="dropdown-label">Signed in as {role.name} · {role.short}</div>
              <DropdownMenu.Item className="dropdown-item" onSelect={() => setProfileOpen(true)}><UserRound size={16} /><span>My Profile</span></DropdownMenu.Item>
              <DropdownMenu.Item className="dropdown-item" onSelect={() => { setAccountManagerMode('list'); setAccountManagerOpen(true) }}><UsersRound size={16} /><span>Switch Account</span></DropdownMenu.Item>
              <DropdownMenu.Item className="dropdown-item" onSelect={() => { setAccountManagerMode('register'); setAccountManagerOpen(true) }}><UserPlus size={16} /><span>Add/Register Account</span></DropdownMenu.Item>
              <div className="dropdown-separator" />
              <DropdownMenu.Item className="dropdown-item" onSelect={restartGuide}><CircleHelp size={16} /><span>Restart demo guide</span></DropdownMenu.Item>
              <div className="dropdown-separator" />
              <DropdownMenu.Item className="dropdown-item" onSelect={onExit}><LogOut size={16} /><span>Logout</span></DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>
      <Modal open={profileOpen} onOpenChange={setProfileOpen} title="My profile" description="Profile details for your current account.">
        <div className="account-profile">
          <span className="avatar account-profile-avatar" style={{ '--avatar-color': role.color }}>{role.initials}</span>
          <div className="account-profile-name"><strong>{role.name}</strong><span>{role.label}</span></div>
          <dl>
            <div><dt>Email</dt><dd>{role.email}</dd></div>
            <div><dt>Department</dt><dd>{role.department || 'Not specified'}</dd></div>
            <div><dt>Account type</dt><dd>GPI account</dd></div>
          </dl>
          <p>Changes you make to onboarding workflows stay saved in this browser when you switch accounts or log out.</p>
        </div>
      </Modal>
      <Modal
        open={accountManagerOpen}
        onOpenChange={setAccountManagerOpen}
        title={accountManagerMode === 'register' ? 'Register an account' : 'Switch account'}
        description="Choose a role to view its saved accounts or register another account."
      >
        <AccountManager
          accounts={accounts}
          currentAccountId={role.userId}
          initialRoleId={role.id}
          startInRegistration={accountManagerMode === 'register'}
          storageWarning={accountStorageWarning}
          onRegisterAccount={onRegisterAccount}
          onSelectAccount={(account) => {
            const error = onSwitchAccount(account.id)
            if (error) return error
            setAccountManagerOpen(false)
            return ''
          }}
        />
      </Modal>
      <Modal open={guideOpen} onOpenChange={closeGuide} title={tourSteps[guideStep].title} description={`Getting started · Step ${guideStep + 1} of ${tourSteps.length}`}>
        <div className="guide-content">
          <p><span>{tourSteps[guideStep].detail}</span></p>
          <div className="modal-actions">
            <button className="secondary-button" onClick={() => closeGuide(false)}>Skip tour</button>
            {guideStep > 0 && <button className="secondary-button" onClick={() => setGuideStep((step) => step - 1)}>Back</button>}
            <button className="primary-button" onClick={() => {
              if (guideStep === tourSteps.length - 1) closeGuide(false)
              else setGuideStep((step) => step + 1)
            }}>{guideStep === tourSteps.length - 1 ? 'Finish tour' : 'Next'}</button>
          </div>
        </div>
      </Modal>
    </header>
  )
}
