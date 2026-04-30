import { CreateHotelDto } from "../../../../packages/shared/src/dto/hotels/hotel.dto";

export const hotelSeedData: CreateHotelDto[] = [
    {
        name: 'The Secret Garden Hotel',
        address: '555 Huai Khamin Subdistrict, Nong Khae District, Saraburi 18230, Thailand',
        code: 'SGH001',
        timezone: 'Asia/Bangkok',
        defaultCurrency: 'THB',
        status: 'active',
    },
];