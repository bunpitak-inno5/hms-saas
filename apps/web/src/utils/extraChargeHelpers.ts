import { ExtraChargeCategory } from '@hms/shared';

export const getExtraChargeCategoryLabel = (category: ExtraChargeCategory): string => {
    const labels: Record<ExtraChargeCategory, string> = {
        [ExtraChargeCategory.OTHER]: 'อื่นๆ',
        [ExtraChargeCategory.DAMAGE]: 'ค่าเสียหาย',
        [ExtraChargeCategory.MINIBAR]: 'มินิบาร์',
    };
    return labels[category] || category;
};
