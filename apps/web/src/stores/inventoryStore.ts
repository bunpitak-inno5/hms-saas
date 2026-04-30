import { makeAutoObservable } from 'mobx';
import type { StockMovementDto, ProductResponseDto } from '@hms/shared';


class InventoryStore {
    stockMovements: StockMovementDto[] = [];
    totalMovements = 0;

    products: ProductResponseDto[] = [];
    totalProducts = 0;

    constructor() {
        makeAutoObservable(this, {}, { autoBind: true });
    }

    get movementCount(): number {
        return this.stockMovements.length;
    }

    get productCount(): number {
        return this.products.length;
    }

    setStockMovements(movements: StockMovementDto[], total: number): void {
        this.stockMovements = movements;
        this.totalMovements = total;
    }

    setProducts(products: ProductResponseDto[], total: number): void {
        this.products = products;
        this.totalProducts = total;
    }

    addStockMovement(movement: StockMovementDto): void {
        this.stockMovements = [movement, ...this.stockMovements];
        this.totalMovements++;
    }

    updateProductStock(productId: string, newQuantity: number): void {
        const product = this.products.find(p => p.id === productId);
        if (product) {
            product.stockQuantity = newQuantity;
        }
    }

    reset(): void {
        this.stockMovements = [];
        this.totalMovements = 0;
        this.products = [];
        this.totalProducts = 0;
    }
}

export const inventoryStore = new InventoryStore();
