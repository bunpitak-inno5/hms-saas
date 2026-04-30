/**
 * Guest Query Parameters
 */
export interface GuestQueryParams {
    hotelId?: string;
    page?: number;
    limit?: number;
}

/**
 * Hotel Query Parameters
 */
export interface HotelQueryParams {
    status?: 'active' | 'inactive';
    page?: number;
    limit?: number;
    search?: string;
}


