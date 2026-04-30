import { makeAutoObservable } from 'mobx';
import type { HotelResponseDto } from '@hms/shared';

class HotelsStore {
  hotel: HotelResponseDto | null = null;
  hotels: HotelResponseDto[] = [];
  currentHotel: HotelResponseDto | null = null;

  constructor() {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  // Computed values
  get activeHotels(): HotelResponseDto[] {
    return this.hotels.filter(hotel => hotel.status === 'active');
  }

  get inactiveHotels(): HotelResponseDto[] {
    return this.hotels.filter(hotel => hotel.status === 'inactive');
  }

  get hotelCount(): number {
    return this.hotels.length;
  }

  get activeHotelCount(): number {
    return this.activeHotels.length;
  }

  get isCurrentHotelActive(): boolean {
    return this.currentHotel?.status === 'active' || false;
  }

  getHotelById(id: string): HotelResponseDto | undefined {
    return this.hotels.find(hotel => hotel.id === id);
  }

  getHotelByCode(code: string): HotelResponseDto | undefined {
    return this.hotels.find(hotel => hotel.code === code);
  }

  getHotelsByStatus(status: 'active' | 'inactive'): HotelResponseDto[] {
    return this.hotels.filter(hotel => hotel.status === status);
  }

  // State setters
  setHotels(hotels: HotelResponseDto[]): void {
    this.hotels = hotels;
  }

  setHotel(hotel: HotelResponseDto): void {
    this.hotel = hotel;
  }

  setCurrentHotel(hotel: HotelResponseDto | null): void {
    this.currentHotel = hotel;
  }

  addHotel(hotel: HotelResponseDto): void {
    this.hotels.push(hotel);
    this.currentHotel = hotel;
  }

  updateHotelInList(id: string, updatedHotel: HotelResponseDto): void {
    const index = this.hotels.findIndex(h => h.id === id);
    if (index !== -1) {
      this.hotels[index] = updatedHotel;
    }
    if (this.currentHotel?.id === id) {
      this.currentHotel = updatedHotel;
    }
  }

  removeHotel(id: string): void {
    this.hotels = this.hotels.filter(h => h.id !== id);
    if (this.currentHotel?.id === id) {
      this.currentHotel = null;
    }
  }

  clearCurrentHotel(): void {
    this.currentHotel = null;
  }

  reset(): void {
    this.hotels = [];
    this.hotel = null;
    this.currentHotel = null;
  }
}

export const hotelsStore = new HotelsStore();