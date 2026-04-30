import { makeAutoObservable } from 'mobx';
import type { RoomTransferResponseDto } from '@hms/shared';

export type RoomTransfer = RoomTransferResponseDto;

class RoomTransfersStore {
    transfers: RoomTransfer[] = [];

    constructor() {
        makeAutoObservable(this, {}, { autoBind: true });
    }

    // Computed values
    get pendingTransfers(): RoomTransfer[] {
        return this.transfers.filter(t => t.status === 'pending');
    }

    get completedTransfers(): RoomTransfer[] {
        return this.transfers.filter(t => t.status === 'completed');
    }

    getTransferById(id: string): RoomTransfer | undefined {
        return this.transfers.find(t => t.id === id);
    }

    // State setters - no API calls
    setTransfers(transfers: RoomTransfer[]): void {
        this.transfers = transfers;
    }

    addTransfer(transfer: RoomTransfer): void {
        this.transfers = [transfer, ...this.transfers];
    }

    updateTransfer(id: string, updatedTransfer: RoomTransfer): void {
        const index = this.transfers.findIndex(t => t.id === id);
        if (index !== -1) {
            this.transfers[index] = updatedTransfer;
        }
    }

    removeTransfer(id: string): void {
        this.transfers = this.transfers.filter(t => t.id !== id);
    }

    reset(): void {
        this.transfers = [];
    }
}

export const roomTransfersStore = new RoomTransfersStore();
