import { Injectable, Inject, forwardRef } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, LessThanOrEqual, MoreThanOrEqual } from 'typeorm';
import { Billing } from './billing.entity';
import { BillingDetail } from './billing-detail.entity';
import { Guest } from '../guests/guest.entity';
import { Checkout } from '../checkouts/checkout.entity';
import { UpdateBillingInfoDto } from '../../../../packages/shared/src/dto/checkouts/checkout.dto';
import { TransactionsService } from '../transactions/transactions.service';

@Injectable()
export class BillingsService {
    constructor(
        @InjectRepository(Billing)
        private billingRepo: Repository<Billing>,
        @InjectRepository(BillingDetail)
        private detailRepo: Repository<BillingDetail>,
        @InjectRepository(Guest)
        private guestRepo: Repository<Guest>,
        @InjectRepository(Checkout)
        private checkoutRepo: Repository<Checkout>,
        @Inject(forwardRef(() => TransactionsService))
        private transactionsService: TransactionsService,
    ) { }

    async createBilling(data: {
        hotelId: string;
        roomId: string;
        roomNumber: string;
        guestName: string;
        guestPhone?: string;
        checkInDate: Date;
        checkOutDate: Date;
        charges: Array<{
            type: string;
            description: string;
            quantity: number;
            unitPrice: number;
            productId?: string;
        }>;
        depositAmount?: number;  // เพิ่มเงินมัดจำ
        discount?: number; // เพิ่มส่วนลด
        paidAmount: number;
        receivedAmount?: number;
        changeAmount?: number;
        billingType?: 'daily' | 'hourly' | 'temporary';
        paymentMethod?: string;
        paymentNote?: string;
        inspectionId?: string;
        checkinId?: string;
    }): Promise<Billing> {
        // สร้าง billing details
        const details = data.charges.map(charge => {
            const amount = charge.quantity * charge.unitPrice;
            return this.detailRepo.create({
                itemType: charge.type,
                description: charge.description,
                quantity: charge.quantity,
                unitPrice: charge.unitPrice,
                amount,
                productId: charge.productId,
            });
        });

        const totalAmount = details.reduce((sum, detail) => sum + detail.amount, 0);

        // กำหนด payment status
        // ยอดที่ต้องชำระ = totalAmount - discount - depositAmount
        const depositAmount = Number(data.depositAmount) || 0;
        const discount = Number(data.discount) || 0;
        const amountDue = totalAmount - discount - depositAmount;

        let paymentStatus: 'pending' | 'paid' | 'partial' = 'pending';
        if (data.paidAmount >= amountDue) {
            paymentStatus = 'paid';
        } else if (data.paidAmount > 0) {
            paymentStatus = 'partial';
        }

        // สร้าง billing (หัวบิล)
        const billing = this.billingRepo.create({
            hotelId: data.hotelId,
            roomId: data.roomId,
            roomNumber: data.roomNumber,
            guestName: data.guestName,
            guestPhone: data.guestPhone,
            checkInDate: data.checkInDate,
            checkOutDate: data.checkOutDate,
            totalAmount,
            depositAmount: data.depositAmount,  // เพิ่มเงินมัดจำ
            discount: data.discount, // เพิ่มส่วนลด
            paidAmount: data.paidAmount,
            receivedAmount: data.receivedAmount,
            changeAmount: data.changeAmount,
            billingType: data.billingType || 'daily',
            paymentStatus,
            paymentMethod: data.paymentMethod,
            paymentNote: data.paymentNote,
            receiptNumber: this.generateReceiptNumber(),
            inspectionId: data.inspectionId,
            checkinId: data.checkinId,
            details,
        });

        return this.billingRepo.save(billing);
    }

    async findOne(id: string): Promise<Billing> {
        return this.billingRepo.findOne({
            where: { id },
            relations: ['details'],
        });
    }

    async findAll(hotelId: string): Promise<Billing[]> {
        return this.billingRepo.find({
            where: { hotelId },
            relations: ['details'],
            order: { billedAt: 'DESC' },
        });
    }

