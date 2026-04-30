/**
 * Helper functions for applying hotel check-in/check-out times from hotel settings
 */

type ZonedDateParts = {
    year: number;
    month: number; // 1-12
    day: number; // 1-31
};

function parseTimeString(time: string): { hours: number; minutes: number; seconds: number } {
    const [h, m, s] = time.split(':').map(Number);
    return {
        hours: Number.isFinite(h) ? h : 0,
        minutes: Number.isFinite(m) ? m : 0,
        seconds: Number.isFinite(s) ? s : 0,
    };
}

function getZonedDateParts(date: Date, timeZone: string): ZonedDateParts {
    const dtf = new Intl.DateTimeFormat('en-US', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    });

    const parts = dtf.formatToParts(date);
    const year = Number(parts.find(p => p.type === 'year')?.value);
    const month = Number(parts.find(p => p.type === 'month')?.value);
    const day = Number(parts.find(p => p.type === 'day')?.value);

    return { year, month, day };
}

/**
 * Get timezone offset in minutes for an instant (Date) in the given IANA timezone.
 *
 * Example: Asia/Bangkok should return +420.
 */
function getTimeZoneOffsetMinutes(timeZone: string, date: Date): number {
    const dtf = new Intl.DateTimeFormat('en-US', {
        timeZone,
        hour12: false,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
    });

    const parts = dtf.formatToParts(date);
    const map = Object.fromEntries(parts.map(p => [p.type, p.value])) as Record<string, string>;

    const asUTC = Date.UTC(
        Number(map.year),
        Number(map.month) - 1,
        Number(map.day),
        Number(map.hour),
        Number(map.minute),
        Number(map.second),
    );

    return (asUTC - date.getTime()) / 60000;
}

/**
 * Convert "local date parts + time" in a timezone into a UTC Date.
 *
 * This uses a small iteration to handle DST timezones correctly.
 */
function zonedDateTimeToUtc(params: {
    year: number;
    month: number; // 1-12
    day: number;
    hours: number;
    minutes: number;
    seconds: number;
    timeZone: string;
}): Date {
    const { year, month, day, hours, minutes, seconds, timeZone } = params;

    // Initial guess: interpret local components as if they were UTC
    const utcGuessMs = Date.UTC(year, month - 1, day, hours, minutes, seconds, 0);

    // Offset at guess
    let offsetMin = getTimeZoneOffsetMinutes(timeZone, new Date(utcGuessMs));
    let utcMs = utcGuessMs - offsetMin * 60000;

    // Recompute once more (handles DST)
    offsetMin = getTimeZoneOffsetMinutes(timeZone, new Date(utcMs));
    utcMs = utcGuessMs - offsetMin * 60000;

    return new Date(utcMs);
}

function applyHotelTime(date: Date, time: string, timeZone: string): Date {
    const { hours, minutes, seconds } = parseTimeString(time);
    const { year, month, day } = getZonedDateParts(date, timeZone);
    const utc = zonedDateTimeToUtc({ year, month, day, hours, minutes, seconds, timeZone });
    date.setTime(utc.getTime());
    return date;
}

/**
 * Apply hotel's default check-in time to a date
 * @param date - The date to apply the time to
 * @param checkinTime - Time string in format 'HH:MM:SS' (e.g., '14:00:00')
 * @returns The date with applied check-in time
 */
export function applyHotelCheckinTime(
    date: Date,
    checkinTime: string = '14:00:00',
    timeZone: string = 'Asia/Bangkok',
): Date {
    return applyHotelTime(date, checkinTime, timeZone);
}

/**
 * Apply hotel's default check-out time to a date
 * @param date - The date to apply the time to
 * @param checkoutTime - Time string in format 'HH:MM:SS' (e.g., '12:00:00')
 * @returns The date with applied check-out time
 */
export function applyHotelCheckoutTime(
    date: Date,
    checkoutTime: string = '12:00:00',
    timeZone: string = 'Asia/Bangkok',
): Date {
    return applyHotelTime(date, checkoutTime, timeZone);
}

/**
 * Calculate number of nights between two dates using the hotel's timezone.
 * This avoids timezone bugs where server UTC would turn e.g. 19/3 02:06 Bangkok
 * into "18/3" and show 2 nights instead of 1.
 */
export function getNightsBetweenInHotelTimezone(
    checkInDate: Date,
    checkOutDate: Date,
    timeZone: string = 'Asia/Bangkok',
): number {
    const inParts = getZonedDateParts(checkInDate, timeZone);
    const outParts = getZonedDateParts(checkOutDate, timeZone);
    const midnightIn = zonedDateTimeToUtc({
        ...inParts,
        hours: 0,
        minutes: 0,
        seconds: 0,
        timeZone,
    });
    const midnightOut = zonedDateTimeToUtc({
        ...outParts,
        hours: 0,
        minutes: 0,
        seconds: 0,
        timeZone,
    });
    const diffMs = midnightOut.getTime() - midnightIn.getTime();
    let nights = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
    return Math.max(1, nights);
}
