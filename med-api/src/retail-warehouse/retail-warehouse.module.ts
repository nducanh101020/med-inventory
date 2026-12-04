import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { SheetsModule } from '../sheets/sheets.module';
import { RetailWarehouseController } from './retail-warehouse.controller';
import { RetailWarehouseService } from './retail-warehouse.service';

@Module({
  imports: [SheetsModule, AuthModule],
  controllers: [RetailWarehouseController],
  providers: [RetailWarehouseService],
  exports: [RetailWarehouseService],
})
export class RetailWarehouseModule {}
