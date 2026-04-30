import { makeAutoObservable } from 'mobx';
import type {
    RevenueReportResponseDto,
    RevenueReportSummaryDto,
    DailyRevenueDataDto
} from '@hms/shared';

/**
 * Revenue Report Store
 * จัดการ state สำหรับรายงานรายได้ (ไม่มี API logic)
 */
class RevenueReportStore {
    // Report data
    reportData: RevenueReportResponseDto | null = null;

    constructor() {
        makeAutoObservable(this, {}, { autoBind: true });
    }

    // Computed: Summary data
    get summary(): RevenueReportSummaryDto | null {
        return this.reportData?.summary || null;
    }

    // Computed: Daily data
    get dailyData(): DailyRevenueDataDto[] {
        return this.reportData?.dailyData || [];
    }

    /**
     * Set report data
     */
    setReportData(data: RevenueReportResponseDto) {
        this.reportData = data;
    }

    /**
     * Clear all data
     */
    clear() {
        this.reportData = null;
    }
}

export const revenueReportStore = new RevenueReportStore();
