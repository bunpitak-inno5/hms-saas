import { makeAutoObservable } from 'mobx';
import type { DamageItemMasterResponseDto } from '@hms/shared';

// Alias types to match what the view might expect
export type DamageItem = DamageItemMasterResponseDto;

class DamageItemsStore {
    damageItems: DamageItemMasterResponseDto[] = [];

    constructor() {
        makeAutoObservable(this, {}, { autoBind: true });
    }

    // Computed values
    get damageItemCount(): number {
        return this.damageItems.length;
    }

    getDamageItemById(id: string): DamageItemMasterResponseDto | undefined {
        return this.damageItems.find((item) => item.id === id);
    }

    getDamageItemByCode(code: string): DamageItemMasterResponseDto | undefined {
        return this.damageItems.find((item) => item.code === code);
    }

    getDamageItemsByName(searchTerm: string): DamageItemMasterResponseDto[] {
        return this.damageItems.filter((item) =>
            item.name.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }

    get sortedDamageItems(): DamageItemMasterResponseDto[] {
        return [...this.damageItems].sort((a, b) => a.name.localeCompare(b.name, 'th'));
    }

    // State setters - no API calls
    setDamageItems(items: DamageItemMasterResponseDto[]): void {
        this.damageItems = items;
    }

    addDamageItem(item: DamageItemMasterResponseDto): void {
        this.damageItems.push(item);
    }

    updateDamageItem(id: string, updatedItem: DamageItemMasterResponseDto): void {
        const index = this.damageItems.findIndex((item) => item.id === id);
        if (index !== -1) {
            this.damageItems[index] = updatedItem;
        }
    }

    removeDamageItem(id: string): void {
        this.damageItems = this.damageItems.filter((item) => item.id !== id);
    }

    reset(): void {
        this.damageItems = [];
    }
}

export const damageItemsStore = new DamageItemsStore();
