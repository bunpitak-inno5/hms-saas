import type { RoomStatus, CleanStatus, MaintenanceStatus } from '../enums';
import type { RoomResponseDto } from '../dto/rooms/room.dto';
import type { RoomTypeResponseDto } from '../dto/room-types/room-type.dto';

// Room Types
export interface Room extends Omit<RoomResponseDto, 'createdAt' | 'updatedAt' | 'roomType'> {
  roomType?: RoomType;
  maintenanceStatus: MaintenanceStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RoomType extends Omit<RoomTypeResponseDto, 'createdAt' | 'updatedAt'> {
  description?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Extended Room interface with computed properties and relations
 * Used in frontend for rich display with reservation and guest data
 */
export interface RoomWithDetails extends Room {
  // Relations
  currentReservation?: {
    id: string;
    bookingNumber?: string;
    guestId: string;
    guestName?: string;
    guestPhone?: string;
    arrivalDate: string;
    departureDate: string;
    status: string;
    totalAmount: number;
    depositAmount?: number;
    licensePlate?: string;
    cleanStatus?: string;
  };
  currentGuest?: {
    id: string;
    name: string;
    phone?: string;
    email?: string;
    citizenId?: string;
    checkinTime?: string;
    checkoutTime?: string;
    billingType?: 'daily' | 'hourly' | 'temporary';
  };
  licensePlate?: string;

  // Maintenance state tracking
  previousStatus?: RoomStatus;
  previousCleanStatus?: CleanStatus;
}

/**
 * Paginated Room Response
 */
export interface RoomListResponse {
  data: RoomResponseDto[];
  total: number;
  page?: number;
  limit?: number;
  totalPages?: number;
}

/**
 * Room Query Parameters
 */
export interface RoomQueryParams {
  hotelId?: string;
  status?: string;
  floor?: number;
  page?: number;
  limit?: number;
}
