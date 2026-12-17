import { useCallback, useEffect, useMemo, useState } from 'react'
import { DEMO_EMPLOYEE_ID } from '../data/demoUsers'
import { createDefaultDemoData, loadDemoData, saveDemoData } from '../data/demoStore'
import DemoDataContext from './DemoDataContext'

const ID_CARD_STATUSES = ['ID in Progress', 'Almost Ready', 'ID Ready', 'Assigned ID']

export function DemoDataProvider({ children }) {
  const [loaded] = useState(loadDemoData)
  const [data, setData] = useState(loaded.data)
  const [storageWarning, setStorageWarning] = useState(loaded.warning)

  useEffect(() => {
    function showStorageWarning(event) {
      setStorageWarning(event.detail)
    }
    window.addEventListener('gpi-demo-storage-warning', showStorageWarning)
    return () => window.removeEventListener('gpi-demo-storage-warning', showStorageWarning)
  }, [])

  useEffect(() => {
    saveDemoData(data)
  }, [data])

  const updateJourneyTasks = useCallback((updater) => {
    setData((current) => ({
      ...current,
      journeyTasks: typeof updater === 'function' ? updater(current.journeyTasks) : updater,
    }))
  }, [])

  const updateEmployeeCelebratedDays = useCallback((employeeId, updater) => {
    if (!employeeId) return
    setData((current) => {
      const employeeCelebratedDays = current.employeeCelebratedDays || {}
      const days = employeeCelebratedDays[employeeId] || []
      const nextDays = typeof updater === 'function' ? updater(days) : updater
      return {
        ...current,
        employeeCelebratedDays: { ...employeeCelebratedDays, [employeeId]: nextDays },
      }
    })
  }, [])

  const updateBuddyAssignment = useCallback((employeeId, buddyId, employeeDetails = {}) => {
    setData((current) => {
      const buddyAssignments = { ...current.buddyAssignments }
      if (buddyId) buddyAssignments[employeeId] = buddyId
      else delete buddyAssignments[employeeId]
      const notifications = [...(current.buddyNotifications || [])]
      if (buddyId) {
        const alreadyNotified = notifications.some((item) =>
          item.employeeId === employeeId && item.buddyId === buddyId && !item.replaced,
        )
        if (!alreadyNotified) {
          notifications.unshift({
            id: `buddy-assignment-${employeeId}-${buddyId}-${Date.now()}`,
            buddyId,
            employeeId,
            employeeName: employeeDetails.name || 'New Employee',
            employeeDepartment: employeeDetails.department || 'Not specified',
            employeeJobTitle: employeeDetails.jobTitle || 'Not specified',
            message: `You have been assigned as a Buddy to ${employeeDetails.name || 'New Employee'}.`,
            createdAt: new Date().toISOString(),
            read: false,
          })
        }
      }
      return { ...current, buddyAssignments, buddyNotifications: notifications }
    })
  }, [])

  const updateProvisioning = useCallback((id, field, value) => {
    setData((current) => {
      const provisioning = current.provisioning.map((item) => item.id === id ? { ...item, [field]: value } : item)
      const updatedItem = provisioning.find((item) => item.id === id)
      let journeyTasks = current.journeyTasks

      if (updatedItem && updatedItem.employeeId === DEMO_EMPLOYEE_ID) {
        const laptopComplete = updatedItem.laptopStatus === 'Ready'
        const accessComplete = updatedItem.emailStatus === 'Ready' && updatedItem.accessStatus === 'Ready'
        const completedAt = new Date().toISOString()
        journeyTasks = journeyTasks.map((task) => {
          const shouldComplete = task.id === 'workstation-laptop'
            ? laptopComplete
            : task.id === 'verify-email-access'
              ? accessComplete
              : null
          if (shouldComplete === null) return task
          return {
            ...task,
            status: shouldComplete ? 'Completed' : 'Not Started',
            isCompleted: shouldComplete,
            completedAt: shouldComplete ? task.completedAt || completedAt : null,
          }
        })
      }

      return { ...current, provisioning, journeyTasks }
    })
  }, [])

  const addProvisioning = useCallback((employee) => {
    setData((current) => {
      if (current.provisioning.some((item) => item.employeeId === employee.employeeId)) return current
      return {
        ...current,
        provisioning: [...current.provisioning, {
          id: `provisioning-${employee.employeeId}`,
          employeeId: employee.employeeId,
          name: employee.name,
          role: employee.jobTitle || employee.role || 'Not specified',
          department: employee.department || 'Not specified',
          due: new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short' }).format(new Date()),
          laptopStatus: 'Pending',
          emailStatus: 'Pending',
          accessStatus: 'Pending',
          requiredEquipment: 'Laptop, email account and system access',
        }],
      }
    })
  }, [])

  const clearProvisioning = useCallback(() => {
    setData((current) => {
      const completed = current.provisioning.filter((item) =>
        item.laptopStatus === 'Ready' &&
        item.emailStatus === 'Ready' &&
        item.accessStatus === 'Ready',
      )
      if (completed.length === 0 || completed.length !== current.provisioning.length) return current
      const handedOverAt = new Date().toISOString()
      const archived = completed.map((item) => ({
        ...item,
        id: `history-${item.employeeId}-${Date.now()}`,
        provisioningStatus: 'Completed',
        handedOverAt,
      }))
      return {
        ...current,
        provisioning: [],
        provisioningHistory: [...(current.provisioningHistory || []), ...archived],
      }
    })
  }, [])

  const assignEquipment = useCallback((employeeId, itUser) => {
    setData((current) => {
      const item = current.provisioning.find((record) => record.employeeId === employeeId)
      if (!item) return current
      const handedOverAt = new Date().toISOString()
      const completed = {
        ...item,
        id: `history-${employeeId}-${Date.now()}`,
        laptopStatus: 'Ready',
        emailStatus: 'Ready',
        accessStatus: 'Ready',
        provisioningStatus: 'Equipment Assigned',
        handedOverAt,
        assignedByUserId: itUser.id,
        assignedByName: itUser.name,
        requiredEquipment: item.requiredEquipment || 'Laptop, email account and system access',
      }
      return {
        ...current,
        provisioning: current.provisioning.filter((record) => record.employeeId !== employeeId),
        provisioningHistory: [...(current.provisioningHistory || []), completed],
        journeyTasks: current.journeyTasks.map((task) => {
          if (task.employeeId !== employeeId) return task
            const shouldComplete = task.id === 'workstation-laptop' ||
              task.id.endsWith('::workstation-laptop') ||
              task.templateId === 'workstation-laptop'
            const accessComplete = task.id === 'verify-email-access' ||
              task.id.endsWith('::verify-email-access') ||
              task.templateId === 'verify-email-access'
          if (!shouldComplete && !accessComplete) return task
          return { ...task, status: 'Completed', isCompleted: true, completedAt: task.completedAt || handedOverAt }
        }),
      }
    })
  }, [])

  const saveHodFeedback = useCallback((feedback) => {
    setData((current) => ({
      ...current,
      hodFeedback: [...(current.hodFeedback || []), {
        ...feedback,
        id: `hod-feedback-${feedback.employeeId}-${Date.now()}`,
        submittedAt: new Date().toISOString(),
      }],
    }))
  }, [])

  const saveEmployeeMessage = useCallback((message) => {
    setData((current) => {
      const duplicate = (current.employeeMessages || []).some((item) =>
        item.employeeId === message.employeeId &&
        item.subject === message.subject &&
        item.message === message.message &&
        Math.abs(new Date(item.submittedAt).getTime() - Date.now()) < 3000,
      )
      if (duplicate) return current
      return {
        ...current,
        employeeMessages: [{
          ...message,
          id: `employee-message-${message.employeeId}-${Date.now()}`,
          submittedAt: new Date().toISOString(),
          read: false,
          employeeResponseRead: false,
          response: '',
          respondedAt: null,
        }, ...(current.employeeMessages || [])],
      }
    })
  }, [])

  const sendBuddyMessage = useCallback((message) => {
    const { employeeId, buddyId, senderId, senderRole, senderName } = message
    const body = typeof message.body === 'string' ? message.body.trim() : ''
    if (
      !employeeId ||
      !buddyId ||
      !senderId ||
      !senderName?.trim() ||
      !body ||
      !['employee', 'buddy'].includes(senderRole) ||
      senderId !== (senderRole === 'employee' ? employeeId : buddyId)
    ) {
      console.warn('Rejected an invalid Buddy message.')
      return
    }

    const sentAt = new Date().toISOString()
    const messageId = `buddy-message-${employeeId}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    setData((current) => {
      if (current.buddyAssignments[employeeId] !== buddyId) {
        console.warn('Rejected a Buddy message for an unassigned conversation.')
        return current
      }
      return {
        ...current,
        buddyMessages: [...(current.buddyMessages || []), {
          id: messageId,
          employeeId,
          buddyId,
          senderId,
          senderRole,
          senderName: senderName.trim(),
          body,
          sentAt,
          readAt: null,
        }],
      }
    })
  }, [])

  const markBuddyMessagesRead = useCallback(({ employeeId, buddyId, readerId, readerRole }) => {
    const isParticipant = (
      (readerRole === 'employee' && readerId === employeeId) ||
      (readerRole === 'buddy' && readerId === buddyId)
    )
    if (!employeeId || !buddyId || !readerId || !isParticipant) {
      console.warn('Rejected an invalid Buddy conversation read request.')
      return
    }

    setData((current) => {
      if (current.buddyAssignments[employeeId] !== buddyId) {
        console.warn('Rejected a read request for an unassigned Buddy conversation.')
        return current
      }
      const buddyMessages = current.buddyMessages || []
      const hasUnreadMessages = buddyMessages.some((item) =>
        item.employeeId === employeeId &&
        item.buddyId === buddyId &&
        item.senderId !== readerId &&
        !item.readAt,
      )
      if (!hasUnreadMessages) return current

      const readAt = new Date().toISOString()
      return {
        ...current,
        buddyMessages: buddyMessages.map((item) =>
          item.employeeId === employeeId &&
          item.buddyId === buddyId &&
          item.senderId !== readerId &&
          !item.readAt
            ? { ...item, readAt }
            : item,
        ),
      }
    })
  }, [])

  const markEmployeeMessageRead = useCallback((messageId) => {
    setData((current) => ({
      ...current,
      employeeMessages: (current.employeeMessages || []).map((item) =>
        item.id === messageId ? { ...item, read: true } : item,
      ),
    }))
  }, [])

  const saveEmployeeMessageResponse = useCallback((messageId, response, hodDetails) => {
    setData((current) => ({
      ...current,
      employeeMessages: (current.employeeMessages || []).map((item) =>
        item.id === messageId ? {
          ...item,
          read: true,
          response,
          respondedAt: new Date().toISOString(),
          employeeResponseRead: false,
          hodId: hodDetails.hodId,
          hodName: hodDetails.hodName,
        } : item,
      ),
    }))
  }, [])

  const markEmployeeResponseRead = useCallback((employeeId) => {
    if (!employeeId) return
    setData((current) => {
      const employeeMessages = current.employeeMessages || []
      const hasUnreadResponse = employeeMessages.some((item) =>
        item.employeeId === employeeId && item.response && !item.employeeResponseRead,
      )
      if (!hasUnreadResponse) return current
      return {
        ...current,
        employeeMessages: employeeMessages.map((item) =>
          item.employeeId === employeeId && item.response
            ? { ...item, employeeResponseRead: true }
            : item,
        ),
      }
    })
  }, [])

  const saveHodApproval = useCallback((approval) => {
    setData((current) => {
      if ((current.hodApprovals || []).some((item) =>
        item.employeeId === approval.employeeId && item.milestoneDay === approval.milestoneDay,
      )) return current
      return {
        ...current,
        hodApprovals: [...(current.hodApprovals || []), {
          ...approval,
          id: `hod-approval-${approval.employeeId}-${approval.milestoneDay}-${Date.now()}`,
          approvedAt: new Date().toISOString(),
        }],
      }
    })
  }, [])

  const saveCheckinDraft = useCallback((weekKey, answers) => {
    setData((current) => ({
      ...current,
      checkinDrafts: { ...current.checkinDrafts, [weekKey]: answers },
    }))
  }, [])

  const submitCheckin = useCallback((submission) => {
    setData((current) => {
      const alreadySubmitted = current.checkIns.some((item) =>
        item.employeeId === submission.employeeId && item.weekKey === submission.weekKey,
      )
      if (alreadySubmitted) return current
      return {
        ...current,
        checkIns: [submission, ...current.checkIns],
        checkinDrafts: Object.fromEntries(
          Object.entries(current.checkinDrafts).filter(([weekKey]) => weekKey !== submission.weekKey),
        ),
      }
    })
  }, [])

  const updateCheckinReview = useCallback((id, reviewer, patch) => {
    setData((current) => ({
      ...current,
      checkIns: current.checkIns.map((item) => item.id === id ? {
        ...item,
        reviews: {
          ...item.reviews,
          [reviewer]: { ...item.reviews[reviewer], ...patch },
        },
      } : item),
    }))
  }, [])

  const saveBuddyObservation = useCallback((observation) => {
    setData((current) => ({
      ...current,
      buddyObservations: [{
        ...observation,
        id: `buddy-note-${Date.now()}`,
        createdAt: new Date().toISOString(),
      }, ...current.buddyObservations],
    }))
  }, [])

  const saveManagerReview = useCallback((review) => {
    setData((current) => ({
      ...current,
      managerReviews: [{
        ...review,
        id: `manager-review-${Date.now()}`,
        createdAt: new Date().toISOString(),
      }, ...current.managerReviews],
    }))
  }, [])

  const saveHandover = useCallback((handover) => {
    setData((current) => {
      if (current.handovers.some((record) => record.employeeId === handover.employeeId)) return current
      const handedOverAt = handover.handedOverAt || new Date().toISOString()
      const handoverId = handover.id || `handover-${handover.employeeId}-${Date.now()}`
      const idCardExists = [...(current.idCards || []), ...(current.idCardHistory || [])]
        .some((record) => record.employeeId === handover.employeeId)
      const idCard = idCardExists ? null : {
        id: `id-card-${handover.employeeId}`,
        employeeId: handover.employeeId,
        employeeName: handover.employeeName || '',
        employeeDepartment: handover.employeeDepartment || '',
        designation: handover.employeeJobTitle || '',
        employeeEmail: handover.employeeEmail || '',
        handoverId,
        handedOverAt,
        status: ID_CARD_STATUSES[0],
        informationVerified: false,
        photographAvailable: false,
        reviewRequired: false,
        createdAt: handedOverAt,
        updatedAt: handedOverAt,
        assignedAt: null,
        history: [{
          action: 'ID card record created after HR handover',
          changedAt: handedOverAt,
          changedByUserId: handover.hrUserId || null,
          changedByName: handover.hrName || null,
        }],
      }
      return {
        ...current,
        handovers: [...current.handovers, { ...handover, id: handoverId, handedOverAt, acknowledged: false }],
        idCards: idCard ? [...(current.idCards || []), idCard] : current.idCards || [],
      }
    })
  }, [])

  const updateIdCard = useCallback((employeeId, patch, actor) => {
    setData((current) => {
      const activeRecord = (current.idCards || []).find((record) => record.employeeId === employeeId)
      const archivedRecord = (current.idCardHistory || []).find((record) => record.employeeId === employeeId)
      const record = activeRecord || archivedRecord
      if (!record) return current

      const changedAt = new Date().toISOString()
      const changedFields = Object.keys(patch).filter((key) => record[key] !== patch[key])
      const acknowledgingHandoverReview = patch.reviewRequired === false &&
        record.reviewedHandoverId !== record.handoverId
      if (changedFields.length === 0 && !acknowledgingHandoverReview) return current
      const updatedRecord = {
        ...record,
        ...patch,
        updatedAt: changedAt,
        ...(patch.reviewRequired === false ? {
          reviewedAt: changedAt,
          reviewedByUserId: actor?.id || null,
          reviewedByName: actor?.name || null,
          reviewedHandoverId: record.handoverId,
        } : {}),
        history: [...record.history, {
          action: patch.reviewRequired === false
            ? 'Handover review acknowledged'
            : changedFields.includes('status')
              ? `Status changed to ${patch.status}`
              : changedFields.map((field) => field === 'informationVerified'
                ? 'Employee information verification updated'
                : 'Photograph availability updated').join('; '),
          changedAt,
          changedByUserId: actor?.id || null,
          changedByName: actor?.name || null,
        }],
      }

      if (patch.status === 'Assigned ID') {
        updatedRecord.assignedAt = changedAt
        return {
          ...current,
          idCards: (current.idCards || []).filter((item) => item.employeeId !== employeeId),
          idCardHistory: [...(current.idCardHistory || []).filter((item) => item.employeeId !== employeeId), updatedRecord],
        }
      }

      if (activeRecord) {
        return {
          ...current,
          idCards: current.idCards.map((item) => item.employeeId === employeeId ? updatedRecord : item),
        }
      }
      return {
        ...current,
        idCardHistory: current.idCardHistory.map((item) => item.employeeId === employeeId ? updatedRecord : item),
      }
    })
  }, [])

  const acknowledgeHandover = useCallback((employeeId, hodId) => {
    setData((current) => ({
      ...current,
      handovers: current.handovers.map((record) =>
        record.employeeId === employeeId && record.hodId === hodId
          ? {
            ...record,
            acknowledged: true,
            acknowledgedAt: new Date().toISOString(),
            acknowledgedByHodId: hodId,
          }
          : record,
      ),
    }))
  }, [])

  const markTourSeen = useCallback((userId) => {
    setData((current) => current.guidedToursSeen.includes(userId)
      ? current
      : { ...current, guidedToursSeen: [...current.guidedToursSeen, userId] })
  }, [])

  const resetDemoData = useCallback(() => setData(createDefaultDemoData()), [])

  const value = useMemo(() => ({
    data,
    storageWarning,
    updateJourneyTasks,
    updateEmployeeCelebratedDays,
    updateBuddyAssignment,
    updateProvisioning,
    addProvisioning,
    clearProvisioning,
    assignEquipment,
    saveHodFeedback,
    saveEmployeeMessage,
    sendBuddyMessage,
    markBuddyMessagesRead,
    markEmployeeMessageRead,
    saveEmployeeMessageResponse,
    markEmployeeResponseRead,
    saveHodApproval,
    saveCheckinDraft,
    submitCheckin,
    updateCheckinReview,
    saveBuddyObservation,
    saveManagerReview,
    saveHandover,
    updateIdCard,
    acknowledgeHandover,
    markTourSeen,
    resetDemoData,
  }), [
    data,
    storageWarning,
    updateJourneyTasks,
    updateEmployeeCelebratedDays,
    updateBuddyAssignment,
    updateProvisioning,
    addProvisioning,
    clearProvisioning,
    assignEquipment,
    saveHodFeedback,
    saveEmployeeMessage,
    sendBuddyMessage,
    markBuddyMessagesRead,
    markEmployeeMessageRead,
    saveEmployeeMessageResponse,
    markEmployeeResponseRead,
    saveHodApproval,
    saveCheckinDraft,
    submitCheckin,
    updateCheckinReview,
    saveBuddyObservation,
    saveManagerReview,
    saveHandover,
    updateIdCard,
    acknowledgeHandover,
    markTourSeen,
    resetDemoData,
  ])

  return <DemoDataContext.Provider value={value}>{children}</DemoDataContext.Provider>
}
