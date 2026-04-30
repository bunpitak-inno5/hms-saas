# HMS Web Detailed Task List

> รายละเอียด subtasks สำหรับแต่ละ module - สำหรับนำไปสร้าง task ในโปรแกรม task management

---

## [1] Web Core Setup - Subtasks

| ID  | Subtask                          | Description                           | Files                      |
|-----|----------------------------------|---------------------------------------|----------------------------|
| 1.1 | Initialize Vite + React Project  | Create Vite project with React + TypeScript | vite.config.ts, tsconfig.json |
| 1.2 | Install MUI Dependencies         | Install @mui/material, @mui/icons-material, @emotion | package.json               |
| 1.3 | Install MobX                     | Install mobx, mobx-react-lite         | package.json               |
| 1.4 | Install React Router v7          | Install react-router-dom v7           | package.json               |
| 1.5 | Install Toolpad Core             | Install @toolpad/core for DashboardLayout | package.json           |
| 1.6 | Install Additional Dependencies  | React Hook Form, Axios, Day.js, Recharts, Notistack | package.json     |
| 1.7 | Setup Project Structure          | Create folders: features/, components/, services/, layout/, constants/, types/, utils/ | src/               |
| 1.8 | Create Main Entry Point          | Setup main.tsx with React root        | src/main.tsx               |
| 1.9 | Create App Component             | Root App.tsx with Router provider     | src/App.tsx                |
| 1.10| Setup React Router               | Configure routes in router.tsx        | src/router.tsx             |
| 1.11| Create Layout Component          | DashboardLayout wrapper with Toolpad  | src/layout/index.tsx       |
| 1.12| Setup Navigation Constants       | Define menu structure                 | src/constants/navigation.tsx |
| 1.13| Create ApiService Base           | Axios instance with base config       | src/services/ApiService.ts |
| 1.14| Create EventBusService           | Event bus for app-wide events         | src/services/EventBusService.ts |
| 1.15| Setup TypeScript Types           | Base types and interfaces             | src/types/index.ts         |
| 1.16| Configure Vite                   | Proxy, aliases, plugins               | vite.config.ts             |
| 1.17| Setup ESLint Config              | ESLint + TypeScript rules             | eslint.config.js           |
| 1.18| Create Global Styles             | Base CSS styles                       | src/index.css, src/App.css |

---

## [2] Auth & Roles UI - Subtasks

| ID  | Subtask                          | Description                           | Files                      |
|-----|----------------------------------|---------------------------------------|----------------------------|
| 2.1 | Create Login Page                | Login form with email/password        | src/pages/Login.tsx        |
| 2.2 | Implement Auth Context           | React context for auth state          | -        | not-started | src/contexts/AuthContext.tsx|
| 2.3 | Create Protected Route           | Route guard for authenticated users   | -        | not-started | src/components/ProtectedRoute.tsx|
| 2.4 | Implement Token Storage          | LocalStorage/Cookie management        | src/utils/auth.ts          |
| 2.5 | Create Role-based Components     | Show/hide based on user role          | -        | not-started | src/components/RoleGuard.tsx|
| 2.6 | Implement Logout Function        | Clear token and redirect              | -        | not-started | src/services/auth.service.ts|
| 2.7 | Create User Management UI        | User list, create, edit, delete       | src/pages/Users/           |
| 2.8 | Add Auth Error Handling          | Display auth errors                   | src/utils/errors.ts        |

---

## [3] Dashboard UI - Subtasks

| ID  | Subtask                          | Description                           | Files                      |
|-----|----------------------------------|---------------------------------------|----------------------------|
| 3.1 | Create Dashboard Layout          | Dashboard page structure              | src/pages/Dashboard/       |
| 3.2 | Create Metrics Cards             | Revenue, occupancy, available rooms   | -        | not-started | src/components/MetricsCard.tsx|
| 3.3 | Create Occupancy Chart           | Line/bar chart for occupancy rate     | -        | not-started | src/components/OccupancyChart.tsx|
| 3.4 | Create Revenue Chart             | Revenue trends visualization          | -        | not-started | src/components/RevenueChart.tsx|
| 3.5 | Create Today's Activity Widget   | Check-ins/outs today                  | -        | not-started | src/components/TodayActivity.tsx|
| 3.6 | Implement Data Fetching          | API calls for dashboard data          | -        | not-started | src/services/dashboard.service.ts|
| 3.7 | Add Loading States               | Skeleton loaders                      | -        | not-started | src/components/DashboardSkeleton.tsx|
| 3.8 | Add Error Handling               | Error boundaries and messages         | -        | not-started | src/components/DashboardError.tsx|
| 3.9 | Implement Auto-refresh           | Refresh data periodically             | src/hooks/useDashboard.ts  |

