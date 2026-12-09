import { useMemo, useState } from 'react'
import { MessageCircle, Search, UserRound, UserRoundPlus } from 'lucide-react'
import Modal from '../ui/Modal'
import Panel from '../ui/Panel'

export default function AssignedBuddyCard({ employeeName, assignedBuddy, buddies, onAssign, onMessageBuddy, unreadMessages = 0 }) {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [confirmReplacement, setConfirmReplacement] = useState(false)
  const [selectedBuddyId, setSelectedBuddyId] = useState('')
  const [search, setSearch] = useState('')

  const visibleBuddies = useMemo(() => buddies.filter((buddy) =>
    `${buddy.name} ${buddy.department} ${buddy.role}`.toLowerCase().includes(search.trim().toLowerCase()),
  ), [buddies, search])
  const selectedBuddy = visibleBuddies.find((buddy) => buddy.id === selectedBuddyId)

  function openAssignment() {
    setSelectedBuddyId(assignedBuddy?.id || buddies[0]?.id || '')
    setSearch('')
    setConfirmReplacement(false)
    setDialogOpen(true)
  }

  function submitAssignment(event) {
    event.preventDefault()
    if (!selectedBuddy) return
    if (assignedBuddy && selectedBuddy.id !== assignedBuddy.id) {
      setConfirmReplacement(true)
      return
    }
    onAssign(selectedBuddy.id)
    setDialogOpen(false)
  }

  function confirmAssignment() {
    if (!selectedBuddy) return
    onAssign(selectedBuddy.id)
    setConfirmReplacement(false)
    setDialogOpen(false)
  }

  return (
    <>
      <Panel className="assigned-buddy-panel" title="Your Assigned Buddy" subtitle="A friendly GPI colleague to support your first 90 days.">
        {assignedBuddy ? (
          <div className="assigned-buddy-profile">
            <span className="assigned-buddy-avatar" style={{ '--avatar-color': assignedBuddy.color }}>
              {assignedBuddy.initials || <UserRound size={20} />}
            </span>
            <div className="assigned-buddy-details">
              <strong>{assignedBuddy.name}</strong>
              <span>{assignedBuddy.role}</span>
              <span>{assignedBuddy.department}</span>
            </div>
            <div className="assigned-buddy-actions">
              <button type="button" className="secondary-button" onClick={openAssignment}>Change Buddy</button>
              <button type="button" className="primary-button" onClick={onMessageBuddy}><MessageCircle size={14} /> Message Buddy{unreadMessages > 0 && <span className="buddy-message-unread-badge" aria-label={`${unreadMessages} new messages`}>{unreadMessages}</span>}</button>
            </div>
          </div>
        ) : (
          <div className="assigned-buddy-empty">
            <span className="assigned-buddy-empty-icon"><UserRoundPlus size={19} /></span>
            <div><strong>No Buddy assigned yet</strong><span>Choose a colleague who can help you settle in and navigate your first weeks.</span></div>
            <button type="button" className="primary-button" onClick={openAssignment} disabled={!buddies.length}>Assign My Buddy</button>
            {!buddies.length && <small>No active Buddy accounts are available in this demo right now.</small>}
          </div>
        )}
      </Panel>

      <Modal
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open)
          if (!open) setConfirmReplacement(false)
        }}
        title={confirmReplacement ? 'Confirm Buddy change' : assignedBuddy ? 'Change your Buddy' : 'Assign your Buddy'}
        description={confirmReplacement
          ? 'Your new Buddy will be linked to your onboarding journey.'
          : `Choose a GPI colleague to support ${employeeName} during onboarding.`}
      >
        {confirmReplacement ? (
          <div className="buddy-assignment-confirm">
            <p>Replace <strong>{assignedBuddy.name}</strong> with <strong>{selectedBuddy?.name}</strong> as your assigned Buddy?</p>
            <div className="modal-actions">
              <button type="button" className="secondary-button" onClick={() => setConfirmReplacement(false)}>Keep current Buddy</button>
              <button type="button" className="primary-button" onClick={confirmAssignment}>Confirm change</button>
            </div>
          </div>
        ) : (
          <form className="buddy-assignment-form" onSubmit={submitAssignment}>
            {buddies.length > 5 && (
              <label className="buddy-assignment-search">
                <span>Search Buddy accounts</span>
                <span className="buddy-search-control"><Search size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by name, role or department" /></span>
              </label>
            )}
            <label htmlFor="assigned-buddy-select">Select a Buddy</label>
            <select id="assigned-buddy-select" value={selectedBuddyId} onChange={(event) => setSelectedBuddyId(event.target.value)} required disabled={!visibleBuddies.length}>
              {!visibleBuddies.length && <option value="">No matching Buddy accounts</option>}
              {visibleBuddies.map((buddy) => <option key={buddy.id} value={buddy.id}>{buddy.name} · {buddy.role} · {buddy.department}</option>)}
            </select>
            <p className="buddy-assignment-helper">Your selected Buddy will be able to view your journey progress and weekly check-ins in this demo.</p>
            <div className="modal-actions">
              <button type="button" className="secondary-button" onClick={() => setDialogOpen(false)}>Cancel</button>
              <button type="submit" className="primary-button" disabled={!selectedBuddy}>{assignedBuddy ? 'Continue' : 'Assign My Buddy'}</button>
            </div>
          </form>
        )}
      </Modal>
    </>
  )
}
