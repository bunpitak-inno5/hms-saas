import {
    Controller,
    Post,
    UploadedFile,
    UseGuards,
    UseInterceptors,
    BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from 'src/auth/guards';
import { LprService } from './lpr.service';

const MAX_FILE_BYTES = 15 * 1024 * 1024;

type PlateUploadFile = {
    buffer: Buffer;
    originalname: string;
    mimetype: string;
};

@Controller('lpr')
@UseGuards(JwtAuthGuard)
export class LprController {
    constructor(private readonly lprService: LprService) { }

    @Post('recognize')
    @UseInterceptors(
        FileInterceptor('file', {
            limits: { fileSize: MAX_FILE_BYTES },
        }),
    )
    async recognize(@UploadedFile() file: PlateUploadFile) {
        if (!file?.buffer?.length) {
            throw new BadRequestException('Image file is required (field name: file)');
        }
        return this.lprService.recognizeFromBuffer(file.buffer, file.originalname, file.mimetype);
    }
}
