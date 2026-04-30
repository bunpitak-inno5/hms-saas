import { createBrowserRouter } from 'react-router-dom';
import App from './App';
import { LoginController } from '@/features/auth';
import AuditLogPage from './pages/AuditLogPage';
import ProfilePage from './pages/ProfilePage';
import {
  RoomTypesController,
  ProductsController,
  AmenitiesMasterController,
  DamageItemsController,
  UsersController,
  HotelSettingsController,
} from '@/features/Settings';
import { RoomManagementController, CheckoutController, ReservationsController, CheckinController } from '@/features/FrontDesk';
import { InspectionController, HousekeepingController, MaintenanceController } from '@/features/RoomOperations';
import RoomTransfersController from '@/features/FrontDesk/Controllers/RoomTransfersController';
import DashboardController from './features/Dashboard/Controllers/DashboardController';
import StayHistoryController from './features/Reports/Controllers/StayHistoryController';
import RevenueReportController from './features/Reports/Controllers/RevenueReportController';
import VehicleOccupancyController from './features/Reports/Controllers/VehicleOccupancyController';
import InventoryController from './features/Inventory/Controllers/InventoryController';
import TransactionController from './features/Finance/Controllers/TransactionController';
import VendorController from './features/Settings/Controllers/VendorController';
import TransactionCreateController from './features/Finance/Controllers/TransactionCreateController';
import RoomTypeFormController from './features/Settings/Controllers/RoomTypeFormController';
import CameraSettingsController from './features/Settings/Controllers/CameraSettingsController';

const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginController />,
  },
  {
    path: '/',
    element: <App />,
    children: [
      {
        index: true,
        element: <DashboardController />,
      },
      {
        path: 'dashboard',
        element: <DashboardController />,
      },
      // Front Desk routes
      {
        path: 'front-desk/rooms',
        element: <RoomManagementController />,
      },
      {
        path: 'front-desk/checkin',
        element: <CheckinController />,
      },
      {
        path: 'front-desk/checkin/:guestId',
        element: <CheckinController />,
      },
      {
        path: 'front-desk/reservations',
        element: <ReservationsController />,
      },
      {
        path: 'front-desk/checkout',
        element: <CheckoutController />,
      },
      {
        path: 'front-desk/room-transfers',
        element: <RoomTransfersController />,
      },
      // Room Operations routes
      {
        path: 'room-operations/inspection',
        element: <InspectionController />,
      },
      {
        path: 'room-operations/housekeeping',
        element: <HousekeepingController />,
      },
      {
        path: 'room-operations/housekeeping/:roomId',
        element: <HousekeepingController />,
      },
      {
        path: 'room-operations/maintenance',
        element: <MaintenanceController />,
      },
      // Inventory routes
      {
        path: 'inventory',
        element: <InventoryController />,
      },
      // Finance routes
      {
        path: 'transactions',
        element: <TransactionController />,
      },
      {
        path: 'transactions/create',
        element: <TransactionCreateController />,
      },
      // Settings routes
      {
        path: 'settings/hotel',
        element: <HotelSettingsController />,
      },
      {
        path: 'settings/vendors',
        element: <VendorController />,
      },
      {
        path: 'settings/room-types',
        element: <RoomTypesController />,
      },
      {
        path: 'settings/room-types/create',
        element: <RoomTypeFormController />,
      },
      {
        path: 'settings/room-types/:id/edit',
        element: <RoomTypeFormController />,
      },
      {
        path: 'settings/products',
        element: <ProductsController />,
      },
      {
        path: 'settings/amenities-master',
        element: <AmenitiesMasterController />,
      },
      {
        path: 'settings/damage-masters',
        element: <DamageItemsController />,
      },
      {
        path: 'settings/users',
        element: <UsersController />,
      },
      {
        path: 'settings/camera',
        element: <CameraSettingsController />,
      },
      // Reports routes
      {
        path: 'reports/revenue',
        element: <RevenueReportController />,
      },
      {
        path: 'reports/stay-history',
        element: <StayHistoryController />,
      },
      {
        path: 'reports/vehicle-occupancy',
        element: <VehicleOccupancyController />,
      },
      {
        path: 'reports/audit',
        element: <AuditLogPage />,
      },
      // Profile route
      {
        path: 'profile',
        element: <ProfilePage />,
      },
    ],
  },
]);

export default router;