    async updateBillingInfo(id: string, dto: UpdateBillingInfoDto): Promise<Billing> {
        const billing = await this.billingRepo.findOne({
            where: { id },
            relations: ['checkin', 'checkin.guest']
        });

        if (!billing) {
            throw new Error('Billing not found');
        }

        // Update Billing info
        if (dto.guestName) billing.guestName = dto.guestName;
        if (dto.guestPhone) billing.guestPhone = dto.guestPhone;

        // Update Guest info if linked
        if (billing.checkin && billing.checkin.guest) {
            const guest = billing.checkin.guest;
            if (dto.guestName) guest.name = dto.guestName;
            if (dto.guestPhone) guest.phone = dto.guestPhone;
            if (dto.guestCitizenId) guest.citizenId = dto.guestCitizenId;
            if (dto.companyName) guest.companyName = dto.companyName;
            if (dto.taxId) guest.taxId = dto.taxId;
            if (dto.address) guest.address = dto.address;
            if (dto.subDistrict !== undefined) guest.subDistrict = dto.subDistrict;
            if (dto.district !== undefined) guest.district = dto.district;
            if (dto.province !== undefined) guest.province = dto.province;
            if (dto.zipCode !== undefined) guest.zipCode = dto.zipCode;
            if (dto.isTaxInvoiceRequired !== undefined) guest.isTaxInvoiceRequired = dto.isTaxInvoiceRequired;

            await this.guestRepo.save(guest);
        }

        return this.billingRepo.save(billing);
    }

    private generateReceiptNumber(): string {
        const date = new Date();
        const year = date.getFullYear().toString().slice(-2);
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const day = date.getDate().toString().padStart(2, '0');
        const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
        return `BIL${year}${month}${day}${random}`;
    }

    async cancelBilling(billingId: string, cancelledById: string): Promise<Billing> {
        const billing = await this.billingRepo.findOne({
            where: { id: billingId },
        });

        if (!billing) {
            throw new Error('Billing not found');
        }

        if (billing.isCancelled) {
            throw new Error('Billing is already cancelled');
        }

        // Find related transactions
        let transactions = await this.transactionsService.findByBillingId(billingId);

        if (transactions.length === 0 && billing.checkinId) {
            const checkout = await this.checkoutRepo.findOne({
                where: { checkinId: billing.checkinId },
            });

            if (checkout) {
                transactions = await this.transactionsService.findByReference(
                    checkout.id,
                    'CHECKOUT'
                );
            }
        }

        // Fallback: Find transactions by room and date criteria
        if (transactions.length === 0) {
            transactions = await this.transactionsService.findByRoomAndDate({
                hotelId: billing.hotelId,
                roomId: billing.roomId,
                checkOutDate: billing.checkOutDate,
                totalAmount: billing.totalAmount - billing.discount,
            });
        }

        // Cancel transactions
        if (transactions.length > 0) {
            const transactionIds = transactions.map(t => t.id);
            await this.transactionsService.cancelTransactions(transactionIds, cancelledById);
        }

        // Cancel billing
        billing.isCancelled = true;
        const savedBilling = await this.billingRepo.save(billing);

        // Create audit log
        // Note: Audit log will be created in controller to avoid circular dependency

        return savedBilling;
    }

    /**
     * Restore (uncancel) billing and related transactions
     */
    async restoreBilling(billingId: string, restoredById: string): Promise<Billing> {
        const billing = await this.billingRepo.findOne({
            where: { id: billingId },
        });

        if (!billing) {
            throw new Error('Billing not found');
        }

        if (!billing.isCancelled) {
            throw new Error('Billing is not cancelled');
        }

        // Find related transactions
        let transactions = await this.transactionsService.findByBillingId(billingId);

        if (transactions.length === 0 && billing.checkinId) {
            const checkout = await this.checkoutRepo.findOne({
                where: { checkinId: billing.checkinId },
            });

            if (checkout) {
                transactions = await this.transactionsService.findByReference(
                    checkout.id,
                    'CHECKOUT'
                );
            }
        }

        if (transactions.length === 0) {
            transactions = await this.transactionsService.findByRoomAndDate({
                hotelId: billing.hotelId,
                roomId: billing.roomId,
                checkOutDate: billing.checkOutDate,
                totalAmount: billing.totalAmount - billing.discount,
            });
        }

        if (transactions.length > 0) {
            const transactionIds = transactions.map(t => t.id);
            await this.transactionsService.restoreTransactions(transactionIds, restoredById);
        }

        // Restore billing
        billing.isCancelled = false;
        const savedBilling = await this.billingRepo.save(billing);

        // Create audit log
        // Note: Audit log will be created in controller to avoid circular dependency

        return savedBilling;
    }
}
