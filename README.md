# GPI Employee Onboarding — frontend demo

A responsive React and Vite prototype for Century Group's employee induction and onboarding experience. It uses fictional local demo data and React state persisted to this browser. Sign-in is simulated; there is no backend, database, external API, or secure authentication.

## Run and validate

```sh
npm install
npm run dev
npm run lint
npm run build
```

Open the local URL printed by Vite (normally `http://localhost:5173`). The root route redirects to `/login`; application pages are under `/app`.

## Demo accounts

The sign-in page starts with separate role tabs and saved account lists. Select an account to open its role dashboard, or register additional fictional accounts. The table below lists the five preloaded accounts and their public demo credentials; never reuse these values for a real account.

| Role | Demo email | Demo password |
| --- | --- | --- |
| CG HR Administrator | `amara.okafor@gpi.ng` | `GPI-HR-02` |
| Head of Department / Manager | `david.mensah@gpi.ng` | `GPI-MANAGER-03` |
| Admin / IT | `chloe.bennett@gpi.ng` | `GPI-IT-04` |
| Assigned Buddy | `kwame.boateng@gpi.ng` | `GPI-BUDDY-05` |
| New Employee | `nadia.owusu@gpi.ng` | `GPI-EMPLOYEE-06` |

Use **Switch Account** or **Add/Register Account** in the top-right profile menu to manage accounts from any dashboard. The manager keeps each role's list separate and supports search and role-specific registration. Employee, Buddy and HOD registrations use only these Department / Work Area choices: Engineering, Software Engineering, Front-End Developer, Back-End Developer and Automation. New employees can optionally be linked to a registered HOD; new Buddies are immediately available for employee Buddy assignment. Switching preserves the current session's remember-me setting and all saved workflow data. Each account always opens its assigned role; restricted routes redirect to that role's home page. **Logout** ends only the simulated session. A first-login guide can be skipped, dismissed, or restarted from the account menu.

## Connected demo workflows

- **New Employee:** Sign-in opens directly to My 90-Day Onboarding Journey. Select a day, complete eligible tasks, add notes and revisit earlier days; future-day tasks are locked. The journey includes the HSE induction, assigned Buddy panel and weekly check-in. Progress and first-time day celebrations are saved locally. The simulated resumption date is **24 November 2026**.
- **CG HR Administrator:** Use the single **New Employee Onboarding & Handover** page to search/filter registered demo employees, view their onboarding details, verify HSE from the employee's journey task, and confirm handover to the assigned HOD. HSE cannot be marked complete by HR; handover requires completed HSE and an assigned HOD.
- **Weekly check-ins:** The employee can save a draft and submit a weekly reflection. Buddy and Head of Department accounts can review, acknowledge and record follow-up plans. The employee can revisit their reports and review history from the journey.
- **Buddy:** The dashboard and colleague list show only employees currently assigned to that Buddy. Open a colleague’s progress, review their check-ins, acknowledge feedback and save onboarding observations or agreed actions.
- **Head of Department:** Review employee feedback, record milestone performance and development notes, and see HR handover approval and its timestamp for assigned employees.
- **Admin / IT:** Update laptop, email and system-access readiness. Nadia's linked journey activities update when readiness is marked complete.

The app also includes role dashboards, onboarding activity charts, searchable employee lists, notifications, a responsive sidebar and a demo guide. The five available roles are fixed, while the number of saved fictional accounts per role is not. Registered employees are added to HR's employee list and receive their own Day 1–90 task records. Existing static charts and some sample workforce metrics are illustrative.

## Local persistence and reset

Workflow data is stored in browser `localStorage` under `gpi-onboarding-demo-data` with a schema version. This includes journey tasks and celebrations, Buddy assignments keyed by employee ID, confirmed HR handovers, drafts, submitted check-ins and reviews, provisioning, Buddy observations, manager reviews and guided-tour state. Registered accounts are stored separately under `gpi-onboarding-registered-accounts`, so resetting workflow data or logging out does not remove them. Demo passwords are retained locally only to simulate sign-in; this is not secure authentication and should never be used for real credentials. HSE completion is read only from the employee's Day 1 journey task; the old separate checklist/readiness values are not used. Versions 3–5 migrate while retaining valid onboarding data, removing obsolete duplicate checklist/readiness values and adding the HSE journey task where needed. Missing or malformed saved data is handled with a warning and sample defaults; storage failures are logged and displayed.

The sign-in session is stored separately. With **Remember me on this device** selected, it uses `localStorage` and can be restored after the browser is closed. Otherwise it uses `sessionStorage` and survives refreshes in the current tab. Switching accounts keeps the active session's persistence choice. Logging out clears only the session and keeps workflow data. Use **Settings → Reset local demo data** to restore workflow values to defaults; this does not sign you out.

No personal or production data should be entered. Clearing this browser's site data also clears the locally saved demo workspace.

## Project structure

- `src/components/layout/` — application shell, role navigation and account menu
- `src/components/dashboard/` — shared role welcome banner and employee Buddy assignment card
- `src/components/feedback/` — employee weekly check-in and reviewer inbox
- `src/components/ui/` — reusable panel, progress, status and dialog primitives
- `src/context/` — shared React demo-data provider and hook
- `src/data/mockData.js` — dashboard content, roles and navigation
- `src/data/demoUsers.js` — preloaded fictional accounts and simulated sign-in
- `src/data/accountStore.js` — role-specific account registration and LocalStorage persistence
- `src/data/demoStore.js` — versioned browser persistence and session helpers
- `src/data/onboardingMockData.js` — structured Day 1–90 activity and milestone schedule
- `src/pages/` — sign-in, role dashboards, the HR handover workflow and the day-by-day onboarding journey
- `src/routes/AppRoutes.jsx` — login/session handling, route protection and workflow wiring
- `src/utils/` — shared formatting and onboarding progress helpers

Tailwind CSS is configured alongside reusable Radix UI-based components and Lucide icons. All workflows remain frontend-only.
