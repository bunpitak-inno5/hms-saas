import { makeAutoObservable } from 'mobx';
import type { ExtraChargeDto } from '@hms/shared';

class ExtraChargeStore {
    charges: Map<string, ExtraChargeDto[]> = new Map();

    constructor() {
        makeAutoObservable(this, {}, { autoBind: true });
    }

    // Computed values
    getByRoom(roomId: string): ExtraChargeDto[] {
        return this.charges.get(roomId) || [];
    }

    getTotalByRoom(roomId: string): number {
        const roomCharges = this.charges.get(roomId) || [];
        return roomCharges.reduce((sum, charge) => sum + charge.amount, 0);
    }

    // State setters - no API calls
    setChargesByRoom(roomId: string, charges: ExtraChargeDto[]): void {
        this.charges.set(roomId, charges);
    }

    addCharge(roomId: string, charge: ExtraChargeDto): void {
        const roomCharges = this.charges.get(roomId) || [];
        this.charges.set(roomId, [charge, ...roomCharges]);
    }

    removeCharge(roomId: string, chargeId: string): void {
        const roomCharges = this.charges.get(roomId) || [];
        this.charges.set(roomId, roomCharges.filter(c => c.id !== chargeId));
    }

    clearRoom(roomId: string): void {
        this.charges.delete(roomId);
    }

    reset(): void {
        this.charges.clear();
    }
}

export const extraChargeStore = new ExtraChargeStore();
export default extraChargeStore;
