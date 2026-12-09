import { useState } from 'react'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import { roleNavigation } from '../../data/mockData'
import { ShieldCheck } from 'lucide-react'

export default function AppShell({ role, accounts, onSwitchAccount, onRegisterAccount, onDeleteAccount, getAccountDeletionBlocker, accountStorageWarning, onExit, children, page, onPageChange, storageWarning, guidedTourSeen, onMarkTourSeen, buddyNotifications = [], unreadEmployeeFeedback = 0, unreadHodResponses = 0, unreadBuddyMessages = 0 }) {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const currentPage = roleNavigation[role.id].find((item) => item.page === page)
  const pageTitle = currentPage?.title || currentPage?.label || 'Overview'
  return (
    <div className={`app-shell min-h-screen ${mobileOpen ? 'mobile-nav-open' : ''}`}>
      <div className="mobile-backdrop" onClick={() => setMobileOpen(false)} />
      <Sidebar role={role} collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} onExit={onExit} activePage={page} onPageChange={(nextPage) => { onPageChange(nextPage); setMobileOpen(false) }} unreadEmployeeFeedback={unreadEmployeeFeedback} unreadHodResponses={unreadHodResponses} unreadBuddyMessages={unreadBuddyMessages} />
      <div className="app-main">
        <Topbar role={role} accounts={accounts} onSwitchAccount={onSwitchAccount} onRegisterAccount={onRegisterAccount} onDeleteAccount={onDeleteAccount} getAccountDeletionBlocker={getAccountDeletionBlocker} accountStorageWarning={accountStorageWarning} onExit={onExit} pageTitle={pageTitle} guidedTourSeen={guidedTourSeen} onMarkTourSeen={onMarkTourSeen} buddyNotifications={buddyNotifications} />
        {storageWarning && <div className="storage-warning" role="status"><ShieldCheck size={15} />{storageWarning}</div>}
        <main className="page-content">
          <button className="mobile-menu" onClick={() => setMobileOpen(true)}>Menu</button>
          {children}
        </main>
      </div>
    </div>
  )
}
