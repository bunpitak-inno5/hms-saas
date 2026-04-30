// Reservation & Booking Enums
export enum ReservationStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  CHECKED_IN = 'checked_in',
  CHECKED_OUT = 'checked_out',
  CANCELLED = 'cancelled',
  NO_SHOW = 'no_show',
}

export enum BookingStatus {
  ACTIVE = 'active',
  CHECKED_OUT = 'checked-out',
  CANCELLED = 'cancelled',
}
