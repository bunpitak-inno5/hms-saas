import { makeAutoObservable } from 'mobx';
import { BillingResponseDto } from '@hms/shared';

class StayHistoryStore {
    history: BillingResponseDto[] = [];

    constructor() {
        makeAutoObservable(this, {}, { autoBind: true });
    }

    setHistory(history: BillingResponseDto[]) {
        this.history = history;
    }

    reset() {
        this.history = [];
    }
}

export const stayHistoryStore = new StayHistoryStore();
