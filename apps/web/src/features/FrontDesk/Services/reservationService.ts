import type {
    CreateReservationDto,
    UpdateReservationDto,
    ReservationResponseDto,
    RoomResponseDto,
    ReservationPageOptionsDto,
    PageDto
} from '@hms/shared';
import ApiService from '@/services/apisService';

/**
 * Reservations API Service
 * Handles all HTTP requests for reservations
 * Controllers call this service, NOT stores or views
 */
class ReservationService {
    private readonly basePath = '/reservations';

    /**
     * Format date to YYYY-MM-DD (local calendar date) to avoid timezone shifts.
     * We intentionally do NOT use toISOString() here.
     */
    private formatDateOnly(date: Date): string {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }

    /**
     * Get all reservations with optional filters
     */
    async getAll(params?: Partial<ReservationPageOptionsDto>): Promise<PageDto<ReservationResponseDto>> {
        const response = await ApiService.get<PageDto<ReservationResponseDto>>(this.basePath, { params });
        return response.data;
    }

    /**
     * Get reservation statistics
     */
    async getStats(startDate?: string, endDate?: string): Promise<{
        pending: number;
        confirmed: number;
        checkedIn: number;
        checkedOut: number;
        cancelled: number;
        noShow: number;
    }> {
        const params: Record<string, string> = {};
        if (startDate) params.startDate = startDate;
        if (endDate) params.endDate = endDate;

        const response = await ApiService.get<{
            pending: number;
            confirmed: number;
            checkedIn: number;
            checkedOut: number;
            cancelled: number;
            noShow: number;
        }>(`${this.basePath}/stats`, { params });
        return response.data;
    }

    /**
     * Get reservation by ID
     */
    async getById(id: string): Promise<ReservationResponseDto> {
        const response = await ApiService.get<ReservationResponseDto>(`${this.basePath}/${id}`);
        return response.data;
    }

    /**
     * Get reservations by hotel ID
     */
    async getByHotel(hotelId: string): Promise<ReservationResponseDto[]> {
        const response = await ApiService.get<ReservationResponseDto[]>(`${this.basePath}/hotel/${hotelId}`);
        return response.data;
    }

    /**
     * Get reservations by status
     */
    async getByStatus(status: string): Promise<ReservationResponseDto[]> {
        const response = await ApiService.get<ReservationResponseDto[]>(`${this.basePath}/status/${status}`);
        return response.data;
    }

    /**
     * Get reservations by room ID
     */
    async getByRoom(roomId: string): Promise<ReservationResponseDto[]> {
        const response = await ApiService.get<ReservationResponseDto[]>(`${this.basePath}/room/${roomId}`);
        return response.data;
    }

    /**
     * Get reservations by guest ID
     */
    async getByGuest(guestId: string): Promise<ReservationResponseDto[]> {
        const response = await ApiService.get<ReservationResponseDto[]>(`${this.basePath}/guest/${guestId}`);
        return response.data;
    }

    /**
     * Get reservations by date range
     */
    async getByDateRange(startDate: Date, endDate: Date): Promise<ReservationResponseDto[]> {
        const response = await ApiService.get<ReservationResponseDto[]>(
            `${this.basePath}/date-range/${startDate.toISOString()}/${endDate.toISOString()}`
        );
        return response.data;
    }

    /**
     * Create new reservation
     */
    async create(data: CreateReservationDto): Promise<ReservationResponseDto> {
        const response = await ApiService.post<ReservationResponseDto>(this.basePath, data);
        return response.data;
    }

    /**
     * Update reservation
     */
    async update(id: string, data: UpdateReservationDto): Promise<ReservationResponseDto> {
        const response = await ApiService.patch<ReservationResponseDto>(`${this.basePath}/${id}`, data);
        return response.data;
    }

    /**
     * Delete reservation
     */
    async delete(id: string): Promise<void> {
        await ApiService.delete(`${this.basePath}/${id}`);
    }

    /**
     * Get available rooms for a date range
     */
    async getAvailableRooms(
        arrivalDate: Date,
        departureDate: Date,
        hotelId?: string,
        excludeReservationId?: string,
        billingType?: 'daily' | 'hourly' | 'temporary',
        hours?: number,
        checkinTime?: Date,
        checkoutTime?: Date
    ): Promise<RoomResponseDto[]> {
        const params: Record<string, string | number> = {
            arrivalDate: this.formatDateOnly(arrivalDate),
            departureDate: this.formatDateOnly(departureDate),
        };
        if (hotelId) params.hotelId = hotelId;
        if (excludeReservationId) params.excludeReservationId = excludeReservationId;
        if (billingType) params.billingType = billingType;
        if (hours) params.hours = hours;
        if (checkinTime) params.checkinTime = checkinTime.toISOString();
        if (checkoutTime) params.checkoutTime = checkoutTime.toISOString();

        const response = await ApiService.get<RoomResponseDto[]>(`${this.basePath}/available-rooms`, { params });
        return response.data;
    }

    /**
     * Check if a specific room is available for a date range
     */
    async checkRoomAvailability(
        roomId: string,
        arrivalDate: Date,
        departureDate: Date,
        excludeReservationId?: string
    ): Promise<{
        roomId: string;
        arrivalDate: string;
        departureDate: string;
        isAvailable: boolean;
    }> {
        const params: Record<string, string> = {
            arrivalDate: arrivalDate.toISOString(),
            departureDate: departureDate.toISOString(),
        };
        if (excludeReservationId) params.excludeReservationId = excludeReservationId;

        const response = await ApiService.get<{
            roomId: string;
            arrivalDate: string;
            departureDate: string;
            isAvailable: boolean;
        }>(
            `${this.basePath}/check-availability/${roomId}`,
            { params }
        );
        return response.data;
    }
}

export const reservationService = new ReservationService();
export default reservationService;
