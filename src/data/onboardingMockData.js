export const onboardingStartDate = '2026-11-24'
export const HSE_INDUCTION_TASK_ID = 'hse-induction'

function scheduledDateForDay(day) {
  const date = new Date(`${onboardingStartDate}T12:00:00`)
  date.setDate(date.getDate() + day - 1)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function onboardingTask(id, title, description, onboardingDay, category, assignedTo, priority = 'Medium', status = 'Not Started', notes = '') {
  const scheduledDate = scheduledDateForDay(onboardingDay)
  const durationByCategory = {
    'Orientation': '60 min',
    'People & culture': '45 min',
    'Equipment & access': '30 min',
    'Company induction': '45 min',
    'Health & safety': '45 min',
    'Your details': '20 min',
    'Planning & goals': '30 min',
    'Role & department': '60 min',
    'Practical learning': '60 min',
    'Learning & development': '45 min',
    'Check-ins & feedback': '30 min',
    'Progress review': '45 min',
    'Projects & assignments': '60 min',
    'Tools & systems': '45 min',
    'Programme completion': '30 min',
  }
  const isCompleted = status === 'Completed'
  return {
    id,
    title,
    description,
    onboardingDay,
    scheduledDate,
    category,
    owner: assignedTo,
    assignedTo,
    estimatedDuration: durationByCategory[category] || '30 min',
    resourceLink: null,
    priority,
    status,
    isCompleted,
    notes,
    completedAt: isCompleted ? `${scheduledDate}T15:00:00` : null,
  }
}

export const onboardingMilestones = [
  { day: 1, label: 'Welcome', title: 'Welcome to GPI' },
  { day: 5, label: 'First week', title: 'First-week orientation' },
  { day: 14, label: 'Learning review', title: 'Day 14 learning review' },
  { day: 30, label: 'Formal evaluation', title: 'Day 30 formal evaluation' },
  { day: 45, label: 'Development check', title: 'Day 45 development check' },
  { day: 60, label: 'Formal evaluation', title: 'Day 60 formal evaluation' },
  { day: 75, label: 'Final-stage review', title: 'Day 75 final-stage review' },
  { day: 90, label: 'Readiness', title: 'Day 90 completion and readiness' },
]

export const onboardingTasks = [
  onboardingTask('welcome-orientation', 'Welcome and orientation', 'Meet HR, get settled, and receive a guided introduction to the GPI workplace and the first-day schedule.', 1, 'Orientation', 'HR', 'High', 'Completed'),
  onboardingTask(HSE_INDUCTION_TASK_ID, 'Complete HSE induction', 'Review workplace health, safety and environmental guidance, and confirm you understand how to work safely at GPI.', 1, 'Health & safety', 'New Employee', 'High'),
  onboardingTask('meet-leadership-team', 'Meet the MD, HOD, Buddy and GPI team', 'Meet the Managing Director, Head of Department, assigned Buddy and immediate GPI colleagues.', 1, 'People & culture', 'Head of Department', 'High', 'Completed'),
  onboardingTask('workstation-laptop', 'Workstation allocation and laptop collection', 'Receive your workstation and laptop, and confirm the equipment is ready for use.', 1, 'Equipment & access', 'Admin/IT', 'High', 'Overdue'),
  onboardingTask('verify-email-access', 'Verify email and system access', 'Sign in to your company email and required systems with support from Admin/IT; report any access gaps.', 1, 'Equipment & access', 'Admin/IT', 'High', 'Overdue'),
  onboardingTask('intranet-introduction', 'Company and GPI intranet introduction', 'Explore the Century Group and GPI intranet, key information hubs, policies and communication channels.', 1, 'Company induction', 'HR'),
  onboardingTask('gpi-mandate-objectives', 'GPI mandate and objectives', 'Review GPI’s mandate, organisational objectives and how your role contributes to the wider group.', 1, 'Company induction', 'Head of Department', 'High'),
  onboardingTask('employee-introduction-form', 'Complete employee profile and introduction form', 'Add your profile information and prepare a short introduction to share with your colleagues.', 1, 'Your details', 'New Employee', 'Medium', 'In Progress'),
  onboardingTask('onboarding-expectations', 'Review onboarding expectations', 'Discuss the Day 1–90 plan, support contacts, check-in rhythm and what success looks like during onboarding.', 1, 'Planning & goals', 'HR'),

  onboardingTask('department-overview', 'Department overview and organisational structure', 'Learn the department structure, responsibilities, objectives, key collaborators, tools and systems.', 2, 'Role & department', 'Head of Department', 'High'),
  onboardingTask('department-sops', 'Review departmental SOPs and workflows', 'Walk through the standard operating procedures, core workflows and role-specific responsibilities.', 3, 'Role & department', 'Head of Department', 'High'),
  onboardingTask('practical-shadowing', 'Practical demonstrations and shadowing', 'Observe real work, complete supervised exercises and ask your Buddy questions while shadowing the team.', 4, 'Practical learning', 'Buddy'),
  onboardingTask('training-assessment-week-one', 'First-week training assessment', 'Review the key learning from Week 1 and identify topics that need more practice or clarification.', 5, 'Learning & development', 'Head of Department', 'High'),
  onboardingTask('buddy-checkin-day-five', 'Buddy check-in and questions', 'Have a dedicated check-in with your Buddy to discuss how your first week has gone and any support needed.', 5, 'Check-ins & feedback', 'Buddy'),
  onboardingTask('manager-review-week-one', 'Manager review: first week', 'Meet with your manager to review orientation, early objectives and priorities for Week 2.', 5, 'Progress review', 'Head of Department', 'High'),

  onboardingTask('continued-training', 'Continue role-specific training', 'Continue guided learning and practise the knowledge and processes introduced during the first week.', 6, 'Learning & development', 'New Employee'),
  onboardingTask('project-introduction', 'Introduction to current department projects', 'Get context on active projects, project goals, stakeholders, timelines and your likely contribution.', 7, 'Projects & assignments', 'Head of Department'),
  onboardingTask('practical-task-demonstration', 'Demonstrate a practical role task', 'Work through a representative task with a colleague and receive guidance on expected quality and process.', 8, 'Practical learning', 'Buddy'),
  onboardingTask('tools-software-processes', 'Practise tools, software and work processes', 'Use the tools and software required for your role and follow the relevant work processes with support.', 9, 'Tools & systems', 'New Employee'),
  onboardingTask('buddy-checkin-week-two', 'Week 2 Buddy check-in', 'Discuss your progress, confidence with tools and any questions arising from practical work.', 9, 'Check-ins & feedback', 'Buddy'),
  onboardingTask('employee-feedback-week-two', 'Share Week 2 employee feedback', 'Tell HR or your manager what is working well and where the onboarding experience could be improved.', 10, 'Check-ins & feedback', 'New Employee'),
  onboardingTask('training-gaps-week-two', 'Identify training gaps and support needs', 'Agree any additional training, demonstrations or resources that would help you progress.', 10, 'Learning & development', 'Head of Department'),
  onboardingTask('week-two-review', 'Week 2 training and progress review', 'Review training completed, project understanding and agreed next steps for the remainder of the first month.', 10, 'Progress review', 'Head of Department', 'High', 'Pending Review'),

  onboardingTask('guided-assignment', 'Begin a guided departmental assignment', 'Complete a scoped assignment with clear guidance, milestones and feedback from your manager or Buddy.', 11, 'Projects & assignments', 'Head of Department'),
  onboardingTask('departmental-meeting', 'Attend a departmental meeting', 'Join a regular team meeting, learn how updates and decisions are shared, and contribute where appropriate.', 12, 'Role & department', 'New Employee'),
  onboardingTask('independent-learning', 'Complete independent learning time', 'Use protected learning time to revisit onboarding materials and record questions for your next check-in.', 13, 'Learning & development', 'New Employee'),
  onboardingTask('day-fourteen-sop-check', 'Day 14 progress check: apply an SOP', 'Discuss how you are applying departmental SOPs and identify anything that remains unclear.', 14, 'Progress review', 'Head of Department', 'High'),
  onboardingTask('buddy-checkin-day-eighteen', 'Buddy check-in: settling into the team', 'Check in on your experience, relationships and confidence as you take on more work.', 18, 'Check-ins & feedback', 'Buddy'),
  onboardingTask('day-twenty-one-progress', 'Day 21 progress and feedback check', 'Review your progress, share employee feedback and agree support actions for the final part of Month 1.', 21, 'Progress review', 'Head of Department', 'High'),
  onboardingTask('independent-sop-application', 'Apply an SOP independently', 'Complete a suitable work activity using the relevant SOP and note any questions for your manager.', 24, 'Practical learning', 'New Employee'),
  onboardingTask('buddy-checkin-day-twenty-five', 'Buddy check-in: Month 1 support', 'Discuss workload, team connection and any practical support needed before the Day 30 review.', 25, 'Check-ins & feedback', 'Buddy'),
  onboardingTask('weekly-progress-review-month-one', 'Weekly progress review', 'Review assignment progress, learning goals and next steps with your manager.', 28, 'Progress review', 'Head of Department'),
  onboardingTask('day-thirty-manager-evaluation', 'Day 30 manager evaluation', 'Complete the first-month evaluation covering role understanding, learning progress, feedback and objectives for Days 31–60.', 30, 'Progress review', 'Head of Department', 'High'),

  onboardingTask('project-participation', 'Participate in a department project', 'Take an agreed role in a live project and understand how your work contributes to its outcomes.', 32, 'Projects & assignments', 'Head of Department'),
  onboardingTask('assigned-responsibilities', 'Take on assigned responsibilities', 'Begin managing agreed responsibilities with appropriate supervision and clear escalation routes.', 35, 'Projects & assignments', 'New Employee', 'High'),
  onboardingTask('performance-learning-review-day-forty', 'Performance and learning review', 'Review delivery, strengths, learning needs and progress against the objectives agreed at Day 30.', 40, 'Progress review', 'Head of Department'),
  onboardingTask('buddy-support-day-forty-two', 'Buddy support check-in', 'Use a Buddy check-in to reflect on your growing independence and raise any remaining questions.', 42, 'Check-ins & feedback', 'Buddy'),
  onboardingTask('day-forty-five-kpi-review', 'Day 45 KPI and skills review', 'Review early KPI progress and identify skills-development actions with your manager.', 45, 'Progress review', 'Head of Department', 'High'),
  onboardingTask('day-forty-five-evaluation', 'Day 45 midpoint evaluation', 'Capture manager feedback, employee feedback and agreed development actions for the next stage.', 45, 'Progress review', 'Head of Department', 'High'),
  onboardingTask('skills-development', 'Complete a targeted skills-development activity', 'Complete an agreed learning activity that supports the skills needed for your role and current assignments.', 50, 'Learning & development', 'New Employee'),
  onboardingTask('project-responsibility-review', 'Review project contribution and responsibilities', 'Check project outcomes, quality of work and whether your responsibilities remain well scoped.', 55, 'Projects & assignments', 'Head of Department'),
  onboardingTask('day-sixty-learning-review', 'Day 60 performance and learning review', 'Assess progress, KPI direction, skills development and any further Buddy or manager support required.', 60, 'Progress review', 'Head of Department', 'High'),
  onboardingTask('day-sixty-employee-feedback', 'Day 60 employee feedback', 'Share feedback on role clarity, training, workload and support ahead of the final onboarding month.', 60, 'Check-ins & feedback', 'New Employee'),

  onboardingTask('day-sixty-two-assignment', 'Take ownership of a further assignment', 'Plan and deliver an agreed assignment, keeping your manager updated on progress and any blockers.', 62, 'Projects & assignments', 'New Employee'),
  onboardingTask('performance-monitoring', 'Review performance against agreed objectives', 'Monitor progress against responsibilities and KPIs, and raise any risks early with your manager.', 68, 'Progress review', 'Head of Department'),
  onboardingTask('skills-knowledge-assessment', 'Complete skills and knowledge assessment', 'Review role-specific knowledge and demonstrate the core skills required for your responsibilities.', 72, 'Learning & development', 'Head of Department', 'High'),
  onboardingTask('day-seventy-five-self-assessment', 'Day 75 employee self-assessment', 'Reflect on achievements, challenges, role confidence and development priorities before the final evaluation.', 75, 'Progress review', 'New Employee', 'High'),
  onboardingTask('day-seventy-five-progress-check', 'Day 75 progress check', 'Review readiness, open support actions and progress against the Day 90 completion criteria.', 75, 'Progress review', 'Head of Department', 'High'),
  onboardingTask('day-seventy-five-manager-assessment', 'Manager readiness assessment', 'Assess performance, role fit, objectives and readiness for the end of the structured onboarding programme.', 78, 'Progress review', 'Head of Department', 'High'),
  onboardingTask('buddy-final-feedback', 'Buddy final feedback', 'Capture final Buddy feedback on integration, support and practical development recommendations.', 82, 'Check-ins & feedback', 'Buddy'),
  onboardingTask('day-ninety-final-evaluation', 'Day 90 final onboarding evaluation', 'Complete the final review of objectives, performance, learning, employee feedback and outstanding actions.', 90, 'Progress review', 'Head of Department', 'High'),
  onboardingTask('day-ninety-readiness-assessment', 'Confirm manager readiness assessment', 'Confirm readiness, document any continuing development plan and agree ongoing check-in ownership.', 90, 'Progress review', 'Head of Department', 'High'),
  onboardingTask('programme-completion', 'Complete the onboarding programme', 'Acknowledge completion of the structured Day 1–90 programme and record any final notes or follow-up actions.', 90, 'Programme completion', 'HR', 'High'),
]
