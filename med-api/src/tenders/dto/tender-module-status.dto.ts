import { Expose } from 'class-transformer';

export class TenderModuleStatusDto {
  @Expose()
  module: string;

  @Expose()
  status: 'initialized';

  @Expose()
  supportedFilters: {
    search?: string;
    percentOperator?: string;
    percentValue?: number;
    suppliers?: string[];
    page: number;
    limit: number;
  };

  constructor(partial: Partial<TenderModuleStatusDto>) {
    Object.assign(this, partial);
  }
}
