import { RoomStatus, CleanStatus } from '../../enums';
import type { RoomTypeResponseDto } from '../room-types/room-type.dto';

export interface CreateRoomDto {
    hotelId?: string;
    roomTypeId: string;
    number: string;
    floor: number;
    status?: RoomStatus;
    isReady?: boolean;
}

export interface UpdateRoomDto {
    roomTypeId?: string;
    number?: string;
    floor?: number;
    status?: RoomStatus;
    cleanStatus?: CleanStatus;
    isReady?: boolean;
}

export interface RoomResponseDto {
    id: string;
    hotelId: string;
    roomTypeId: string;
    number: string;
    floor: number;
    status: RoomStatus;
    cleanStatus: CleanStatus;
    isReady: boolean;
    createdAt: Date;
    updatedAt: Date;
    roomType?: RoomTypeResponseDto;
}