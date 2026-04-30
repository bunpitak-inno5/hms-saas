/**
 * Room Calendar Service
 * คำนวณสถานะและช่วงเวลาของห้องสำหรับปฏิทินการจอง
 */

import { startOfDay, endOfDay, areIntervalsOverlapping, differenceInMinutes, addHours } from 'date-fns';
import type { Reservation } from '@/stores';
import type { CheckinResponseDto } from '@hms/shared';
import type {
    RoomCalendarData,
    TimeSlot,
    RoomAvailabilityStatus,
    CalendarStats
} from '@/constants/FrontDesk/roomCalendar';

// ใช้ CheckinResponseDto จาก shared แต่เพิ่ม optional fields
interface CheckinData extends Omit<CheckinResponseDto, 'guestName' | 'checkoutTime'> {
    guestName?: string;
    checkoutTime?: Date | null; // optional สำหรับ walk-in ที่ยังไม่รู้เวลาออก
}

/**
 * คำนวณช่วงเวลาทั้งหมดของห้องในวันที่เลือก
 */
export function calculateRoomTimeSlots(
    roomId: string,
    targetDate: Date,
    reservations: Reservation[],
    checkins: CheckinData[] = []
): TimeSlot[] {
    const dayStart = startOfDay(targetDate);
    const dayEnd = endOfDay(targetDate);

    const timeSlots: TimeSlot[] = [];

    // 1. เพิ่ม reservations (status: confirmed, checked_in)
    const roomReservations = reservations.filter(res => {
        if (res.room?.id !== roomId) return false;

        const statusStr = String(res.status).toLowerCase();
        const isActive = statusStr === 'confirmed' || statusStr === 'checked_in';
        if (!isActive) return false;

        // เช็คว่า reservation ทับกับวันที่เลือกหรือไม่
        const checkinTime = new Date(res.checkinTime);
        const checkoutTime = new Date(res.checkoutTime);

        return areIntervalsOverlapping(
            { start: checkinTime, end: checkoutTime },
            { start: dayStart, end: dayEnd },
            { inclusive: true }
        );
    });

    roomReservations.forEach(res => {
        const checkinTime = new Date(res.checkinTime);
        const checkoutTime = new Date(res.checkoutTime);

        // ตัดช่วงเวลาให้อยู่ในวันที่เลือก
        const slotStart = checkinTime < dayStart ? dayStart : checkinTime;
        const slotEnd = checkoutTime > dayEnd ? dayEnd : checkoutTime;

        const statusStr = String(res.status).toLowerCase();

        timeSlots.push({
            id: res.id,
            type: statusStr === 'checked_in' ? 'checkin' : 'reservation',
            startTime: slotStart,
            endTime: slotEnd,
            guestName: res.guest?.name || 'N/A',
            bookingNumber: res.bookingNumber,
            status: statusStr === 'checked_in' ? 'checked_in' : 'confirmed',
            billingType: res.billingType,
        });
    });

    // 2. เพิ่ม checkins ที่ไม่มี reservation (walk-in)
    const roomCheckins = checkins.filter(checkin => {
        if (checkin.roomId !== roomId) return false;

        const checkinTime = new Date(checkin.checkinTime);
        // สำหรับ walk-in รายชั่วโมงที่ยังไม่รู้เวลาออก ใช้สูงสุด 24 ชม.
        const checkoutTime = checkin.checkoutTime
            ? new Date(checkin.checkoutTime)
            : addHours(checkinTime, 24);

        // เช็คว่า checkin ทับกับวันที่เลือกหรือไม่
        return areIntervalsOverlapping(
            { start: checkinTime, end: checkoutTime },
            { start: dayStart, end: dayEnd },
            { inclusive: true }
        );
    });

    roomCheckins.forEach(checkin => {
        // ตรวจสอบว่ามี slot จาก reservation อยู่แล้วหรือไม่
        const hasReservationSlot = timeSlots.some(slot =>
            slot.type === 'reservation' || slot.type === 'checkin'
        );

        if (!hasReservationSlot) {
            const checkinTime = new Date(checkin.checkinTime);
            // สำหรับ walk-in รายชั่วโมงที่ยังไม่รู้เวลาออก ใช้สูงสุด 24 ชม.
            const isUnknownCheckout = !checkin.checkoutTime;
            const checkoutTime = checkin.checkoutTime
                ? new Date(checkin.checkoutTime)
                : addHours(checkinTime, 24);

            // ตัดช่วงเวลาให้อยู่ในวันที่เลือก
            const slotStart = checkinTime < dayStart ? dayStart : checkinTime;
            const slotEnd = checkoutTime > dayEnd ? dayEnd : checkoutTime;

            timeSlots.push({
                id: checkin.id,
                type: 'checkin',
                startTime: slotStart,
                endTime: slotEnd,
                guestName: checkin.guestName,
                billingType: checkin.billingType,
                isUnknownCheckout, // บอกว่ายังไม่รู้เวลาออก
            });
        }
    });

    // 3. เรียงลำดับตามเวลา
    timeSlots.sort((a, b) => a.startTime.getTime() - b.startTime.getTime());

    // 4. หาช่วงว่างระหว่าง slots
    const slotsWithGaps: TimeSlot[] = [];
    let currentTime = dayStart;

    timeSlots.forEach((slot, index) => {
        // ถ้ามีช่วงว่างก่อน slot นี้
        if (currentTime < slot.startTime) {
            slotsWithGaps.push({
                id: `available-${index}`,
                type: 'available',
                startTime: currentTime,
                endTime: slot.startTime,
            });
        }

        // เพิ่ม slot ที่จอง/check-in
        slotsWithGaps.push(slot);
        currentTime = slot.endTime > currentTime ? slot.endTime : currentTime;
    });

    // 5. เพิ่มช่วงว่างท้ายสุด (ถ้ามี)
    if (currentTime < dayEnd) {
        slotsWithGaps.push({
            id: `available-end`,
            type: 'available',
            startTime: currentTime,
            endTime: dayEnd,
        });
    }

    return slotsWithGaps;
}

