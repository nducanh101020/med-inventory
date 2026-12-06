import { Global, Module } from '@nestjs/common';
import { SheetsModule } from '../sheets/sheets.module';
import { KvSheetConfigAdapter } from './kv-sheet-config.adapter';
import { SettingsController } from './settings.controller';
import { SHEET_CONFIG_PORT } from './sheet-config.port';
import { SheetConfigService } from './sheet-config.service';

@Global()
@Module({
  imports: [SheetsModule],
  controllers: [SettingsController],
  providers: [
    {
      provide: SHEET_CONFIG_PORT,
      useClass: KvSheetConfigAdapter,
    },
    SheetConfigService,
  ],
  exports: [SheetConfigService],
})
export class SettingsModule {}
