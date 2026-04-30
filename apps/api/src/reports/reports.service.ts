import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Billing } from '../billings/billing.entity';
import { Checkin } from '../checkins/checkin.entity';
import { Checkout } from '../checkouts/checkout.entity';
import {
    PageDto,
    PageMetaDto,
    BillingResponseDto,
    BillingDetailDto,
    StayHistoryPageOptionsDto,
    VehicleOccupancyPageOptionsDto,
    VehicleOccupancyRowDto,
    VehicleOccupancyStatusFilter,
} from '../../../../packages/shared/src';

@Injectable()
export class ReportsService {
    constructor(
        @InjectRepository(Billing)
        private readonly billingRepository: Repository<Billing>,
        @InjectRepository(Checkin)
        private readonly checkinRepository: Repository<Checkin>,
    ) { }

    async getStayHistory(hotelId: string, pageOptionsDto: StayHistoryPageOptionsDto): Promise<PageDto<BillingResponseDto>> {
        const queryBuilder = this.billingRepository.createQueryBuilder('billing');

        queryBuilder
            .leftJoinAndSelect('billing.details', 'details')
            .leftJoinAndSelect('billing.checkin', 'checkin')
            .leftJoinAndSelect('checkin.guest', 'guest')
            .where('billing.hotelId = :hotelId', { hotelId })
            .orderBy('billing.createdAt', pageOptionsDto.order);

        if (pageOptionsDto.q) {
            queryBuilder.andWhere(
                '(billing.guestName ILIKE :q OR billing.roomNumber ILIKE :q OR billing.receiptNumber ILIKE :q)',
                { q: `%${pageOptionsDto.q}%` },
            );
        }

        // Show stays that overlap with the selected date range:
        // checkInDate <= endDate AND checkOutDate >= startDate
        if (pageOptionsDto.startDate) {
            queryBuilder.andWhere(
                "DATE((billing.checkOutDate AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Bangkok') >= :startDate",
                { startDate: pageOptionsDto.startDate }
            );
        }

        if (pageOptionsDto.endDate) {
            queryBuilder.andWhere(
                "DATE((billing.checkInDate AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Bangkok') <= :endDate",
                { endDate: pageOptionsDto.endDate }
            );
        }

        queryBuilder
            .skip(pageOptionsDto.skip)
            .take(pageOptionsDto.take);

        const itemCount = await queryBuilder.getCount();
        const { entities } = await queryBuilder.getRawAndEntities();

        const pageMetaDto = new PageMetaDto({ itemCount, pageOptionsDto });

        const dtos: BillingResponseDto[] = entities.map(entity => ({
            ...entity,
            guestCitizenId: entity.checkin?.guest?.citizenId,
            companyName: entity.checkin?.guest?.companyName,
            taxId: entity.checkin?.guest?.taxId,
            address: entity.checkin?.guest?.address,
            subDistrict: entity.checkin?.guest?.subDistrict,
            district: entity.checkin?.guest?.district,
            province: entity.checkin?.guest?.province,
            zipCode: entity.checkin?.guest?.zipCode,
            details: entity.details.map(detail => ({
                ...detail,
                type: (detail.itemType || '').toLowerCase() as any,
            } as unknown as BillingDetailDto)),
        } as unknown as BillingResponseDto));

        return new PageDto(dtos, pageMetaDto);
    }

