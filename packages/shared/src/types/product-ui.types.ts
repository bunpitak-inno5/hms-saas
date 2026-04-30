// UI-specific types and helpers for Product management

export type ProductType = 'Minibar' | 'Equipment' | 'Service';

// Product type labels for UI (Thai)
export const PRODUCT_TYPE_LABELS: Record<ProductType, string> = {
    'Minibar': 'มินิบาร์',
    'Equipment': 'อุปกรณ์/ทรัพย์สิน',
    'Service': 'บริการ'
};
