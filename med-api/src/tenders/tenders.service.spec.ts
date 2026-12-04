import { Test, TestingModule } from '@nestjs/testing';
import { PercentOperator, TenderQueryDto } from './dto/tender-query.dto';
import { TendersService } from './tenders.service';

describe('TendersService', () => {
  let service: TendersService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [TendersService],
    }).compile();

    service = module.get<TendersService>(TendersService);
  });

  it('should return initialized module status with filters', () => {
    const query = new TenderQueryDto();
    query.search = 'bom';
    query.percentOperator = PercentOperator.GTE;
    query.percentValue = 80;
    query.suppliers = ['CÔNG TY TNHH LÊ LỢI'];

    const result = service.getModuleStatus(query);

    expect(result).toEqual({
      module: 'tenders',
      status: 'initialized',
      supportedFilters: {
        search: 'bom',
        percentOperator: PercentOperator.GTE,
        percentValue: 80,
        suppliers: ['CÔNG TY TNHH LÊ LỢI'],
        page: 1,
        limit: 50,
      },
    });
  });
});
