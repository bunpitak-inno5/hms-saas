import { makeAutoObservable } from 'mobx';
import type { TransactionDto, TransactionSummaryDto } from '@hms/shared';

class TransactionStore {
    transactions: TransactionDto[] = [];
    summary: TransactionSummaryDto | null = null;

    constructor() {
        makeAutoObservable(this, {}, { autoBind: true });
    }

    // Computed values
    get transactionCount(): number {
        return this.transactions.length;
    }

    getTransactionById(id: string): TransactionDto | undefined {
        return this.transactions.find(t => t.id === id);
    }

    // State setters - no API calls
    setTransactions(transactions: TransactionDto[]): void {
        this.transactions = transactions;
    }

    setSummary(summary: TransactionSummaryDto): void {
        this.summary = summary;
    }

    addTransaction(transaction: TransactionDto): void {
        this.transactions = [transaction, ...this.transactions];
    }

    reset(): void {
        this.transactions = [];
        this.summary = null;
    }
}

export const transactionStore = new TransactionStore();
