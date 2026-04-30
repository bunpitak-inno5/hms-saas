import ApiService from '@/services/apisService';

/**
 * Dashboard Service
 * จัดการข้อมูล Dashboard - API Calls เท่านั้น
 */
class DashboardService {
    /**
     * API: Get today's check-ins count
     */
    async getTodayCheckIns(): Promise<{ count: number; checkins: unknown[]; }> {
        const today = new Date();
        const formatDate = (d: Date) => {
            const y = d.getFullYear();
            const m = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            return `${y}-${m}-${day}`;
        };
        const response = await ApiService.get('/checkins', {
            params: {
                date: formatDate(today), // filter by createdAt date (actual check-in day)
                limit: 1000,
            }
        });
        return {
            count: response.data.total || response.data.length || 0,
            checkins: response.data.data || response.data || []
        };
    }

    /**
     * API: Get today's check-outs count (all checkouts)
     */
    async getTodayCheckOuts(): Promise<{ count: number; checkouts: unknown[]; }> {
        const today = new Date().toISOString().split('T')[0];
        const response = await ApiService.get('/checkouts', {
            params: {
                date: today,
                status: 'completed', // Get all completed checkouts
                limit: 1000,
            }
        });

        const checkouts = response.data || [];
        return {
            count: checkouts.length,
            checkouts: checkouts
        };
    }

    /**
     * API: Get today's revenue from transactions (income only)
     */
    async getTodayRevenue(): Promise<{ total: number; checkouts: unknown[]; }> {
        // Format dates as YYYY-MM-DD in local timezone (same as Revenue Report)
        const formatDate = (date: Date) => {
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            return `${year}-${month}-${day}`;
        };

        const today = new Date();
        const todayStr = formatDate(today);

        const response = await ApiService.get('/transactions', {
            params: {
                type: 'INCOME',
                startDate: todayStr,
                endDate: todayStr,
                take: 1000,
            }
        });

        const transactions = response.data?.data || [];
        const total = transactions.reduce((sum: number, transaction: {
            amount?: number | string;
        }) => {
            const amount = Number(transaction.amount || 0);
            return sum + (isNaN(amount) ? 0 : amount);
        }, 0);

        return {
            total: isNaN(total) ? 0 : total,
            checkouts: transactions
        };
    }
}

export const dashboardService = new DashboardService();
export default dashboardService;
