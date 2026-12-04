import { Controller, Get, Query } from '@nestjs/common';
import { TenderModuleStatusDto } from './dto/tender-module-status.dto';
import { TenderQueryDto } from './dto/tender-query.dto';
import { TendersService } from './tenders.service';

@Controller({ path: 'tenders', version: '1' })
export class TendersController {
  constructor(private readonly tendersService: TendersService) {}

  @Get()
  getStatus(@Query() query: TenderQueryDto): TenderModuleStatusDto {
    return this.tendersService.getModuleStatus(query);
  }
}
