import {
  Activity, BriefcaseBusiness, CalendarDays, CheckSquare, ClipboardList, CreditCard, FileText,
  Gauge, Laptop, LayoutDashboard, MessageSquareText, ShieldCheck,
  Users, UserRoundCheck,
} from 'lucide-react'

export const roles = [
  { id: 'hr', label: 'CG HR Administrator', short: 'CG HR Admin', name: 'Amara Okafor', initials: 'AO', color: '#167c80', description: 'People operations and documentation' },
  { id: 'hod', label: 'Head of Department', short: 'HOD', name: 'David Mensah', initials: 'DM', color: '#7252a0', description: 'Team onboarding and approvals' },
  { id: 'it', label: 'Admin / IT', short: 'Admin / IT', name: 'Chloe Bennett', initials: 'CB', color: '#2563a6', description: 'Workplace and systems readiness' },
  { id: 'buddy', label: 'Assigned Buddy', short: 'Buddy', name: 'Kwame Boateng', initials: 'KB', color: '#af7621', description: 'Peer support and connection' },
  { id: 'employee', label: 'New Employee', short: 'New Employee', name: 'Nadia Owusu', initials: 'NO', color: '#c05a55', description: 'Your personal onboarding journey' },
]

export const roleNavigation = {
  hr: [
    { label: 'New Employee onboarding', title: 'New Employee Onboarding & Handover', icon: Users, page: 'employees' },
  ],
  hod: [
    { label: 'Employee Progress Chart', icon: LayoutDashboard, page: 'overview' },
    { label: 'Employee Approval Page', icon: CheckSquare, page: 'approvals' },
    { label: 'New Employee Feedback', icon: MessageSquareText, page: 'employee-feedback' },
    { label: 'Friday Check-in Reviews', icon: CalendarDays, page: 'checkins' },
  ],
  it: [
    { label: 'Equipment Provisioning Queue', icon: Laptop, page: 'provisioning' },
    { label: 'ID Card Processing', icon: CreditCard, page: 'id-cards' },
  ],
  buddy: [
    { label: 'Overview', icon: LayoutDashboard, page: 'overview' },
    { label: 'Messages', icon: MessageSquareText, page: 'buddy-messages' },
    { label: 'Check-ins', icon: UserRoundCheck, page: 'checkins' },
    { label: 'Weekly feedback', icon: MessageSquareText, page: 'weekly-feedback' },
  ],
  employee: [
    { label: 'My 90-Day Journey', icon: CalendarDays, page: 'onboarding-journey' },
    { label: 'Message Buddy', icon: MessageSquareText, page: 'buddy-messages' },
    { label: 'New Employee Feedback', icon: MessageSquareText, page: 'employee-feedback' },
  ],
}

export const metrics = {
  hod: [
    { label: 'Active onboarding', value: '8', delta: 'Across your department', tone: 'blue', icon: Users },
    { label: 'Completed', value: '16', delta: 'Year to date', tone: 'green', icon: CheckSquare },
    { label: 'Approvals waiting', value: '3', delta: 'Oldest request: 2 days', tone: 'amber', icon: ClipboardList },
    { label: 'Training completion', value: '78%', delta: 'Team average', tone: 'purple', icon: Gauge },
  ],
  it: [
    { label: 'Open provisioning', value: '9', delta: '3 ready to action', tone: 'blue', icon: Laptop },
    { label: 'Devices to prepare', value: '6', delta: '2 arriving this week', tone: 'amber', icon: BriefcaseBusiness },
    { label: 'Accounts created', value: '18', delta: 'This month', tone: 'green', icon: CheckSquare },
    { label: 'Access requests', value: '4', delta: 'Awaiting approval', tone: 'purple', icon: ShieldCheck },
  ],
  buddy: [
    { label: 'Assigned colleagues', value: '3', delta: 'Across 2 departments', tone: 'blue', icon: Users },
    { label: 'Check-ins this week', value: '5', delta: '2 still to schedule', tone: 'amber', icon: UserRoundCheck },
    { label: 'Feedback received', value: '4.8', delta: 'From 5 check-ins', tone: 'purple', icon: Activity },
  ],
}

export const employees = [
  { employeeId: 'employee-nadia-owusu', name: 'Nadia Owusu', role: 'People & Culture Associate', department: 'People & Culture', registeredAt: '2026-11-18', start: '24 Nov 2026', progress: 50, status: 'In progress', initials: 'NO', color: '#cb8d62' },
  { employeeId: 'employee-kofi-addo', name: 'Kofi Addo', role: 'Project Engineer', department: 'Engineering', registeredAt: '2026-11-19', start: '25 Nov 2026', progress: 42, status: 'In progress', initials: 'KA', color: '#6b8eb7' },
  { employeeId: 'employee-esi-nyarko', name: 'Esi Nyarko', role: 'Finance Analyst', department: 'Finance', registeredAt: '2026-11-20', start: '27 Nov 2026', progress: 86, status: 'On track', initials: 'EN', color: '#9b79a6' },
  { employeeId: 'employee-samuel-tetteh', name: 'Samuel Tetteh', role: 'Operations Coordinator', department: 'Operations', registeredAt: '2026-11-23', start: '30 Nov 2026', progress: 31, status: 'Needs attention', initials: 'ST', color: '#71a28d' },
  { employeeId: 'employee-abena-frimpong', name: 'Abena Frimpong', role: 'Brand Executive', department: 'Marketing', registeredAt: '2026-11-25', start: '02 Dec 2026', progress: 18, status: 'In progress', initials: 'AF', color: '#d08b82' },
]

export const activities = [
  { title: '90-Day Journey activities are ready', detail: 'Shared onboarding plan · People & Culture', time: 'Today', icon: ShieldCheck, color: 'green' },
  { title: 'IT access request submitted for Kofi Addo', detail: 'Admin / IT · Engineering', time: '48 min ago', icon: Laptop, color: 'blue' },
  { title: 'Offer documentation approved', detail: 'HR documentation · Esi Nyarko', time: '2 hours ago', icon: FileText, color: 'purple' },
  { title: 'Buddy check-in scheduled', detail: 'Kwame Boateng · Nadia Owusu', time: 'Yesterday', icon: UserRoundCheck, color: 'amber' },
]

export const onboardingTrend = [
  { month: 'Jun', started: 12, completed: 8 }, { month: 'Jul', started: 17, completed: 11 },
  { month: 'Aug', started: 14, completed: 13 }, { month: 'Sep', started: 21, completed: 16 },
  { month: 'Oct', started: 18, completed: 15 }, { month: 'Nov', started: 24, completed: 19 },
]

export const provisionItems = [
  { name: 'Kofi Addo', role: 'Project Engineer', department: 'Engineering', due: '25 Nov', laptop: 'Ready', email: 'In progress', access: 'Pending' },
  { name: 'Esi Nyarko', role: 'Finance Analyst', department: 'Finance', due: '27 Nov', laptop: 'In progress', email: 'Ready', access: 'Ready' },
  { name: 'Samuel Tetteh', role: 'Operations Coordinator', department: 'Operations', due: '30 Nov', laptop: 'Pending', email: 'Pending', access: 'Pending' },
]

export const employeeDocuments = [
  { title: 'Employment offer', type: 'Offer letter', status: 'Signed', date: '18 Nov 2026' },
  { title: 'Confidentiality agreement', type: 'Agreement', status: 'Signed', date: '20 Nov 2026' },
  { title: 'Employee handbook', type: 'Handbook', status: 'To review', date: '24 Nov 2026' },
]
