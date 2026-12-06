import {
  Body,
  Controller,
  Delete,
  Get,
  Put,
} from '@nestjs/common';
import {
  type ValidatedUpdateSheetSettings,
  updateSheetSettingsSchema,
} from './sheet-config.schema';
import { SheetConfigService } from './sheet-config.service';
import type { SheetSettingsResponse } from './sheet-config.types';

@Controller('settings/sheets')
export class SettingsController {
  constructor(private readonly sheetConfig: SheetConfigService) {}

  @Get()
  getSettings(): Promise<SheetSettingsResponse> {
    return this.sheetConfig.getSettings();
  }

  @Put()
  updateSettings(
    @Body({ schema: updateSheetSettingsSchema })
    body: ValidatedUpdateSheetSettings,
  ): Promise<SheetSettingsResponse> {
    return this.sheetConfig.updateSettings(body);
  }

  @Delete()
  resetSettings(): Promise<SheetSettingsResponse> {
    return this.sheetConfig.resetSettings();
  }
}