---

## [4] Room Management UI - Subtasks

| ID  | Subtask                          | Description                           | Status      | Files                      |
|-----|----------------------------------|---------------------------------------|-------------|----------------------------|
| 4.1 | Create Room List Page            | Room management main page             | completed   | src/features/FrontDesk/Views/RoomManagementView.tsx |
| 4.2 | Create Room Status Grid          | Grid display with 6 status cards      | completed   | src/features/FrontDesk/Views/RoomManagementView.tsx |
| 4.3 | Create Room Card Component       | Individual room card with status badge, avatar, guest info | completed | src/features/FrontDesk/Components/RoomCard.tsx |
| 4.4 | Implement Status Colors          | Color coding by 6 UI statuses         | completed   | src/features/FrontDesk/constants/roomStatus.tsx |
| 4.5 | Create Room Detail Modal         | View room details with cards layout   | completed   | src/features/FrontDesk/Components/RoomDetailModal.tsx |
| 4.6 | Create Room Form                 | Create/edit room form dialog          | completed   | src/features/FrontDesk/Components/RoomFormDialog.tsx |
| 4.7 | Implement Grid Filters           | Filter by status, floor, type + search | completed  | src/features/FrontDesk/Views/RoomManagementView.tsx |
| 4.8 | Implement Grid Density Toggle    | 4 sizes: xsmall, small, medium, large | completed   | src/features/FrontDesk/Components/GridDensityIcon.tsx |
| 4.9 | Implement Quick Actions          | Check-in, check-out, reserve, maintenance | completed | src/features/FrontDesk/Services/RoomManagementService.ts |
| 4.10| Dark Mode Support                | All components support dark mode      | completed   | All FrontDesk components |

---

## [5] Reservations UI - Subtasks

| ID  | Subtask                          | Description                           | Status      | Files                      |
|-----|----------------------------------|---------------------------------------|-------------|----------------------------|
| 5.1 | Create Reservation List Page     | Table view with summary cards, filters, search | completed | src/features/FrontDesk/Views/ReservationsView.tsx |
| 5.2 | Create Reservation Detail Dialog | View full reservation details         | completed | src/features/FrontDesk/Components/ReservationDetailDialog.tsx |
| 5.3 | Create Reservation Form Dialog   | Create/edit reservation form          | completed | src/features/FrontDesk/Components/ReservationFormDialog.tsx |
| 5.4 | Create ReservationsStore         | MobX store with mock data             | completed | src/stores/ReservationsStore.ts |
| 5.5 | Create ReservationService        | Business logic and API integration    | completed | src/features/FrontDesk/Services/ReservationService.ts |

---

## [6] Check-in UI - Subtasks

| ID  | Subtask                          | Description                           | Status      | Files                      |
|-----|----------------------------------|---------------------------------------|-------------|----------------------------|
| 6.1 | Create Check-in View             | Compact 2-column layout with reservation integration | completed | src/features/FrontDesk/Views/CheckinView.tsx |
| 6.2 | Create CheckinStore              | MobX store with form data, validation, LPR placeholder | completed | src/stores/CheckinStore.ts |
| 6.3 | Create CheckinController         | Controller with room/reservation loading | completed | src/features/FrontDesk/Controllers/CheckinController.tsx |
| 6.4 | Reservation Integration          | Load today's reservations, auto-fill form | completed | CheckinController.tsx, CheckinStore.ts |
| 6.5 | License Plate Input (Phase 2)    | Manual input with LPR camera placeholder | completed | CheckinView.tsx (LPR ready for Phase 2) |

---

## [7] Check-out UI - Subtasks

| ID  | Subtask                          | Description                           | Files                      |
|-----|----------------------------------|---------------------------------------|----------------------------|
| 7.1 | Create Check-out Page            | Check-out main page                   | completed   | src/features/FrontDesk/Views/CheckoutView.tsx |
| 7.2 | Multi-step Check-out Flow        | Stepper: Select Room → Inspection → Payment → Success | completed   | src/features/FrontDesk/Views/CheckoutView.tsx |
| 7.3 | Inspection Integration           | Trigger inspection, show dialog, sync with checkout | completed   | src/features/RoomOperations/Components/InspectionDialog.tsx, src/stores/CheckoutStore.ts, src/stores/InspectionStore.ts |
| 7.4 | Payment & Success Screen         | Payment dialog, show success, close session | completed   | src/features/FrontDesk/Components/PaymentDialog.tsx, src/features/FrontDesk/Views/CheckoutView.tsx |