    async getVehicleOccupancy(
        hotelId: string,
        pageOptionsDto: VehicleOccupancyPageOptionsDto,
    ): Promise<PageDto<VehicleOccupancyRowDto>> {
        const tz = 'Asia/Bangkok';
        const startDate = pageOptionsDto.startDate;
        const endDate = pageOptionsDto.endDate;
        const status = pageOptionsDto.status ?? VehicleOccupancyStatusFilter.ALL;

        const qb = this.checkinRepository.createQueryBuilder('checkin');

        qb.leftJoinAndSelect('checkin.guest', 'guest')
            .leftJoinAndSelect('checkin.room', 'room')
            .leftJoin(
                Checkout,
                'checkout',
                "checkout.checkinId = checkin.id AND checkout.status = 'completed'",
            )
            .where('checkin.hotelId = :hotelId', { hotelId });

        // Only rows that have a plate (report is vehicle-focused)
        qb.andWhere('(checkin.licensePlate IS NOT NULL AND checkin.licensePlate <> \'\')');

        // Search
        if (pageOptionsDto.q) {
            qb.andWhere(
                '(checkin.licensePlate ILIKE :q OR room.number ILIKE :q OR guest.name ILIKE :q OR guest.phone ILIKE :q)',
                { q: `%${pageOptionsDto.q}%` },
            );
        }

        const checkinDateExpr = `DATE((checkin.checkinTime AT TIME ZONE 'UTC') AT TIME ZONE '${tz}')`;
        const checkoutDateExpr = `DATE((checkout.\"checkOutDate\" AT TIME ZONE 'UTC') AT TIME ZONE '${tz}')`;

        // Date range logic
        if (startDate && endDate) {
            if (status === VehicleOccupancyStatusFilter.EXITED) {
                qb.andWhere('checkout.id IS NOT NULL');
                qb.andWhere(`${checkoutDateExpr} >= :startDate AND ${checkoutDateExpr} <= :endDate`, {
                    startDate,
                    endDate,
                });
            } else if (status === VehicleOccupancyStatusFilter.INSIDE) {
                // Inside at the end of range: checked in on/before endDate and not checked out on/before endDate
                qb.andWhere(`${checkinDateExpr} <= :endDate`, { endDate });
                qb.andWhere(`(checkout.id IS NULL OR ${checkoutDateExpr} > :endDate)`, { endDate });
            } else {
                // ALL: any overlap with the range (entered within range, exited within range, or present during range)
                qb.andWhere(
                    `(\n` +
                    `  (${checkinDateExpr} >= :startDate AND ${checkinDateExpr} <= :endDate)\n` +
                    `  OR (checkout.id IS NOT NULL AND ${checkoutDateExpr} >= :startDate AND ${checkoutDateExpr} <= :endDate)\n` +
                    `  OR (${checkinDateExpr} <= :endDate AND (checkout.id IS NULL OR ${checkoutDateExpr} >= :startDate))\n` +
                    `)`,
                    { startDate, endDate },
                );
            }
        } else if (startDate) {
            if (status === VehicleOccupancyStatusFilter.EXITED) {
                qb.andWhere('checkout.id IS NOT NULL');
                qb.andWhere(`${checkoutDateExpr} >= :startDate`, { startDate });
            } else if (status === VehicleOccupancyStatusFilter.INSIDE) {
                qb.andWhere(`${checkinDateExpr} >= :startDate`, { startDate });
                qb.andWhere('(checkout.id IS NULL)');
            } else {
                qb.andWhere(
                    `(\n` +
                    `  ${checkinDateExpr} >= :startDate\n` +
                    `  OR (checkout.id IS NOT NULL AND ${checkoutDateExpr} >= :startDate)\n` +
                    `  OR (checkout.id IS NULL)\n` +
                    `)`,
                    { startDate },
                );
            }
        } else if (endDate) {
            if (status === VehicleOccupancyStatusFilter.EXITED) {
                qb.andWhere('checkout.id IS NOT NULL');
                qb.andWhere(`${checkoutDateExpr} <= :endDate`, { endDate });
            } else if (status === VehicleOccupancyStatusFilter.INSIDE) {
                qb.andWhere(`${checkinDateExpr} <= :endDate`, { endDate });
                qb.andWhere(`(checkout.id IS NULL OR ${checkoutDateExpr} > :endDate)`, { endDate });
            } else {
                qb.andWhere(`${checkinDateExpr} <= :endDate`, { endDate });
            }
        } else {
            // no date filter
            if (status === VehicleOccupancyStatusFilter.EXITED) qb.andWhere('checkout.id IS NOT NULL');
            if (status === VehicleOccupancyStatusFilter.INSIDE) qb.andWhere('checkout.id IS NULL');
        }

        // Select
        qb.select([
            'checkin.id AS "id"',
            'checkin.id AS "checkinId"',
            'checkin.licensePlate AS "licensePlate"',
            'checkin.checkinTime AS "checkinTime"',
            'room.id AS "roomId"',
            'room.number AS "roomNumber"',
            'guest.id AS "guestId"',
            'guest.name AS "guestName"',
            'guest.phone AS "guestPhone"',
            'checkout."checkOutDate" AS "checkoutTime"',
            'checkout.id AS "checkoutId"',
        ]);

        // OrderBy whitelist
        const order = pageOptionsDto.order ?? 'DESC';
        const orderBy = (pageOptionsDto.orderBy || 'checkinTime').trim();
        const orderMap: Record<string, string> = {
            createdAt: 'checkin.createdAt',
            checkinTime: 'checkin.checkinTime',
            checkoutTime: 'checkout."checkOutDate"',
            licensePlate: 'checkin.licensePlate',
            roomNumber: 'room.number',
            guestName: 'guest.name',
        };
        qb.orderBy(orderMap[orderBy] ?? 'checkin.checkinTime', order);

        qb.skip(pageOptionsDto.skip).take(pageOptionsDto.take);

        const itemCount = await qb.getCount();
        const rows = await qb.getRawMany<{
            id: string;
            checkinId: string;
            licensePlate: string | null;
            checkinTime: Date;
            roomId: string | null;
            roomNumber: string | null;
            guestId: string | null;
            guestName: string | null;
            guestPhone: string | null;
            checkoutTime: Date | null;
            checkoutId: string | null;
        }>();

        const dtos: VehicleOccupancyRowDto[] = rows.map(r => ({
            id: r.id,
            checkinId: r.checkinId,
            licensePlate: r.licensePlate,
            roomId: r.roomId,
            roomNumber: r.roomNumber,
            guestId: r.guestId,
            guestName: r.guestName,
            guestPhone: r.guestPhone,
            checkinTime: new Date(r.checkinTime).toISOString(),
            checkoutTime: r.checkoutTime ? new Date(r.checkoutTime).toISOString() : null,
            status: r.checkoutId ? 'exited' : 'inside',
        }));

        const pageMetaDto = new PageMetaDto({ itemCount, pageOptionsDto });
        return new PageDto(dtos, pageMetaDto);
    }
}
