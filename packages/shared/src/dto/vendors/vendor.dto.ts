export interface VendorDto {
    id: string;
    hotelId: string;
    name: string;
    contactName?: string;
    phone?: string;
    email?: string;
    address?: string;
    taxId?: string;
    notes?: string;
    createdAt: Date;
    updatedAt: Date;
}