---

## [8] Room Transfer UI - Subtasks

| ID  | Subtask                          | Description                           | Files                      |
|-----|----------------------------------|---------------------------------------|----------------------------|
| 8.1 | Create Room Transfer Page        | Room transfer main page               | src/pages/Transfer/        |
| 8.2 | Create Guest Selector            | Select guest/reservation to transfer  | src/components/TransferGuestSelector.tsx|
| 8.3 | Create Current Room Display      | Show current room details             | src/components/CurrentRoomInfo.tsx|
| 8.4 | Create Target Room Selector      | Select available target room          | src/components/TargetRoomSelector.tsx|
| 8.5 | Create Transfer Reason Field     | Optional reason textarea              | src/components/TransferReason.tsx|
| 8.6 | Create Transfer Summary          | Review transfer details               | src/components/TransferSummary.tsx|
| 8.7 | Implement Submit Handler         | POST /transfer API call               | src/services/transfer.service.ts|
| 8.8 | Add Validation                   | Validate target room availability     | src/validation/transfer.ts |
| 8.9 | Add Success Notification         | Show transfer success message         | src/hooks/useNotification.ts|

---

## [9] Room Inspection UI - Subtasks

| ID  | Subtask                          | Description                           | Files                      |
|-----|----------------------------------|---------------------------------------|----------------------------|
| 9.1 | Create Inspection View           | Room inspection card grid, filter, empty state | completed   | src/features/RoomOperations/Views/InspectionView.tsx |
| 9.2 | Inspection Dialog & Form         | Minibar/damage/notes form, theme-aware | completed   | src/features/RoomOperations/Components/InspectionDialog.tsx |
| 9.3 | Checkout Integration             | Inspection task links to checkout     | completed   | src/stores/CheckoutStore.ts, src/stores/InspectionStore.ts |

---

## [10] Housekeeping UI - Subtasks

| ID   | Subtask                          | Description                           | Files                      |
|------|----------------------------------|---------------------------------------|----------------------------|
| 10.1 | Create Housekeeping Page         | Housekeeping main page                | src/pages/Housekeeping/    |
| 10.2 | Create Task Dashboard            | Overview with tabs                    | src/components/TaskDashboard.tsx|
| 10.3 | Create Pending Tasks Tab         | List of pending cleaning tasks        | src/components/PendingTasks.tsx|
| 10.4 | Create In-Progress Tasks Tab     | Currently cleaning rooms              | src/components/InProgressTasks.tsx|
| 10.5 | Create Completed Tasks Tab       | Finished tasks                        | src/components/CompletedTasks.tsx|
| 10.6 | Create Task Card                 | Individual task display               | src/components/TaskCard.tsx|
| 10.7 | Create Status Update Buttons     | Start, complete buttons               | src/components/TaskActions.tsx|
| 10.8 | Create Room Status Grid          | Visual grid for cleaning status       | src/components/CleaningGrid.tsx|
| 10.9 | Create Task Filters              | Filter by status, floor, assigned     | src/components/TaskFilters.tsx|
| 10.10| Implement Task Assignment        | Assign to housekeeper                 | src/components/AssignTask.tsx|

---

## [11] Maintenance UI - Subtasks

| ID   | Subtask                          | Description                           | Files                      |
|------|----------------------------------|---------------------------------------|----------------------------|
| 10.1 | Create Maintenance Page          | Maintenance main page                 | src/pages/Maintenance/     |
| 10.2 | Create Task List                 | MUI DataGrid with tasks               | src/components/MaintenanceTable.tsx|
| 10.3 | Create Task Form                 | Create/edit maintenance task          | src/components/MaintenanceForm.tsx|
| 10.4 | Create Priority Selector         | Low, medium, high, urgent             | src/components/PrioritySelector.tsx|
| 10.5 | Create Task Type Selector        | Repair, replacement, inspection       | src/components/TaskTypeSelector.tsx|
| 10.6 | Create Room Selector             | Select room for maintenance           | src/components/MaintenanceRoomSelector.tsx|
| 10.7 | Create Photo Upload              | Upload task photos                    | src/components/MaintenancePhotoUpload.tsx|
| 10.8 | Create Status Update Dialog      | Change task status                    | src/components/MaintenanceStatusDialog.tsx|
| 10.9 | Implement Task Filters           | Filter by status, priority, type      | src/components/MaintenanceFilters.tsx|
| 10.10| Create Task Assignment           | Assign to maintenance staff           | src/components/AssignMaintenance.tsx|
| 10.11| Implement Cost Tracking          | Track estimated vs actual cost        | src/components/CostTracking.tsx|

