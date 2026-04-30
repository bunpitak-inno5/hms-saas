/**
 * HMS response after proxying an image to the external LPR service (lpr_new).
 */
export interface LprDetectionSummaryDto {
    plateNumber: string | null;
    province: string | null;
    status: string;
    ocrConf: number;
}

export interface LprRecognizeResponseDto {
    /** Best plate text for the check-in form (number + optional province). */
    plateText: string | null;
    plateNumber: string | null;
    province: string | null;
    detections: LprDetectionSummaryDto[];
}
