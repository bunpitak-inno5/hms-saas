import { observer } from 'mobx-react-lite';
import { useEffect, useState, useRef } from 'react';
import { CheckinView } from '../Views/CheckinView';
import { checkinStore, roomsStore, reservationsStore, hotelsStore } from '@/stores';
import { ReservationStatus, RoomStatus, PaymentMethod } from '@hms/shared';
import { roomsController } from './RoomsController';
import { reservationService } from '../Services/reservationService';
import { checkinService } from '../Services/checkinService';
import { lprService } from '../Services/lprService';
import { cameraService } from '../Services/cameraService';
import hotelService from '@/features/Settings/Services/hotelService';
import { useSnackbar } from 'notistack';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Typography, Divider, Box } from '@mui/material';
import { applyHotelCheckinTime, applyHotelCheckoutTime } from '@/utils/hotelTimeHelper';
import { tokenStorage } from '@/utils/tokenStorage';
import { mapReservationDtosToModels } from '@/utils/reservationMapper';
import LoadingBackdrop from '@/components/common/LoadingBackdrop';
import { useLoadingCounter } from '@/utils/useLoadingCounter';
import type { AxiosError } from 'axios';

export const CheckinController = observer(() => {
    const { enqueueSnackbar } = useSnackbar();
    const navigate = useNavigate();
    const { isLoading: isPageLoading, run: runPageLoad } = useLoadingCounter();
    const [emailError, setEmailError] = useState({ field: '', message: '' });
    const [showConfirmDialog, setShowConfirmDialog] = useState(false);
    const [showCancelDialog, setShowCancelDialog] = useState(false);
    const [checkoutTimeAvailabilityWarning, setCheckoutTimeAvailabilityWarning] = useState<string | null>(null);
    const initializedRef = useRef(false);
    const roomIdSetRef = useRef<string | null>(null);

    const [searchParams] = useSearchParams();
    const roomId = searchParams.get('roomId');
    const guestId = searchParams.get('guestId');
    const [isEditMode, setIsEditMode] = useState(false);
    const [lprError, setLprError] = useState<string | null>(null);
    const [lprIpCameraEnabled, setLprIpCameraEnabled] = useState<boolean | null>(null);

    useEffect(() => {
        const initData = async () => {
            if (!initializedRef.current) {
                await runPageLoad(async () => {
                    await loadData();

                    try {
                        const { enabled } = await cameraService.getStatus();
                        setLprIpCameraEnabled(enabled);
                    } catch {
                        setLprIpCameraEnabled(false);
                    }

                    // Edit mode: โหลดข้อมูลเช็คอินเดิม → setCheckinData (store = ตามที่แสดง)
                    if (guestId && guestId !== '') {
                        setIsEditMode(true);
                        try {
                            const checkinData = await checkinService.getByGuestId(guestId);
                            checkinStore.setCheckinData(checkinData);
                        } catch (error) {
                            console.error('Failed to load checkin by guest ID:', error);
                            enqueueSnackbar('ไม่สามารถโหลดข้อมูลการเช็คอินได้', { variant: 'error' });
                        }
                    }

                    else {
                        if (roomId && roomId !== '' && roomId !== roomIdSetRef.current) {
                            checkinStore.reset();
                            roomIdSetRef.current = roomId;
                            handleFormChange('roomId', roomId);
                        } else if (!(roomId && roomId !== '')) {
                            checkinStore.reset();
                        }
                    }
                });

                initializedRef.current = true;
            }
        };

        void initData();

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [roomId, guestId, runPageLoad]); // Add checkinId to dependencies


    const loadData = async () => {
        // Force fresh data - clear cache first
        await roomsController.fetchRooms();
        const resData = await reservationService.getAll({ take: 1000, isAll: false });

        // Use mapper utility instead of manual mapping
        const mappedReservations = mapReservationDtosToModels(resData.data);
        reservationsStore.setReservations(mappedReservations);

        const user = tokenStorage.getUser();
        if (!user?.hotelId) {
            enqueueSnackbar('ไม่พบข้อมูล Hotel ID', { variant: 'error' });
            throw new Error('Hotel ID not found');
        }

        // Load hotel data using hotelService and update store
        try {
            const hotel = await hotelService.getById(user.hotelId);
            hotelsStore.setHotel(hotel);
            hotelsStore.setCurrentHotel(hotel);
        } catch (error) {
            console.error(error);
            throw error;
        }

        const now = new Date();
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // การจองทั้งหมดที่สามารถเช็คอินได้ (CONFIRMED)
        // เงื่อนไข: ถึงเวลาเช็คอินแล้ว (ไม่อนุญาตเช็คอินล่วงหน้า)
        const allConfirmedReservations = Array.from(reservationsStore.reservations.values()).filter(
            res => res.status === ReservationStatus.CONFIRMED
        );

        // Today's reservations: การจองที่ถึงเวลาเช็คอินแล้ว
        const todayReservations = allConfirmedReservations.filter(res => {
            const checkinTime = new Date(res.checkinTime);
            const checkoutTime = new Date(res.checkoutTime);

            // สามารถเช็คอินได้ถ้า: ตอนนี้ >= เวลาเช็คอิน && ตอนนี้ < เช็คเอาต์
            return now >= checkinTime && now < checkoutTime;
        });

        checkinStore.setTodayReservations(todayReservations);

        // Upcoming reservations: การจองที่ยังไม่ถึงเวลาเช็คอิน (แสดงเพื่อให้เห็นว่ามีการจองอะไรบ้าง)
        const upcomingReservations = allConfirmedReservations.filter(res => {
            const checkinTime = new Date(res.checkinTime);
            const twentyFourHoursFromNow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

            // ยังไม่ถึงเวลาเช็คอิน แต่อยู่ในอีก 24 ชม.
            return now < checkinTime && checkinTime < twentyFourHoursFromNow;
        });
        checkinStore.setUpcomingReservations(upcomingReservations);

        // ห้องที่สามารถ walk-in check-in ได้:
        // 1. ห้องว่าง (AVAILABLE) ที่สะอาดแล้ว (clean)
        // 2. ไม่มีการจอง active ที่ทับเวลา
        const availableRooms = Array.from(roomsStore.rooms.values()).filter(
            room => {
                if (room.currentGuest?.id === guestId) {
                    return true;
                }
                // ห้องต้องเป็น AVAILABLE และสะอาด
                if (room.status !== RoomStatus.AVAILABLE) {
                    return false;
                }

                const cleanStatus = room.cleanStatus?.toLowerCase();
                if (cleanStatus !== 'clean') {
                    return false;
                }

                // เช็คว่าห้องนี้มีการจอง active ที่กำลังใช้งานอยู่หรือไม่
                const hasActiveReservation = Array.from(reservationsStore.reservations.values()).some(res => {
                    // ต้องเป็นห้องเดียวกัน
                    if (res.room?.id !== room.id) {
                        return false;
                    }

                    // เฉพาะ status active
                    const isActiveStatus = [
                        ReservationStatus.CONFIRMED,
                        ReservationStatus.CHECKED_IN
                    ].includes(res.status as ReservationStatus);

                    if (!isActiveStatus) {
                        return false;
                    }

                    // เช็คว่าเวลาปัจจุบันอยู่ระหว่าง checkin-checkout หรือไม่
                    const checkinTime = new Date(res.checkinTime);
                    const checkoutTime = new Date(res.checkoutTime);
                    const isCurrentlyActive = now >= checkinTime && now < checkoutTime;

                    return isCurrentlyActive;
                });

                return !hasActiveReservation;
            }
        );

        checkinStore.setAvailableRooms(availableRooms);
    };

    const handleCalCheckout = () => {
        if (!hotelsStore.hotel) return;

        const hoursToAdd = hotelsStore.hotel.temporaryStay || 0;

        const currentCheckinTime = checkinStore.formData.checkinTime || new Date();

        const checkoutTime = new Date(currentCheckinTime.getTime());
        checkoutTime.setHours(checkoutTime.getHours() + hoursToAdd);

        checkinStore.setFormData({
            checkinTime: currentCheckinTime,
            checkoutTime: checkoutTime
        });
    };


    const handleFormChange = async (field: string, value: string | number | Date | boolean) => {
        if (field === 'licensePlate') {
            setLprError(null);
        }

        if (field === 'roomId' && !value) {
            checkinStore.reset();
            return;
        }

        // เปลี่ยนห้อง (เลือกห้องอื่น) → set วันนี้/พรุ่งนี้ ให้ store ตรงกับที่แสดง
        if (field === 'roomId' && value && checkinStore.formData.roomId && value !== checkinStore.formData.roomId) {
            const today = new Date();
            applyHotelCheckinTime(today);
            const tomorrow = new Date(today.getTime() + 86400000);
            applyHotelCheckoutTime(tomorrow);
            checkinStore.setFormData({ checkinTime: today, checkoutTime: tomorrow });
        }

        // เติม default ถ้ายังไม่มี (ให้ store มีค่าตรงกับที่ DatePicker จะแสดง)
        if (!checkinStore.formData.checkinTime) {
            const t = new Date();
            applyHotelCheckinTime(t);
            checkinStore.setFormData({ checkinTime: t });
        }
        if (!checkinStore.formData.checkoutTime) {
            if (checkinStore.formData.billingType === 'daily') {
                const next = new Date((checkinStore.formData.checkinTime ?? new Date()).getTime() + 86400000);
                applyHotelCheckoutTime(next);
                checkinStore.setFormData({ checkoutTime: next });
            } else if (checkinStore.formData.billingType === 'temporary') {
                handleCalCheckout();
            } else {
                console.error('Unknown billing type for calculating checkout time');
                checkinStore.setFormData({ 'checkoutTime': checkinStore.formData.checkinTime });
            }
        }

        if (field === 'checkinTime' && checkinStore.formData.billingType === 'daily') {
            const newDate = new Date(value as Date);
            applyHotelCheckinTime(newDate); // เช็คอิน hotel's default time
            checkinStore.setFormData({ [field]: newDate });

            // สำหรับ walk-in ค้างคืน: ตั้งวันเช็คเอาต์อัตโนมัติเป็น +1 วัน
            if (checkinStore.checkinMode === 'walk-in') {
                const autoCheckoutTime = new Date(value as Date);
                autoCheckoutTime.setDate(autoCheckoutTime.getDate() + 1);
                applyHotelCheckoutTime(autoCheckoutTime); // เช็คเอาต์ hotel's default time
                checkinStore.setFormData({ checkoutTime: autoCheckoutTime });
            }

        } else if (field === 'checkoutTime' && checkinStore.formData.billingType === 'daily') {
            const newDate = new Date(value as Date);
            applyHotelCheckoutTime(newDate);
            checkinStore.setFormData({ checkoutTime: newDate });
        } else {
            checkinStore.setFormData({ [field]: value });

            if ((field === 'checkinTime' || field === 'billingType') &&
                (checkinStore.formData.billingType === 'temporary' || value === 'temporary') &&
                hotelsStore.hotel) {

                if (field === 'billingType' && value === 'temporary') {
                    const now = new Date();
                    checkinStore.setFormData({ checkinTime: now });
                }

                handleCalCheckout();
            }
        }

        // ถ้าเปลี่ยน billingType ให้ set เวลาเช็คเอาต์เป็นเที่ยง (hotel's default) สำหรับค้างคืน
        if (field === 'billingType' && value === 'daily') {

            // สำหรับ walk-in ค้างคืน: ตั้งวันเช็คเอาต์อัตโนมัติเป็น +1 วัน จากวันเช็คอิน
            if (checkinStore.checkinMode === 'walk-in') {
                const currentCheckinTime = checkinStore.formData.checkinTime || new Date();
                const autoCheckoutTime = new Date(currentCheckinTime);
                autoCheckoutTime.setDate(autoCheckoutTime.getDate() + 1);
                applyHotelCheckoutTime(autoCheckoutTime);
                checkinStore.setFormData({ checkoutTime: autoCheckoutTime });
            } else {
                const currentCheckoutTime = checkinStore.formData.checkoutTime || new Date(Date.now() + 86400000);
                const newCheckoutTime = new Date(currentCheckoutTime);
                applyHotelCheckoutTime(newCheckoutTime);
                checkinStore.setFormData({ checkoutTime: newCheckoutTime });
            }
        }



        // เช็ค availability สำหรับ walk-in เมื่อเปลี่ยนห้อง หรือวันที่
        if (checkinStore.checkinMode === 'walk-in' &&
            (field === 'roomId' || field === 'checkinTime' || field === 'checkoutTime')) {

            const roomId = field === 'roomId' ? value as string : checkinStore.formData.roomId;
            const billingType = checkinStore.formData.billingType || 'daily';

            if (roomId && billingType) {
                let checkinTime: Date;
                let checkoutTime: Date;

                if (billingType === 'daily') {
                    const checkin = field === 'checkinTime' ? value as Date : checkinStore.formData.checkinTime;
                    const checkout = field === 'checkoutTime' ? value as Date : checkinStore.formData.checkoutTime;

                    if (!checkin || !checkout) {
                        return;
                    }

                    checkinTime = new Date(checkin);
                    applyHotelCheckinTime(checkinTime);
                    checkoutTime = new Date(checkout);
                    applyHotelCheckoutTime(checkoutTime);
                }
                else {
                    // hourly
                    const checkin = field === 'checkinTime' ? value as Date : checkinStore.formData.checkinTime;

                    if (!checkin) {
                        return;
                    }

                    checkinTime = new Date(checkin);
                    // Block 24 hours for walk-in hourly
                    checkoutTime = new Date(checkinTime.getTime() + 24 * 60 * 60 * 1000);
                    checkinStore.setFormData({ checkinTime: checkin });
                    handleCalCheckout();
                    calculateTotalAmount();
                }

                const totalWithExtras = (calculateTotalAmount().amount || 0) + (calculateTotalAmount().extraGuestCharge || 0);
                const remainAmount = checkinStore.formData.reservationPrice ? (totalWithExtras - Number(checkinStore.formData.reservationPrice || 0)) : totalWithExtras;
                checkinStore.setFormData({ roomPrice: remainAmount });

                try {
                    const response = await fetch(
                        `/api/reservations/check-availability/${roomId}?` +
                        `checkinTime=${checkinTime.toISOString()}&` +
                        `checkoutTime=${checkoutTime.toISOString()}`
                    );

                    if (!response.ok) {
                        console.error('API error:', response.status, response.statusText);
                        setCheckoutTimeAvailabilityWarning(null);
                        return;
                    }

                    const result = await response.json();

                    if (!result.isAvailable) {
                        setCheckoutTimeAvailabilityWarning('ห้องนี้มีการจองในช่วงเวลาที่เลือก กรุณาเลือกห้องอื่นหรือเปลี่ยนวันที่');
                        enqueueSnackbar('ห้องนี้มีการจองในช่วงเวลาที่เลือก', { variant: 'warning' });
                    } else {
                        setCheckoutTimeAvailabilityWarning(null);
                    }
                } catch (error) {
                    console.error('Error checking room availability:', error);
                    setCheckoutTimeAvailabilityWarning(null);
                }
            }
        }

        const totalWithExtras = (calculateTotalAmount().amount || 0) + (calculateTotalAmount().extraGuestCharge || 0);
        const remainAmount = checkinStore.formData.reservationPrice ? (totalWithExtras - Number(checkinStore.formData.reservationPrice || 0)) : totalWithExtras;

        // Only auto-calculate roomPrice if it's not being manually edited
        if (field !== 'roomPrice') {
            checkinStore.setFormData({ roomPrice: remainAmount });
        }
    };

    const handleCheckinModeChange = (mode: 'walk-in' | 'reservation') => {
        // Reset form data เมื่อสลับ mode
        checkinStore.reset();
        checkinStore.setCheckinMode(mode);
    };

    const handleLprPlateImage = async (file: File) => {
        setLprError(null);
        checkinStore.setLprCapturing(true);
        try {
            const result = await lprService.recognizeFromImage(file);
            checkinStore.applyLprRecognition(result);
            if (!result.plateText && !result.plateNumber) {
                enqueueSnackbar('ไม่พบป้ายทะเบียนในรูป กรุณาลองรูปอื่นหรือกรอกด้วยตัวเอง', { variant: 'warning' });
            } else {
                enqueueSnackbar('อ่านป้ายทะเบียนสำเร็จ', { variant: 'success' });
            }
        } catch (err) {
            const ax = err as AxiosError<{ message?: string | string[] }>;
            const data = ax.response?.data;
            let msg = 'ไม่สามารถเชื่อมต่อ LPR ได้';
            if (data && typeof data.message === 'string') {
                msg = data.message;
            } else if (Array.isArray(data?.message)) {
                msg = data.message.join(', ');
            } else if (ax.message) {
                msg = ax.message;
            }
            setLprError(msg);
            enqueueSnackbar(msg, { variant: 'error' });
        } finally {
            checkinStore.setLprCapturing(false);
        }
    };

    const handleReservationSelect = (reservationId: string) => {
        const reservation = [...checkinStore.todayReservations, ...checkinStore.upcomingReservations].find(
            res => res.id === reservationId
        );

        if (reservation) {
            checkinStore.setSelectedReservation(reservation);

            const totalWithExtras = (calculateTotalAmount().amount || 0) + (calculateTotalAmount().extraGuestCharge || 0);
            const remainAmount = checkinStore.formData.reservationPrice ? (totalWithExtras - Number(checkinStore.formData.reservationPrice || 0)) : totalWithExtras;
            // checkinStore.setFormData({ roomPrice: remainAmount });

            // Auto-fill form data including times
            checkinStore.setFormData({
                reservationId: reservation.id,
                roomId: reservation.room?.id,
                guestName: reservation.guest?.name,
                guestPhone: reservation.guest?.phone,
                guestEmail: reservation.guest?.email,
                citizenId: reservation.guest?.citizenId,
                licensePlate: reservation.licensePlate,
                numberOfGuests: reservation.numberOfGuests || 1,
                billingType: reservation.billingType,
                checkinTime: reservation.checkinTime instanceof Date ? reservation.checkinTime : new Date(reservation.checkinTime),
                checkoutTime: reservation.checkoutTime instanceof Date ? reservation.checkoutTime : new Date(reservation.checkoutTime),
                depositAmount: Number(reservation.depositAmount) || 0,
                specialRequests: reservation.specialRequests,
                paymentMethod: reservation.paymentMethod,
                roomPrice: remainAmount,
                reservationPrice: Number(reservation.roomPrice) || 0,
                // Tax Invoice Info
                companyName: reservation.guest?.companyName,
                taxId: reservation.guest?.taxId,
                address: reservation.guest?.address,
                subDistrict: reservation.guest?.subDistrict,
                district: reservation.guest?.district,
                province: reservation.guest?.province,
                zipCode: reservation.guest?.zipCode,
                isTaxInvoiceRequired: reservation.guest?.isTaxInvoiceRequired,
            });
        } else {
            checkinStore.resetWithReservation();
        }
    };

    const handleSubmit = async () => {
        const emailError = validateEmail(checkinStore.formData.guestEmail || '');

        if (emailError) {
            setEmailError({ field: 'guestEmail', message: emailError });
            return;
        } else {
            setEmailError({ field: '', message: '' });
        }

        // รายวัน: วันเช็คเอาต์ต้องหลังวันเช็คอิน (ห้ามวันเดียวกัน)
        if (checkinStore.formData.billingType === 'daily' && checkinStore.formData.checkinTime && checkinStore.formData.checkoutTime) {
            const checkinDay = new Date(checkinStore.formData.checkinTime);
            checkinDay.setHours(0, 0, 0, 0);
            const checkoutDay = new Date(checkinStore.formData.checkoutTime);
            checkoutDay.setHours(0, 0, 0, 0);
            if (checkoutDay.getTime() <= checkinDay.getTime()) {
                enqueueSnackbar('วันเช็คเอาต์ต้องอยู่หลังวันเช็คอิน (รายวันไม่สามารถเลือกวันเดียวกันได้)', { variant: 'warning' });
                return;
            }
        }

        setShowConfirmDialog(true);
    };

    const handleConfirmCheckin = async () => {
        try {
            checkinStore.setSubmitting(true);

            const nowAtSave = new Date();
            const user = tokenStorage.getUser();
            if (!user?.id) {
                throw new Error('User not found');
            }

            const registeredByUserId = user.id;
            const reservationId = checkinStore.formData.reservationId || checkinStore.selectedReservation?.id;
            const guestId = isEditMode ? checkinStore.guestId : (checkinStore.selectedReservation?.guest?.id || '');
            const roomId = checkinStore.formData.roomId!;
            const licensePlate = checkinStore.formData.licensePlate;

            // ใช้วันที่จาก store (ต้องควบคุม set ให้ตรงกับ DatePicker: เข้า create = reset, เปลี่ยนห้อง = set วันนี้/พรุ่งนี้, เปลี่ยน DatePicker = onFormChange)
            const formCheckin = checkinStore.formData.checkinTime ? new Date(checkinStore.formData.checkinTime) : new Date(nowAtSave);
            const formCheckout = checkinStore.formData.checkoutTime ? new Date(checkinStore.formData.checkoutTime) : new Date(formCheckin.getTime() + 86400000);
            const billingType = checkinStore.formData.billingType;

            let checkinTime: Date;
            let checkoutTime: Date;

            if (billingType === 'temporary') {
                checkinTime = new Date(formCheckin);
                if (hotelsStore.hotel) {
                    const hoursToAdd = hotelsStore.hotel.temporaryStay;
                    checkoutTime = new Date(checkinTime.getTime());
                    checkoutTime.setHours(checkoutTime.getHours() + hoursToAdd);
                } else {
                    checkoutTime = new Date(checkinTime.getTime() + 24 * 60 * 60 * 1000);
                }
            }
            else {
                formCheckin.setHours(nowAtSave.getHours(), nowAtSave.getMinutes(), nowAtSave.getSeconds(), nowAtSave.getMilliseconds());
                checkinTime = new Date(formCheckin);
                checkoutTime = new Date(formCheckout);
                applyHotelCheckoutTime(checkoutTime);
            }

            let text = '';

            if (isEditMode && checkinStore.checkinId) {
                // Update existing checkin
                const guest = {
                    name: checkinStore.formData.guestName,
                    phone: checkinStore.formData.guestPhone,
                    email: checkinStore.formData.guestEmail,
                    citizenId: checkinStore.formData.citizenId,
                    companyName: checkinStore.formData.companyName,
                    taxId: checkinStore.formData.taxId,
                    address: checkinStore.formData.address,
                    subDistrict: checkinStore.formData.subDistrict,
                    district: checkinStore.formData.district,
                    province: checkinStore.formData.province,
                    zipCode: checkinStore.formData.zipCode,
                    isTaxInvoiceRequired: checkinStore.formData.isTaxInvoiceRequired,
                };

                const payload = {
                    ...(reservationId && { reservationId }),
                    ...(guestId && { guestId }),
                    roomId,
                    checkinTime,
                    checkoutTime,
                    numberOfGuests: checkinStore.formData.numberOfGuests ?? 0,
                    billingType: checkinStore.formData.billingType,
                    ...(licensePlate && { licensePlate }),
                    depositAmount: checkinStore.formData.depositAmount || 0,
                    ...(checkinStore.formData.specialRequests && { specialRequests: checkinStore.formData.specialRequests }),
                    paymentMethod: checkinStore.formData.paymentMethod || PaymentMethod.CASH,
                    roomPrice: checkinStore.formData.roomPrice || 0,
                    reservationPrice: checkinStore.formData.reservationPrice || 0,
                    registeredByUserId,
                    guest,
                };

                await checkinService.update(checkinStore.checkinId, payload);
                text = 'อัปเดตข้อมูลเช็คอินสำเร็จ!';
            } else {
                // Create new checkin
                const payload = {
                    ...checkinStore.formData,
                    reservationId: reservationId ?? '',
                    guestId: guestId ?? '',
                    roomId,
                    checkinTime,
                    checkoutTime,
                    depositAmount: checkinStore.formData.depositAmount || 0,
                    registeredByUserId,
                    licensePlate,
                    numberOfGuests: checkinStore.formData.numberOfGuests ?? 0,
                    paymentMethod: checkinStore.formData.paymentMethod || PaymentMethod.CASH,
                    roomPrice: checkinStore.formData.roomPrice || 0,
                    reservationPrice: checkinStore.formData.reservationPrice || 0
                };

                await checkinService.create(payload);
                text = 'เช็คอินสำเร็จ!';
            }

            checkinStore.setSubmitting(false);
            checkinStore.setShowSuccessDialog(true);
            enqueueSnackbar(text, { variant: 'success' });
            setShowConfirmDialog(false);
            handleReset();

            // ไปหน้า room management
            navigate('/front-desk/rooms');
        } catch (error: unknown) {
            checkinStore.setSubmitting(false);
            setShowConfirmDialog(false);

            // Extract detailed error message from API
            const apiError = error as { response?: { data?: { message?: string; }; }; message?: string; };
            const errorMessage = apiError?.response?.data?.message
                || apiError?.message
                || (isEditMode ? 'เกิดข้อผิดพลาดในการอัปเดตข้อมูล' : 'เกิดข้อผิดพลาดในการเช็คอิน');

            enqueueSnackbar(errorMessage, { variant: 'error' });
        }
    };

    const cancelCheckin = async () => {
        try {
            if (!checkinStore.checkinId) {
                enqueueSnackbar('ไม่พบข้อมูลการเช็คอินที่ต้องการยกเลิก', { variant: 'error' });
                return;
            }

            checkinStore.setSubmitting(true);
            await checkinService.cancel(checkinStore.checkinId);
            checkinStore.setSubmitting(false);
            checkinStore.setShowSuccessDialog(true);

            enqueueSnackbar('ยกเลิกการเช็คอินสำเร็จ', { variant: 'success' });
            setShowConfirmDialog(false);
            handleReset();

            // ไปหน้า room management
            navigate('/front-desk/rooms');
        } catch (error: unknown) {
            checkinStore.setSubmitting(false);
            setShowConfirmDialog(false);

            // Extract detailed error message from API
            const apiError = error as { response?: { data?: { message?: string; }; }; message?: string; };
            const errorMessage = apiError?.response?.data?.message
                || apiError?.message
                || 'เกิดข้อผิดพลาดในการยกเลิกการเช็คอิน';

            enqueueSnackbar(errorMessage, { variant: 'error' });
        }
    };

    const handleCancelConfirm = () => {
        setShowConfirmDialog(false);
    };

    const handleCancelCheckin = () => {
        setShowCancelDialog(true);
    };

    const handleConfirmCancel = () => {
        cancelCheckin();
        setShowCancelDialog(false);

    };

    const handleReset = () => {
        loadData();
        checkinStore.reset();
    };

    const validateEmail = (email: string) => {
        if (!email) return null; // ไม่บังคับ
        const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return regex.test(email) ? null : 'อีเมลไม่ถูกต้อง';
    };

    // คำนวณยอดรวมจาก billingType และห้องที่เลือก
    // หมายเหตุ: walk-in ชั่วคราวไม่แสดงยอดรวม เพราะยังไม่รู้เวลาเช็คเอาต์จริง
    const calculateTotalAmount = (): {
        amount: number;
        unit: string;
        quantity: number;
        canCalculate: boolean;
        hasPromotion: boolean;
        extraGuestCharge: number;
        extraGuests: number;
        guestPerRoom: number;
    } => {
        const { roomId, billingType, checkinTime, checkoutTime, reservationId, numberOfGuests } = checkinStore.formData;

        if (!roomId) return {
            amount: 0,
            unit: '',
            quantity: 0,
            canCalculate: false,
            hasPromotion: false,
            extraGuestCharge: 0,
            extraGuests: 0,
            guestPerRoom: 1
        };

        const selectedRoom = roomsStore.rooms.find(r => r.id === roomId);
        if (!selectedRoom?.roomType) return {
            amount: 0,
            unit: '',
            quantity: 0,
            canCalculate: false,
            hasPromotion: false,
            extraGuestCharge: 0,
            extraGuests: 0,
            guestPerRoom: 1
        };

        let hasPromotion = false;
        let extraGuestCharge = 0;
        let extraGuests = 0;

        // คำนวณค่าใช้จ่ายเพิ่มเติมสำหรับผู้เข้าพักที่เกินกำหนด
        const guestPerRoom = selectedRoom.roomType.guestPerRoom || 1;
        const pricePerExtraGuest = selectedRoom.roomType.pricePerExtraGuest || 0;
        const actualGuests = numberOfGuests || 1;

        if (actualGuests > guestPerRoom && pricePerExtraGuest > 0) {
            extraGuests = actualGuests - guestPerRoom;
            extraGuestCharge = extraGuests * pricePerExtraGuest;
        }

        if (billingType === 'hourly') {
            // ชั่วคราว: เฉพาะ reservation เท่านั้นที่แสดงยอดได้ (มีเวลาแน่นอน)
            // walk-in ชั่วคราวไม่แสดง เพราะแค่บล็อคห้อง 24 ชม. รอเช็คเอาต์จริง
            if (!reservationId || !checkinTime || !checkoutTime) {
                return {
                    amount: 0,
                    unit: 'ชั่วโมง',
                    quantity: 0,
                    canCalculate: false,
                    hasPromotion: false,
                    extraGuestCharge: 0,
                    extraGuests: 0,
                    guestPerRoom
                };
            }

            const hours = Math.ceil((new Date(checkoutTime).getTime() - new Date(checkinTime).getTime()) / (1000 * 60 * 60));
            let pricePerHour = 0;
            // NOTE : ใช้ promotion price ถ้ามี
            if (selectedRoom.roomType.promotionPricePerHour && selectedRoom.roomType.promotionPricePerHour > 0) {
                pricePerHour = selectedRoom.roomType.promotionPricePerHour;
                hasPromotion = true;
            } else {
                pricePerHour = selectedRoom.roomType.pricePerHour || 0;
            }
            const amount = hours * pricePerHour;
            return {
                amount,
                unit: 'ชั่วโมง',
                quantity: hours,
                canCalculate: true,
                hasPromotion,
                extraGuestCharge,
                extraGuests,
                guestPerRoom
            };
        } else if (billingType === 'temporary') {

            // รายชั่วโมง: เฉพาะ reservation เท่านั้นที่แสดงยอดได้ (มีเวลาแน่นอน)
            // walk-in รายชั่วโมงไม่แสดง เพราะแค่บล็อคห้อง 24 ชม. รอเช็คเอาต์จริง
            if (!checkinTime || !checkoutTime) {
                return {
                    amount: 0,
                    unit: 'ชั่วโมง',
                    quantity: 0,
                    canCalculate: false,
                    hasPromotion: false,
                    extraGuestCharge: 0,
                    extraGuests: 0,
                    guestPerRoom
                };
            }

            const hours = Math.ceil((new Date(checkoutTime).getTime() - new Date(checkinTime).getTime()) / (1000 * 60 * 60));
            let pricePerHour = 0;
            // NOTE : ใช้ promotion price ถ้ามี
            if (selectedRoom.roomType.promotionTemporaryPrice && selectedRoom.roomType.promotionTemporaryPrice > 0) {
                pricePerHour = selectedRoom.roomType.promotionTemporaryPrice;
                hasPromotion = true;
            } else {
                pricePerHour = selectedRoom.roomType.temporaryPrice || 0;
            }
            const amount = pricePerHour;
            return {
                amount,
                unit: 'ชั่วโมง',
                quantity: hours,
                canCalculate: true,
                hasPromotion,
                extraGuestCharge,
                extraGuests,
                guestPerRoom
            };
        } else {
            // ค้างคืน: ทั้ง walk-in และ reservation แสดงยอดได้
            if (!checkinTime || !checkoutTime) return {
                amount: 0,
                unit: 'คืน',
                quantity: 0,
                canCalculate: false,
                hasPromotion: false,
                extraGuestCharge: 0,
                extraGuests: 0,
                guestPerRoom
            };

            const arrival = new Date(checkinTime);
            arrival.setHours(0, 0, 0, 0);
            const departure = new Date(checkoutTime);
            departure.setHours(0, 0, 0, 0);

            const nights = Math.ceil((departure.getTime() - arrival.getTime()) / (1000 * 60 * 60 * 24));
            let basePrice = 0;
            // NOTE : ใช้ promotion price ถ้ามี
            if (selectedRoom.roomType.promotionBasePrice && selectedRoom.roomType.promotionBasePrice > 0) {
                basePrice = selectedRoom.roomType.promotionBasePrice;
                hasPromotion = true;
            } else {
                basePrice = selectedRoom.roomType.basePrice || 0;
            }
            const amount = nights * basePrice;

            // const remainAmount = reservationId ? (checkinStore.formData.reservationPrice || 0) - (checkinStore.formData.depositAmount || 0) : amount;
            // const remainAmount = reservationId ? (amount || 0) - (checkinStore.formData.reservationPrice || 0) : amount;

            // checkinStore.setFormData({ roomPrice: remainAmount });

            return {
                amount,
                unit: 'คืน',
                quantity: nights,
                canCalculate: true,
                hasPromotion,
                extraGuestCharge: extraGuestCharge * nights, // คูณด้วยจำนวนคืน
                extraGuests,
                guestPerRoom
            };
        }
    };


    useEffect(() => {
        return () => {
            checkinStore.reset();
        };
    }, []);

    return (
        <>
            <LoadingBackdrop open={isPageLoading} message="กำลังโหลดข้อมูลเช็คอิน..." />
            <CheckinView
                availableRooms={checkinStore.availableRooms.map(room => ({
                    id: room.id,
                    roomNumber: room.number,
                    floor: room.floor,
                    status: room.status,
                    roomType: { name: room.roomType?.name || 'N/A' },
                }))}
                todayReservations={checkinStore.todayReservations.map(res => ({
                    id: res.id,
                    bookingNumber: res.bookingNumber,
                    guest: { name: res.guest?.name || 'N/A', phone: res.guest?.phone || '' },
                    room: { roomNumber: res.room?.number || 'N/A', id: res.room?.id || '' },
                    arrivalDate: res.arrivalDate,
                    billingType: res.billingType,
                    checkinTime: res.checkinTime,
                    checkoutTime: res.checkoutTime,
                }))}
                upcomingReservations={checkinStore.upcomingReservations.map(res => ({
                    id: res.id,
                    bookingNumber: res.bookingNumber,
                    guest: { name: res.guest?.name || 'N/A', phone: res.guest?.phone || '' },
                    room: { roomNumber: res.room?.number || 'N/A', id: res.room?.id || '' },
                    arrivalDate: res.arrivalDate,
                    billingType: res.billingType,
                    checkinTime: res.checkinTime,
                    checkoutTime: res.checkoutTime,
                }))}
                formData={{
                    reservationId: checkinStore.formData.reservationId,
                    roomId: checkinStore.formData.roomId,
                    guestName: checkinStore.formData.guestName,
                    guestPhone: checkinStore.formData.guestPhone,
                    guestEmail: checkinStore.formData.guestEmail,
                    citizenId: checkinStore.formData.citizenId,
                    licensePlate: checkinStore.formData.licensePlate,
                    numberOfGuests: checkinStore.formData.numberOfGuests ?? 1,
                    billingType: checkinStore.formData.billingType,
                    checkinTime: checkinStore.formData.checkinTime,
                    checkoutTime: checkinStore.formData.checkoutTime,
                    depositAmount: checkinStore.formData.depositAmount ?? 0,
                    specialRequests: checkinStore.formData.specialRequests,
                    paymentMethod: checkinStore.formData.paymentMethod,
                    roomPrice: checkinStore.formData.roomPrice || 0,
                    reservationPrice: checkinStore.formData.reservationPrice || 0,
                    companyName: checkinStore.formData.companyName,
                    taxId: checkinStore.formData.taxId,
                    address: checkinStore.formData.address,
                    subDistrict: checkinStore.formData.subDistrict,
                    district: checkinStore.formData.district,
                    province: checkinStore.formData.province,
                    zipCode: checkinStore.formData.zipCode,
                    isTaxInvoiceRequired: checkinStore.formData.isTaxInvoiceRequired,
                }}
                selectedReservation={checkinStore.selectedReservation}
                checkinMode={checkinStore.checkinMode}
                lprCapturing={checkinStore.lprCapturing}
                lprResult={checkinStore.lprResult}
                lprError={lprError}
                onDismissLprError={() => setLprError(null)}
                onLprImageSelected={handleLprPlateImage}
                lprIpCameraEnabled={lprIpCameraEnabled}
                isValid={checkinStore.isValid}
                isSubmitting={checkinStore.isSubmitting}
                onFormChange={handleFormChange}
                onCheckinModeChange={handleCheckinModeChange}
                onReservationSelect={handleReservationSelect}
                onSubmit={handleSubmit}
                onReset={handleReset}
                error={emailError}
                calculateTotalAmount={calculateTotalAmount}
                checkoutTimeAvailabilityWarning={checkoutTimeAvailabilityWarning}
                isEditMode={isEditMode}
                onCancelCheckin={handleCancelCheckin}
            />

            {/* Confirm Checkin Dialog */}
            <Dialog
                open={showConfirmDialog}
                onClose={handleCancelConfirm}
                maxWidth="xs"
                fullWidth
            >
                <DialogTitle sx={{ fontWeight: 700 }}>
                    {isEditMode ? 'ยืนยันการแก้ไขข้อมูล' : 'ยืนยันการเช็คอิน'}
                </DialogTitle>
                <DialogContent dividers sx={{ p: 0 }}>
                    {(() => {
                        const { formData, selectedReservation } = checkinStore;
                        const room = checkinStore.availableRooms.find(r => r?.id === formData.roomId)
                            || roomsStore.rooms.find(r => r.id === formData.roomId);
                        const roomNumber = room?.number || selectedReservation?.room?.number || '-';
                        const roomTypeName = (room as { roomType?: { name?: string } })?.roomType?.name || selectedReservation?.room?.roomType?.name || '';
                        const billingLabel = formData.billingType === 'daily' ? 'รายวัน' : formData.billingType === 'hourly' ? 'รายชั่วโมง' : 'ชั่วคราว';
                        const fmt = (d?: Date | string | null) => d ? new Date(d).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }) : '-';
                        const total = calculateTotalAmount();
                        const paymentLabel: Record<string, string> = {
                            cash: 'เงินสด', credit_card: 'บัตรเครดิต', bank_transfer: 'โอนเงิน', other: 'อื่นๆ',
                        };

                        const Row = ({ label, value }: { label: string; value: string }) => (
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', px: 2.5, py: 1.1 }}>
                                <Typography variant="body2" color="text.secondary" sx={{ flexShrink: 0, mr: 2 }}>{label}</Typography>
                                <Typography variant="body2" fontWeight={500} textAlign="right">{value}</Typography>
                            </Box>
                        );

                        const totalWithExtras = total.amount + total.extraGuestCharge;
                        const remainingAmount = total.canCalculate
                            ? totalWithExtras - Number(formData.roomPrice || 0) - Number(formData.reservationPrice || 0)
                            : 0;
                        const thb = (n: number) => `฿${Math.round(n).toLocaleString('th-TH')}`;

                        return (
                            <>
                                {/* Room hero */}
                                <Box sx={{ px: 2.5, py: 2 }}>
                                    <Typography variant="caption" color="text.secondary">ห้องพัก</Typography>
                                    <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1.5, mt: 0.25 }}>
                                        <Typography variant="h4" fontWeight={800} color="primary" lineHeight={1}>{roomNumber}</Typography>
                                        <Typography variant="body2" color="text.secondary">{[roomTypeName, billingLabel].filter(Boolean).join(' · ')}</Typography>
                                    </Box>
                                </Box>

                                <Divider />

                                <Row label="เช็คอิน" value={fmt(formData.checkinTime)} />
                                <Row label="เช็คเอาท์" value={fmt(formData.checkoutTime)} />
                                {total.canCalculate && total.quantity > 0 && (
                                    <Row label="จำนวน" value={`${total.quantity} ${total.unit}`} />
                                )}

                                <Divider />

                                <Row label="ชื่อลูกค้า" value={formData.guestName || '-'} />
                                <Row label="เบอร์โทร" value={formData.guestPhone || '-'} />
                                <Row label="จำนวนผู้เข้าพัก" value={`${formData.numberOfGuests || 1} คน`} />
                                {formData.licensePlate && <Row label="ทะเบียนรถ" value={formData.licensePlate} />}

                                <Divider />

                                <Row label="วิธีชำระเงิน" value={paymentLabel[formData.paymentMethod || ''] || '-'} />
                                {formData.depositAmount
                                    ? <Row label="มัดจำ" value={thb(Number(formData.depositAmount))} />
                                    : null}

                                {formData.specialRequests && (
                                    <>
                                        <Divider />
                                        <Row label="หมายเหตุ" value={formData.specialRequests} />
                                    </>
                                )}

                                {total.canCalculate && (
                                    <>
                                        <Divider />
                                        <Row label="ยอดรวม" value={thb(totalWithExtras)} />
                                        {total.extraGuestCharge > 0 && (
                                            <Row label={`ค่าผู้เข้าพักเกิน (${total.extraGuests} คน)`} value={thb(total.extraGuestCharge)} />
                                        )}
                                        {Number(formData.reservationPrice) > 0 && (
                                            <Row label="ชำระแล้ว (มัดจำจอง)" value={thb(Number(formData.reservationPrice))} />
                                        )}
                                        {remainingAmount === 0 ? (
                                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', px: 2.5, py: 1.1 }}>
                                                <Typography variant="body2" color="success.main" fontWeight={600}>ชำระครบแล้ว</Typography>
                                                <Typography variant="body2" color="success.main" fontWeight={600}>✓</Typography>
                                            </Box>
                                        ) : (
                                            <Box sx={{
                                                mx: 2.5, mt: 0.5, mb: 1.5, px: 2, py: 1.25,
                                                bgcolor: remainingAmount > 0 ? 'error.main' : 'warning.main',
                                                borderRadius: 1.5,
                                                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                            }}>
                                                <Typography variant="body2" fontWeight={600} color="white">
                                                    {remainingAmount > 0 ? 'ค้างชำระ' : 'คืนเงิน'}
                                                </Typography>
                                                <Typography variant="h6" fontWeight={700} color="white">
                                                    {thb(Math.abs(remainingAmount))}
                                                </Typography>
                                            </Box>
                                        )}
                                    </>
                                )}
                            </>
                        );
                    })()}
                </DialogContent>

                <DialogActions sx={{ px: 2, py: 1.5, gap: 1 }}>
                    <Button onClick={handleCancelConfirm} variant="outlined" sx={{ flex: 1 }}>
                        ยกเลิก
                    </Button>
                    <Button onClick={handleConfirmCheckin} variant="contained" sx={{ flex: 2 }} autoFocus>
                        {isEditMode ? 'อัปเดต' : 'ยืนยัน'}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Cancel Checkin Confirmation Dialog */}
            <Dialog
                open={showCancelDialog}
                onClose={() => setShowCancelDialog(false)}
                maxWidth="xs"
                fullWidth
            >
                <DialogTitle>ยืนยันการยกเลิก</DialogTitle>
                <DialogContent>
                    <Typography>
                        คุณต้องการยกเลิกการการเช็คอินและกลับไปหน้าจัดการห้อง ใช่หรือไม่?
                    </Typography>
                    <Typography variant="body2" color="warning.main" sx={{ mt: 1 }}>
                        ข้อมูลที่แก้ไขจะไม่ถูกบันทึก
                    </Typography>
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <Button
                        onClick={() => setShowCancelDialog(false)}
                        variant="outlined"
                        sx={{ borderRadius: 2 }}
                    >
                        ไม่ยกเลิก
                    </Button>
                    <Button
                        onClick={handleConfirmCancel}
                        variant="contained"
                        color="error"
                        sx={{ borderRadius: 2 }}
                        autoFocus
                    >
                        ยืนยันยกเลิก
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
});

export default CheckinController;