---

## [12] Invoice & Payment UI - Subtasks

| ID   | Subtask                          | Description                           | Files                      |
|------|----------------------------------|---------------------------------------|----------------------------|
| 12.1 | Create Invoice Dialog Component  | Modal dialog to display invoice       | src/components/InvoiceDialog.tsx|
| 12.2 | Create Invoice Header            | Guest name, room, dates               | src/components/InvoiceHeader.tsx|
| 12.3 | Create Invoice Items Table       | Room + consumption + damage charges   | src/components/InvoiceItemsTable.tsx|
| 12.4 | Create Payment Form (in dialog)  | Payment method selector + amount      | src/components/PaymentFormDialog.tsx|
| 12.5 | Create Payment Method Buttons    | Cash, credit card, transfer buttons   | src/components/PaymentMethods.tsx|
| 12.6 | Create Invoice Total Display     | Total amount with breakdown           | src/components/InvoiceTotal.tsx|
| 12.7 | Implement Submit Payment Handler | POST /payments API call               | src/services/payment.service.ts|
| 12.8 | Create Print Invoice Button      | Print receipt                         | src/utils/printInvoice.ts  |
| 12.9 | Add Payment Validation           | Validate amount, method               | src/validation/payment.ts  |

---

## [13] Settings UI - Subtasks

| ID   | Subtask                          | Description                           | Files                      |
|------|----------------------------------|---------------------------------------|----------------------------|
| 13.1 | Create Settings Layout           | Settings page with tabs/sections      | src/pages/Settings/        |
| 13.2 | Create Room Types Management     | CRUD for room types                   | src/pages/Settings/RoomTypes/|
| 13.3 | Create Room Type Form            | Create/edit room type                 | src/components/RoomTypeForm.tsx|
| 13.4 | Create Rate Management           | Pricing rules and rates               | src/components/RateManagement.tsx|
| 13.5 | Create Products Management       | CRUD for minibar items                | src/pages/Settings/Products/|
| 13.6 | Create Product Form              | Create/edit product                   | src/components/ProductForm.tsx|
| 13.7 | Create Damage Items Management   | CRUD for damage item types            | src/pages/Settings/DamageItems/|
| 13.8 | Create Damage Item Form          | Create/edit damage item               | src/components/DamageItemForm.tsx|
| 13.9 | Create User Management           | CRUD for users                        | src/pages/Settings/Users/  |
| 13.10| Create User Form                 | Create/edit user with roles           | src/components/UserForm.tsx|
| 13.11| Create Property Settings         | Hotel info, timezone, currency        | src/pages/Settings/Property/|

---

## [14] Reports UI - Subtasks

| ID   | Subtask                          | Description                           | Files                      |
|------|----------------------------------|---------------------------------------|----------------------------|
| 14.1 | Create Reports Layout            | Reports page with navigation          | src/pages/Reports/         |
| 14.2 | Create Revenue Report Page       | Revenue report main page              | src/pages/Reports/Revenue/ |
| 14.3 | Create Revenue Chart             | Bar/line chart for revenue            | src/components/RevenueChart.tsx|
| 14.4 | Create Revenue Table             | Detailed revenue data table           | src/components/RevenueTable.tsx|
| 14.5 | Create Occupancy Report Page     | Occupancy report main page            | src/pages/Reports/Occupancy/|
| 14.6 | Create Occupancy Chart           | Area chart for occupancy              | src/components/OccupancyReportChart.tsx|
| 14.7 | Create ADR & RevPAR Display      | Key metrics display                   | src/components/HotelMetrics.tsx|
| 14.8 | Create Audit Logs Page           | Audit logs main page                  | src/pages/Reports/AuditLogs/|
| 14.9 | Create Audit Logs Table          | MUI DataGrid with logs                | src/components/AuditLogsTable.tsx|
| 14.10| Create Date Range Picker         | Date range selector for reports       | src/components/ReportDatePicker.tsx|
| 14.11| Create Export Buttons            | CSV/PDF export buttons                | src/components/ExportButtons.tsx|
| 14.12| Implement CSV Export             | Download as CSV                       | src/utils/exportCSV.ts     |
| 14.13| Implement PDF Export             | Download as PDF                       | src/utils/exportPDF.ts     |
| 14.14| Create Report Filters            | Filter by module, user, date          | src/components/ReportFilters.tsx|

---

**Last Updated**: 2025-01-27
