import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AddressController } from './address.controller';
import { AddressService } from './address.service';
import { Province } from './entities/province.entity';
import { District } from './entities/district.entity';
import { SubDistrict } from './entities/sub-district.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Province, District, SubDistrict])],
  controllers: [AddressController],
  providers: [AddressService],
  exports: [AddressService],
})
export class AddressModule {}
