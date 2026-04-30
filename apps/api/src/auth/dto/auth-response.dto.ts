export class AuthResponseDto {
    accessToken: string;
    refreshToken: string;
    user: {
        id: string;
        email: string;
        name: string;
        roleId: string;
        roleCode?: string; // เพิ่ม role code
        hotelId: string;
        phone?: string;
        externalUserId?: string;
        externalTenantId?: string;
    };
}
