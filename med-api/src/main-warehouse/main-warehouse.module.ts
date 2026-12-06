import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { SettingsModule } from '../settings/settings.module';
import { SheetsModule } from '../sheets/sheets.module';
import { MainWarehouseController } from './main-warehouse.controller';
import { MainWarehouseService } from './main-warehouse.service';

@Module({
  imports: [AuthModule, SheetsModule, SettingsModule],
  controllers: [MainWarehouseController],
  providers: [MainWarehouseService],
})
export class MainWarehouseModule {}
