import axios from 'axios';

export interface ApiError {
    message: string;
    statusCode?: number;
    error?: string;
}

/**
 * Parse API error and return user-friendly message
 */
export const parseApiError = (error: unknown): string => {
    // Check if it's an axios error
    if (axios.isAxiosError(error)) {
        const statusCode = error.response?.status;
        const errorData = error.response?.data as ApiError | undefined;

        // Get error message from response
        const apiMessage = errorData?.message;

        // Return API message if available (backend already provides Thai messages)
        if (apiMessage) {
            // If it's an array, join the messages
            if (Array.isArray(apiMessage)) {
                return apiMessage.join(', ');
            }
            return apiMessage;
        }

        // Fallback messages based on status code
        switch (statusCode) {
            case 400:
                return 'ข้อมูลที่ส่งมาไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง';
            case 401:
                return 'อีเมลหรือรหัสผ่านไม่ถูกต้อง';
            case 403:
                return 'คุณไม่มีสิทธิ์เข้าถึงส่วนนี้';
            case 404:
                return 'ไม่พบข้อมูลที่ต้องการ';
            case 409:
                return 'ข้อมูลซ้ำกับที่มีอยู่ในระบบ';
            case 422:
                return 'ข้อมูลไม่ถูกต้องตามรูปแบบที่กำหนด';
            case 429:
                return 'มีการเข้าใช้งานมากเกินไป กรุณาลองใหม่ภายหลัง';
            case 500:
                return 'เกิดข้อผิดพลาดจากเซิร์ฟเวอร์ กรุณาลองใหม่อีกครั้ง';
            case 503:
                return 'ระบบไม่พร้อมให้บริการชั่วคราว กรุณาลองใหม่ภายหลัง';
            default:
                break;
        }

        // Network errors
        if (error.code === 'ECONNABORTED') {
            return 'การเชื่อมต่อหมดเวลา กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต';
        }

        if (error.code === 'ERR_NETWORK') {
            return 'ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต';
        }
    }

    // Check if it's a standard Error
    if (error instanceof Error) {
        return error.message;
    }

    // Default error message
    return 'เกิดข้อผิดพลาดที่ไม่ทราบสาเหตุ กรุณาลองใหม่อีกครั้ง';
};

/**
 * Error types for login
 */
export enum LoginErrorType {
    INVALID_CREDENTIALS = 'INVALID_CREDENTIALS',
    USER_NOT_ACTIVE = 'USER_NOT_ACTIVE',
    NETWORK_ERROR = 'NETWORK_ERROR',
    VALIDATION_ERROR = 'VALIDATION_ERROR',
    UNKNOWN_ERROR = 'UNKNOWN_ERROR',
}

/**
 * Parse login error and categorize it
 */
export const parseLoginError = (error: unknown): {
    type: LoginErrorType;
    message: string;
} => {
    if (axios.isAxiosError(error)) {
        const statusCode = error.response?.status;
        const errorMessage = error.response?.data?.message || '';

        // Check for specific error messages from backend
        if (typeof errorMessage === 'string') {
            if (errorMessage.includes('อีเมลหรือรหัสผ่านไม่ถูกต้อง') ||
                errorMessage.includes('Invalid credentials')) {
                return {
                    type: LoginErrorType.INVALID_CREDENTIALS,
                    message: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง',
                };
            }

            if (errorMessage.includes('ไม่ได้เปิดใช้งาน') ||
                errorMessage.includes('not active')) {
                return {
                    type: LoginErrorType.USER_NOT_ACTIVE,
                    message: 'บัญชีผู้ใช้ไม่ได้เปิดใช้งาน กรุณาติดต่อผู้ดูแลระบบ',
                };
            }
        }

        // Network errors
        if (error.code === 'ERR_NETWORK' || error.code === 'ECONNABORTED') {
            return {
                type: LoginErrorType.NETWORK_ERROR,
                message: 'ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต',
            };
        }

        // Validation errors
        if (statusCode === 400) {
            return {
                type: LoginErrorType.VALIDATION_ERROR,
                message: parseApiError(error),
            };
        }
    }

    // Unknown error
    return {
        type: LoginErrorType.UNKNOWN_ERROR,
        message: parseApiError(error),
    };
};
