import { IsOptional, IsDateString } from 'class-validator';

export class RevenueReportQueryDto {
    @IsOptional()
    @IsDateString()
    readonly startDate?: string; // ISO date string

    @IsOptional()
    @IsDateString()
    readonly endDate?: string; // ISO date string
}

/**
 * สรุปยอดรวมสำหรับ Summary Cards
 */
export class RevenueReportSummaryDto {
    totalIncome!: number;      // รายรับรวม
    totalExpense!: number;     // รายจ่ายรวม
    netProfit!: number;        // กำไรสุทธิ = totalIncome - totalExpense
    profitMargin!: number;     // อัตรากำไร (%) = (netProfit / totalIncome) * 100
}

/**
 * ข้อมูลแต่ละวันสำหรับกราฟแนวโน้ม
 */
export class DailyRevenueDataDto {
    date!: string;             // วันที่ (YYYY-MM-DD)
    income!: number;           // รายรับในวันนั้น
    expense!: number;          // รายจ่ายในวันนั้น
    profit!: number;           // กำไรในวันนั้น
    checkinsCount!: number;    // จำนวนการเข้าพักในช่วงเวลานั้น
}

/**
 * Response ของ Revenue Report API
 */
export class RevenueReportResponseDto {
    summary!: RevenueReportSummaryDto;
    dailyData!: DailyRevenueDataDto[];
}
