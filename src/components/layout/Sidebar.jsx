import { ChevronLeft, ChevronRight, LogOut } from 'lucide-react'
import { roleNavigation } from '../../data/mockData'
import gpiLogo from '../../assets/GPI logo.png'

export default function Sidebar({ role, collapsed, onToggle, onExit, activePage, onPageChange, unreadEmployeeFeedback = 0, unreadHodResponses = 0, unreadBuddyMessages = 0 }) {
  const items = roleNavigation[role.id]
  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      <div className="brand-lockup">
        <img className="gpi-brand-logo" src={gpiLogo} alt="GPI" />
        {!collapsed && <div className="brand-name"><strong>Century Group</strong><span>GPI ONBOARDING</span></div>}
        <button className="sidebar-collapse" onClick={onToggle} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>{collapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}</button>
      </div>
      {!collapsed && <div className="workspace-label">WORKSPACE</div>}
      <nav className="side-nav" aria-label="Main navigation">
        {items.map(({ label, icon: Icon, page }) => (
          <button key={page} className={`nav-item ${activePage === page ? 'active' : ''}`} onClick={() => onPageChange(page)} title={collapsed ? label : undefined}>
            <Icon size={18} strokeWidth={1.8} />
            <span>{label}</span>
            {page === 'employee-feedback' && (
              role.id === 'employee'
                ? unreadHodResponses > 0 && <i className="nav-count" aria-label={`${unreadHodResponses} unread HOD responses`}>{unreadHodResponses}</i>
                : unreadEmployeeFeedback > 0 && !collapsed && <i className="nav-count">{unreadEmployeeFeedback}</i>
            )}
            {page === 'buddy-messages' && unreadBuddyMessages > 0 && (
              <i className="nav-count" aria-label={`${unreadBuddyMessages} unread Buddy messages`}>{unreadBuddyMessages}</i>
            )}
          </button>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <button className="nav-item exit-link" onClick={onExit} title={collapsed ? 'Logout' : undefined}><LogOut size={18} /><span>Logout</span></button>
      </div>
    </aside>
  )
}
