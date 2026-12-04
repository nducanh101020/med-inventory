import { Injectable } from '@nestjs/common';
import { TenderModuleStatusDto } from './dto/tender-module-status.dto';
import { TenderQueryDto } from './dto/tender-query.dto';

@Injectable()
export class TendersService {
  getModuleStatus(query: TenderQueryDto): TenderModuleStatusDto {
    return new TenderModuleStatusDto({
      module: 'tenders',
      status: 'initialized',
      supportedFilters: {
        search: query.search,
        percentOperator: query.percentOperator,
        percentValue: query.percentValue,
        suppliers: query.suppliers,
        page: query.page,
        limit: query.limit,
      },
    });
  }
}
