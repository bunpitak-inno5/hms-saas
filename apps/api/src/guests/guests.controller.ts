import {
    Controller,
    Get,
    Post,
    Body,
    Patch,
    Param,
    Delete,
    Query,
} from '@nestjs/common';
import { GuestsService } from './guests.service';
import { CreateGuestDto, UpdateGuestDto } from '../../../../packages/shared/src/dto/guests/guest.dto';
import { IPaginationOptions } from '../common/interfaces/pagination.interface';

@Controller('guests')
export class GuestsController {
    constructor(private readonly guestsService: GuestsService) { }

    @Post()
    create(@Body() createGuestDto: CreateGuestDto) {
        return this.guestsService.createGuest(createGuestDto);
    }

    @Get()
    findAll(@Query() query: IPaginationOptions) {
        return this.guestsService.findAll(query);
    }

    @Get(':id')
    findOne(@Param('id') id: string) {
        return this.guestsService.findOne(id);
    }

    @Patch(':id')
    update(@Param('id') id: string, @Body() updateGuestDto: UpdateGuestDto) {
        return this.guestsService.updateGuest(id, updateGuestDto);
    }

    @Delete(':id')
    remove(@Param('id') id: string) {
        return this.guestsService.remove(id);
    }

    @Get('hotel/:hotelId')
    findByHotel(@Param('hotelId') hotelId: string) {
        return this.guestsService.findByHotel(hotelId);
    }

    @Get('email/:email')
    findByEmail(@Param('email') email: string) {
        return this.guestsService.findByEmail(email);
    }

    @Get('phone/:phone')
    findByPhone(@Param('phone') phone: string) {
        return this.guestsService.findByPhone(phone);
    }
}