/**
 * Room Calendar Types
 * ประเภทข้อมูลสำหรับปฏิทินการจองห้อง (รองรับทั้งค้างคืนและรายชั่วโมง)
 */

export type RoomAvailabilityStatus = 'available_all_day' | 'partially_available' | 'fully_booked';

export interface TimeSlot {
    id: string;
    type: 'reservation' | 'checkin' | 'available';
    startTime: Date;
    endTime: Date;
    guestName?: string;
    bookingNumber?: string;
    status?: 'pending' | 'confirmed' | 'checked_in';
    billingType?: 'daily' | 'hourly' | 'temporary';
    isUnknownCheckout?: boolean; // true = walk-in ที่ยังไม่รู้เวลาออก (บล็อก 24 ชม.)
}

export interface RoomCalendarData {
    roomId: string;
    roomNumber: string;
    floor: number;
    roomTypeName: string;
    date: Date;
    status: RoomAvailabilityStatus;
    timeSlots: TimeSlot[];
    // สถิติ
    totalOccupiedHours: number; // จำนวนชั่วโมงที่ถูกจอง/ใช้งาน
    availableHours: number; // จำนวนชั่วโมงว่าง
    occupancyPercentage: number; // % การใช้งาน (0-100)
}

export interface CalendarStats {
    available_all_day: number;
    partially_available: number;
    fully_booked: number;
    total: number;
}
