import { makeAutoObservable } from 'mobx';
import type { RoomTypeResponseDto } from '@hms/shared';


class RoomTypesStore {
    roomTypes: RoomTypeResponseDto[] = [];

    constructor() {
        makeAutoObservable(this, {}, { autoBind: true });
    }

    get roomTypeCount() {
        return this.roomTypes.length;
    }

    getRoomTypeById(id: string) {
        return this.roomTypes.find(rt => rt.id === id);
    }

    getRoomTypeByCode(code: string) {
        return this.roomTypes.find(rt => rt.code === code);
    }

    setRoomTypes(roomTypes: RoomTypeResponseDto[]): void {
        this.roomTypes = roomTypes;
    }

    addRoomType(roomType: RoomTypeResponseDto): void {
        this.roomTypes.push(roomType);
    }

    updateRoomTypeInList(id: string, updatedRoomType: RoomTypeResponseDto): void {
        const index = this.roomTypes.findIndex(rt => rt.id === id);
        if (index !== -1) {
            this.roomTypes[index] = updatedRoomType;
        }
    }

    removeRoomType(id: string): void {
        this.roomTypes = this.roomTypes.filter(rt => rt.id !== id);
    }

    reset(): void {
        this.roomTypes = [];
    }
}

export const roomTypesStore = new RoomTypesStore();
