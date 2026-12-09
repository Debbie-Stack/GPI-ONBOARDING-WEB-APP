import { useEffect, useState } from 'react'
import { MessageCircle, Send } from 'lucide-react'
import WelcomeBanner from '../dashboard/WelcomeBanner'
import Panel from '../ui/Panel'

const messageDateTime = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
})
const currentDateLabel = new Intl.DateTimeFormat('en-GB', { dateStyle: 'full' }).format(new Date())

export default function BuddyMessagingPage({ role, employees = [], buddy, messages = [], onSendMessage, onMarkRead }) {
  const isEmployee = role.id === 'employee'
  const buddyId = isEmployee ? buddy?.id : role.userId
  const readerId = isEmployee ? role.employeeId : role.userId
  const conversations = buddyId ? employees.map((employee) => {
    const conversationMessages = messages
      .filter((message) => message.employeeId === employee.employeeId && message.buddyId === buddyId)
      .sort((left, right) => new Date(left.sentAt) - new Date(right.sentAt))
    return {
      employee,
      buddyId,
      messages: conversationMessages,
      unreadCount: conversationMessages.filter((message) => message.senderId !== readerId && !message.readAt).length,
    }
  }) : []
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('')
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const selectedConversation = conversations.find((item) => item.employee.employeeId === selectedEmployeeId) || conversations[0]
  const unreadCount = conversations.reduce((total, item) => total + item.unreadCount, 0)
  const counterpartName = isEmployee ? buddy?.name : selectedConversation?.employee.name

  useEffect(() => {
    if (selectedConversation?.unreadCount) {
      onMarkRead?.(selectedConversation.employee.employeeId, selectedConversation.buddyId)
    }
  }, [
    onMarkRead,
    selectedConversation?.employee.employeeId,
    selectedConversation?.buddyId,
    selectedConversation?.unreadCount,
  ])

  function submitMessage(event) {
    event.preventDefault()
    const body = draft.trim()
    if (!body || !selectedConversation) return
    const sent = onSendMessage?.(selectedConversation.employee.employeeId, body)
    if (!sent) {
      setError('This conversation is no longer available. Check the current Buddy assignment and try again.')
      return
    }
    setDraft('')
    setError('')
  }

  const title = isEmployee ? 'Messages with your Buddy' : 'Employee conversations'
  const subtitle = isEmployee
    ? buddy ? `A private conversation with ${buddy.name}.` : 'Assign a Buddy to start a conversation.'
    : 'Private conversations with employees currently assigned to you.'

  return <div className="dashboard-page buddy-messaging-page">
    <WelcomeBanner role={role} date={currentDateLabel} subtitle={subtitle} />
    <Panel
      className="buddy-message-panel"
      title={title}
      subtitle={isEmployee ? 'Your direct Buddy conversation' : 'Select an assigned employee to view or reply.'}
      action={<span className="conversation-count">{unreadCount} unread</span>}
    >
      {conversations.length ? <section className="hod-feedback-inbox buddy-message-inbox">
        <aside className="hod-feedback-message-list">
          <div className="hod-feedback-list-heading">
            <strong>{isEmployee ? 'Assigned Buddy' : 'Assigned employees'}</strong>
            <span>{conversations.length} {conversations.length === 1 ? 'conversation' : 'conversations'}</span>
          </div>
          <div className="hod-feedback-list">
            {conversations.map((conversation) => {
              const isSelected = selectedConversation?.employee.employeeId === conversation.employee.employeeId
              const person = isEmployee ? buddy : conversation.employee
              const preview = conversation.messages[conversation.messages.length - 1]
              return <button
                type="button"
                className={`hod-feedback-list-item ${isSelected ? 'selected' : ''}`}
                key={conversation.employee.employeeId}
                onClick={() => {
                  setSelectedEmployeeId(conversation.employee.employeeId)
                  setDraft('')
                  setError('')
                }}
                aria-pressed={isSelected}
              >
                <span className="hod-feedback-avatar">{person?.initials || person?.name?.slice(0, 1) || '?'}</span>
                <span className="hod-feedback-list-copy">
                  <strong>{person?.name || 'Assigned colleague'}</strong>
                  <span>{preview ? `${preview.senderName}: ${preview.body}` : 'No messages yet'}</span>
                  <small>{preview ? messageDateTime.format(new Date(preview.sentAt)) : 'Start a conversation'}</small>
                </span>
                <b className={conversation.unreadCount ? 'unread' : 'read'}>
                  {conversation.unreadCount ? `${conversation.unreadCount} new` : 'No new'}
                </b>
              </button>
            })}
          </div>
        </aside>
        {selectedConversation && <div className="hod-feedback-conversation">
          <header className="hod-feedback-conversation-heading">
            <div>
              <strong>{counterpartName}</strong>
              <span>{isEmployee ? 'Assigned Buddy' : 'New Employee'} · Direct messages</span>
            </div>
            <span className={selectedConversation.unreadCount ? 'unread' : 'read'}>
              {selectedConversation.unreadCount ? `${selectedConversation.unreadCount} new` : 'Up to date'}
            </span>
          </header>
          <div className="hod-feedback-thread buddy-message-thread" aria-live="polite">
            {selectedConversation.messages.length ? selectedConversation.messages.map((message) => (
              <article
                className={`buddy-conversation-message ${message.senderRole}`}
                key={message.id}
              >
                <div>
                  <strong>{message.senderName}</strong>
                  <time dateTime={message.sentAt}>{messageDateTime.format(new Date(message.sentAt))}</time>
                </div>
                <p>{message.body}</p>
              </article>
            )) : <div className="hod-feedback-conversation-empty">
              <MessageCircle size={30} />
              <strong>No messages yet</strong>
              <span>Send a message to start this conversation.</span>
            </div>}
          </div>
          <form className="hod-feedback-response-composer buddy-message-composer" onSubmit={submitMessage}>
            <label htmlFor="buddy-message-draft">Message {counterpartName || 'your assigned colleague'}</label>
            <div>
              <textarea
                id="buddy-message-draft"
                required
                rows="3"
                maxLength="1000"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="Write a message..."
              />
              <button type="submit" className="primary-button" disabled={!draft.trim()}>
                <Send size={14} /> Send
              </button>
            </div>
            {error && <p className="buddy-message-error" role="alert">{error}</p>}
          </form>
        </div>}
      </section> : <div className="hod-feedback-conversation-empty">
        <MessageCircle size={34} />
        <strong>{isEmployee ? 'No Buddy assigned yet' : 'No employees assigned yet'}</strong>
        <span>{isEmployee
          ? 'Choose an assigned Buddy from your onboarding journey to start messaging.'
          : 'When an employee selects you as their Buddy, their conversation will appear here.'}</span>
      </div>}
      <p className="buddy-message-storage-note">
        Messages are saved in this browser only. Live or cross-device delivery and server-side access control require the upcoming backend integration.
      </p>
    </Panel>
  </div>
}
