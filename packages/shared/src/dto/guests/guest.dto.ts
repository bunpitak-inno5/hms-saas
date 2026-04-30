export interface CreateGuestDto {
    hotelId: string;
    name: string;
    phone?: string;
    email?: string;
    citizenId?: string;
    companyName?: string;
    taxId?: string;
    address?: string;
    subDistrict?: string;
    district?: string;
    province?: string;
    zipCode?: string;
    isTaxInvoiceRequired?: boolean;
}

export interface UpdateGuestDto {
    name?: string;
    phone?: string;
    email?: string;
    citizenId?: string;
    companyName?: string;
    taxId?: string;
    address?: string;
    subDistrict?: string;
    district?: string;
    province?: string;
    zipCode?: string;
    isTaxInvoiceRequired?: boolean;
}

export interface GuestResponseDto {
    id: string;
    hotelId: string;
    name: string;
    phone?: string;
    email?: string;
    citizenId?: string;
    companyName?: string;
    taxId?: string;
    address?: string;
    subDistrict?: string;
    district?: string;
    province?: string;
    zipCode?: string;
    isTaxInvoiceRequired?: boolean;
    createdAt: Date;
    updatedAt: Date;
}