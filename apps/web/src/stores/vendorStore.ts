import { makeAutoObservable } from 'mobx';
import type { VendorDto } from '@hms/shared';

class VendorStore {
    vendors: VendorDto[] = [];
    selectedVendor: VendorDto | null = null;

    constructor() {
        makeAutoObservable(this, {}, { autoBind: true });
    }

    // Computed values
    get vendorCount(): number {
        return this.vendors.length;
    }

    getVendorById(id: string): VendorDto | undefined {
        return this.vendors.find(v => v.id === id);
    }

    // State setters - no API calls
    setVendors(vendors: VendorDto[]): void {
        this.vendors = vendors;
    }

    addVendor(vendor: VendorDto): void {
        this.vendors = [vendor, ...this.vendors];
    }

    updateVendor(updatedVendor: VendorDto): void {
        const index = this.vendors.findIndex(v => v.id === updatedVendor.id);
        if (index !== -1) {
            this.vendors[index] = updatedVendor;
        }
    }

    removeVendor(id: string): void {
        this.vendors = this.vendors.filter(v => v.id !== id);
    }

    setSelectedVendor(vendor: VendorDto | null): void {
        this.selectedVendor = vendor;
    }

    reset(): void {
        this.vendors = [];
        this.selectedVendor = null;
    }
}

export const vendorStore = new VendorStore();
