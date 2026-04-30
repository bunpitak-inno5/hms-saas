import ApiService from '@/services/apisService';
import type {
    AuditLogResponseDto,
    AuditLogPageOptionsDto,
    PageDto,
    BillingResponseDto,
    StayHistoryPageOptionsDto,
    UpdateBillingInfoDto,
    RevenueReportQueryDto,
    RevenueReportResponseDto,
    VehicleOccupancyPageOptionsDto,
    VehicleOccupancyRowDto,
} from '@hms/shared';

export type AuditLog = AuditLogResponseDto;

class ReportsService {
    /**
     * Get Revenue Report
     * รายงานรายได้: สรุปรายรับ-รายจ่าย-กำไร
     */
    async getRevenueReport(query: RevenueReportQueryDto = {}): Promise<RevenueReportResponseDto> {
        const params = new URLSearchParams();

        if (query.startDate) params.append('startDate', query.startDate);
        if (query.endDate) params.append('endDate', query.endDate);

        if (import.meta.env.DEV) {
            console.log('[RevenueReport] Query params', {
                startDate: query.startDate,
                endDate: query.endDate,
                queryString: params.toString(),
                timezoneOffsetMinutes: new Date().getTimezoneOffset(),
                nowLocal: new Date().toString(),
            });
        }

        const response = await ApiService.get<RevenueReportResponseDto>(
            `/transactions/reports/revenue?${params.toString()}`
        );
        return response.data;
    }

    /**
     * Get Stay History Report
     * รายงานประวัติการเข้าพัก
     */
    async getStayHistory(params: StayHistoryPageOptionsDto): Promise<PageDto<BillingResponseDto>> {
        const response = await ApiService.get<PageDto<BillingResponseDto>>('/reports/stay-history', { params });
        return response.data;
    }

    /**
     * Get Vehicle Occupancy Report
     * รายงานรถเข้า-ออก (ตามป้ายทะเบียน)
     */
    async getVehicleOccupancy(params: VehicleOccupancyPageOptionsDto): Promise<PageDto<VehicleOccupancyRowDto>> {
        const response = await ApiService.get<PageDto<VehicleOccupancyRowDto>>('/reports/vehicle-occupancy', { params });
        return response.data;
    }

    /**
     * Update Billing Info
     * แก้ไขข้อมูลใบเสร็จ
     */
    async updateBillingInfo(id: string, data: UpdateBillingInfoDto): Promise<void> {
        await ApiService.patch(`/billings/${id}/billing-info`, data);
    }

    /**
     * Cancel Billing
     * ยกเลิกบิล
     */
    async cancelBilling(id: string): Promise<BillingResponseDto> {
        const response = await ApiService.post<BillingResponseDto>(`/billings/${id}/cancel`);
        return response.data;
    }

    /**
     * Restore Billing
     * เรียกคืนบิล
     */
    async restoreBilling(id: string): Promise<BillingResponseDto> {
        const response = await ApiService.post<BillingResponseDto>(`/billings/${id}/restore`);
        return response.data;
    }

    /**
     * Get Audit Logs
     * รายงานประวัติการใช้งาน
     */
    async getAuditLogs(params: AuditLogPageOptionsDto): Promise<PageDto<AuditLog>> {
        const response = await ApiService.get<PageDto<AuditLog>>('/audit-logs', { params });
        return response.data;
    }
}

const reportsService = new ReportsService();
export default reportsService;
