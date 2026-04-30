import { makeAutoObservable } from 'mobx';
import type { AmenityMasterResponseDto } from '@hms/shared';

class AmenitiesMasterStore {
    amenities: AmenityMasterResponseDto[] = [];

    constructor() {
        makeAutoObservable(this, {}, { autoBind: true });
    }

    // Computed values
    get amenityCount(): number {
        return this.amenities.length;
    }

    getAmenityById(id: string): AmenityMasterResponseDto | undefined {
        return this.amenities.find(a => a.id === id);
    }

    getAmenityByCode(code: string): AmenityMasterResponseDto | undefined {
        return this.amenities.find(a => a.code === code);
    }

    // State setters - no API calls
    setAmenities(amenities: AmenityMasterResponseDto[]): void {
        this.amenities = amenities;
    }

    addAmenity(amenity: AmenityMasterResponseDto): void {
        this.amenities.push(amenity);
    }

    updateAmenity(id: string, updatedAmenity: AmenityMasterResponseDto): void {
        const index = this.amenities.findIndex(a => a.id === id);
        if (index !== -1) {
            this.amenities[index] = updatedAmenity;
        }
    }

    removeAmenity(id: string): void {
        this.amenities = this.amenities.filter(a => a.id !== id);
    }

    reset(): void {
        this.amenities = [];
    }
}

export const amenitiesMasterStore = new AmenitiesMasterStore();
