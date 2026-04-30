import { makeAutoObservable } from 'mobx';
import type { ProductResponseDto } from '@hms/shared';

/**
 * ProductsStore - MobX store for managing products
 * Pure state management - Service calls should be handled by Controllers
 */
class ProductsStore {
    products: ProductResponseDto[] = [];
    selectedProduct: ProductResponseDto | null = null;

    constructor() {
        makeAutoObservable(this, {}, { autoBind: true });
    }

    // ============= Getters (Computed Values) =============
    get activeProducts() {
        return this.products;
    }

    get productCount() {
        return this.products.length;
    }

    getProductById(id: string) {
        return this.products.find(p => p.id === id);
    }

    getProductsByType(type: string) {
        return this.products.filter(p => p.type === type);
    }

    // ============= Actions =============

    setProducts(products: ProductResponseDto[]) {
        this.products = products;
    }

    addProduct(product: ProductResponseDto) {
        this.products.push(product);
    }

    updateProductInList(product: ProductResponseDto) {
        const index = this.products.findIndex(p => p.id === product.id);
        if (index !== -1) {
            this.products[index] = product;
        }
    }

    removeProduct(id: string) {
        this.products = this.products.filter(p => p.id !== id);
    }

    setSelectedProduct(product: ProductResponseDto | null) {
        this.selectedProduct = product;
    }

    reset() {
        this.products = [];
        this.selectedProduct = null;
    }
}

export const productsStore = new ProductsStore();
