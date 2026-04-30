import { RoomStatus, CleanStatus } from '@hms/shared';

export const RoomStatusMapper = {
    toApi(status: RoomStatus): string {
        const map: Record<RoomStatus, string> = {
            [RoomStatus.AVAILABLE]: 'available',
            [RoomStatus.OCCUPIED]: 'occupied',
            [RoomStatus.OUT_OF_ORDER]: 'out_of_order',
            [RoomStatus.MAINTENANCE]: 'maintenance',
        };
        return map[status];
    },

    fromApi(status: string): RoomStatus {
        const map: Record<string, RoomStatus> = {
            'available': RoomStatus.AVAILABLE,
            'occupied': RoomStatus.OCCUPIED,
            'out_of_order': RoomStatus.OUT_OF_ORDER,
            'maintenance': RoomStatus.MAINTENANCE,
        };
        return map[status] || RoomStatus.AVAILABLE;
    }
};

export const CleanStatusMapper = {
    toApi(status: CleanStatus): string {
        const map: Record<CleanStatus, string> = {
            [CleanStatus.CLEAN]: 'clean',
            [CleanStatus.DIRTY]: 'dirty',
            [CleanStatus.CLEANING]: 'cleaning',
            [CleanStatus.INSPECTED]: 'inspected',
        };
        return map[status];
    },

    fromApi(status: string): CleanStatus {
        const map: Record<string, CleanStatus> = {
            'clean': CleanStatus.CLEAN,
            'dirty': CleanStatus.DIRTY,
            'cleaning': CleanStatus.CLEANING,
            'inspected': CleanStatus.INSPECTED,
        };
        return map[status] || CleanStatus.CLEAN;
    }
};