/**
 * กำหนดสถานะห้องจากช่วงเวลา
 */
export function determineAvailabilityStatus(timeSlots: TimeSlot[]): RoomAvailabilityStatus {
    const occupiedSlots = timeSlots.filter(
        slot => slot.type === 'reservation' || slot.type === 'checkin'
    );

    if (occupiedSlots.length === 0) {
        return 'available_all_day';
    }

    const availableSlots = timeSlots.filter(slot => slot.type === 'available');
    if (availableSlots.length === 0) {
        return 'fully_booked';
    }

    return 'partially_available';
}

/**
 * คำนวณ occupancy percentage
 */
export function calculateOccupancyPercentage(timeSlots: TimeSlot[]): number {
    // ใช้ทั้งวัน (24 ชั่วโมง = 1440 นาที) เป็นฐาน
    const totalMinutes = 24 * 60;

    const occupiedMinutes = timeSlots
        .filter(slot => slot.type === 'reservation' || slot.type === 'checkin')
        .reduce((sum, slot) => {
            return sum + differenceInMinutes(slot.endTime, slot.startTime);
        }, 0);

    return Math.round((occupiedMinutes / totalMinutes) * 100);
}

/**
 * สร้างข้อมูลปฏิทินสำหรับห้อง
 */
export function getRoomCalendarData(
    roomId: string,
    roomNumber: string,
    floor: number,
    roomTypeName: string,
    targetDate: Date,
    reservations: Reservation[],
    checkins: CheckinData[] = []
): RoomCalendarData {
    const timeSlots = calculateRoomTimeSlots(roomId, targetDate, reservations, checkins);
    const status = determineAvailabilityStatus(timeSlots);
    const occupancyPercentage = calculateOccupancyPercentage(timeSlots);

    // คำนวณจำนวนนาทีจริงๆ จาก slots
    const occupiedSlots = timeSlots.filter(s => s.type === 'reservation' || s.type === 'checkin');
    const availableSlots = timeSlots.filter(s => s.type === 'available');

    const occupiedMinutes = occupiedSlots.reduce((sum, slot) =>
        sum + differenceInMinutes(slot.endTime, slot.startTime), 0);
    const availableMinutes = availableSlots.reduce((sum, slot) =>
        sum + differenceInMinutes(slot.endTime, slot.startTime), 0);

    return {
        roomId,
        roomNumber,
        floor,
        roomTypeName,
        date: targetDate,
        status,
        timeSlots,
        totalOccupiedHours: occupiedMinutes / 60,
        availableHours: availableMinutes / 60,
        occupancyPercentage,
    };
}

/**
 * คำนวณสถิติสำหรับปฏิทิน
 */
export function calculateCalendarStats(rooms: RoomCalendarData[]): CalendarStats {
    const stats: CalendarStats = {
        available_all_day: 0,
        partially_available: 0,
        fully_booked: 0,
        total: rooms.length,
    };

    rooms.forEach(room => {
        stats[room.status]++;
    });

    return stats;
}
