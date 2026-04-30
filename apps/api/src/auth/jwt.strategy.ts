import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/user.entity';
import { Hotel } from 'src/hotels/hotel.entity';

export interface JwtPayload {
    sub: string; // user id
    email: string;
    roleId: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
    constructor(
        @InjectRepository(User)
        private userRepository: Repository<User>,
        private configService: ConfigService,
        @InjectRepository(Hotel)
        private hotelRepository: Repository<Hotel>,
    ) {
        super({
            // รองรับทั้ง Bearer header (API calls) และ query param ?token=... (MJPEG stream)
            jwtFromRequest: ExtractJwt.fromExtractors([
                ExtractJwt.fromAuthHeaderAsBearerToken(),
                (req) => (req?.query?.token as string) ?? null,
            ]),
            ignoreExpiration: false,
            secretOrKey: configService.get<string>('JWT_SECRET') || 'your-secret-key',
            passReqToCallback: false,
        });
    }

    async validate(payload: JwtPayload) {
        const user = await this.userRepository.findOne({
            where: { id: payload.sub }
        });

        if (!user || user.status !== 'active') {
            throw new UnauthorizedException('User not found or inactive');
        }

        // TODO: Fetch hotelId from Hotel repository if needed
        const hotel = await this.hotelRepository.findOne({ where: {} });

        return {
            id: user.id,
            email: user.email,
            name: user.name,
            roleId: user.roleId,
            hotelId: hotel?.id,
        };
    }
}
