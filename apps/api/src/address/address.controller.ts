import { Controller, Get, Query } from '@nestjs/common';
import { AddressService } from './address.service';

@Controller('address')
export class AddressController {
  constructor(private readonly addressService: AddressService) {}

  @Get('search')
  search(@Query('q') query: string) {
    return this.addressService.searchAddress(query);
  }

  @Get('provinces')
  getProvinces() {
    return this.addressService.getProvinces();
  }

  @Get('districts')
  getDistricts(@Query('provinceId') provinceId: number) {
    return this.addressService.getDistricts(provinceId);
  }

  @Get('sub-districts')
  getSubDistricts(@Query('districtId') districtId: number) {
    return this.addressService.getSubDistricts(districtId);
  }
}
