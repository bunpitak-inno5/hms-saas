import type { ReservationStatus, BookingStatus } from '../enums'
import type { Room } from './room.types'
import type { Consumption } from './product.types'

// Reservation & Booking Types
export interface Reservation {
  id: string
  guestName: string
  guestPhone: string
  guestEmail?: string
  roomId: string
  room?: Room
  checkInDate: string
  checkOutDate: string
  status: ReservationStatus
  numberOfGuests: number
  totalAmount: number
  notes?: string
  createdAt: string
  updatedAt: string
}

export interface Booking {
  id: string
  reservationId?: string
  roomId: string
  room?: Room
  guestName: string
  guestPhone: string
  guestIdCard?: string
  guestAddress?: string
  checkInDate: string
  checkOutDate: string
  numberOfGuests: number
  vehiclePlateNumber?: string
  status: BookingStatus
  totalAmount: number
  paidAmount: number
  consumptions?: Consumption[]
  createdAt: string
  updatedAt: string
}
