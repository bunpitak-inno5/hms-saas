export interface CreateProductDto {
    hotelId: string;
    code?: string; // Optional - will be auto-generated if not provided
    name: string;
    price: number;
    type: string;
    isStockItem?: boolean;
    stockQuantity?: number;
}

export interface UpdateProductDto {
    code?: string;
    name?: string;
    price?: number;
    type?: string;
    isStockItem?: boolean;
    stockQuantity?: number;
}

export interface ProductResponseDto {
    id: string;
    hotelId: string;
    code: string;
    name: string;
    price: number;
    type: string;
    isStockItem: boolean;
    stockQuantity: number;
    createdAt: Date;
    updatedAt: Date;
}