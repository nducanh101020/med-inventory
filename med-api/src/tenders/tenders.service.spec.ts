import { CacheModule } from '@nestjs/cache-manager';
import {
  BadRequestException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { GOOGLE_TOKEN_VERIFIER } from '../auth/google-token-verifier.port';
import { TokenSessionService } from '../auth/token-session.service';
import { appConfig } from '../config';
import { workerEnvStorage } from '../config/worker-env.context';
import { updateSheetSettingsSchema } from '../settings/sheet-config.schema';
import { SheetConfigService } from '../settings/sheet-config.service';
import { SettingsModule } from '../settings/settings.module';
import { NestSheetCacheAdapter } from '../sheets/nest-sheet-cache.adapter';
import { SHEET_CACHE_PORT } from '../sheets/sheet-cache.port';
import {
  SHEET_FEED_PORT,
  type SheetFeedPort,
} from '../sheets/sheet-feed.port';
import { createMemoryKv } from '../testing/memory-kv';
import { TendersController } from './tenders.controller';
import { TendersService } from './tenders.service';

describe('TendersService', () => {
  const user = {
    sub: 'sub-alice',
    email: 'alice@hospital.vn',
    accessToken: 'token-alice',
  };

  async function buildService(
    sheetFeed: SheetFeedPort,
    tendersId = 't-id',
    chemicalTendersId = 'hc-id',
  ) {
    process.env.SPREADSHEET_TENDERS_ID = tendersId;
    process.env.SPREADSHEET_CHEMICAL_TENDERS_ID = chemicalTendersId;

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, load: [appConfig] }),
        CacheModule.register({ ttl: 60_000 }),
        SettingsModule,
      ],
      controllers: [TendersController],
      providers: [
        TendersService,
        TokenSessionService,
        { provide: SHEET_CACHE_PORT, useClass: NestSheetCacheAdapter },
        { provide: SHEET_FEED_PORT, useValue: sheetFeed },
        {
          provide: GOOGLE_TOKEN_VERIFIER,
          useValue: { verify: vi.fn() },
        },
      ],
    }).compile();

    return {
      moduleRef,
      controller: moduleRef.get(TendersController),
      service: moduleRef.get(TendersService),
      tokenSessions: moduleRef.get(TokenSessionService),
      sheetConfig: moduleRef.get(SheetConfigService),
    };
  }

  it('returns NOT_CONFIGURED cleanly without calling Sheets when SPREADSHEET_TENDERS_ID is empty', async () => {
    const fetchSheetRanges = vi.fn();
    const sheetFeed: SheetFeedPort = {
      fetchSheetRanges,
      checkAccess: vi.fn(),
    };
    const { moduleRef, service } = await buildService(sheetFeed, '');

    const res = await service.getTenders(user);
    expect(res).toMatchObject({
      status: 'NOT_CONFIGURED',
      spreadsheetId: '',
      screen: 'tenders',
    });
    expect(fetchSheetRanges).not.toHaveBeenCalled();

    await moduleRef.close();
  });

  it('invalidates token session and throws UnauthorizedException when Sheets returns UNAUTHENTICATED', async () => {
    const sheetFeed: SheetFeedPort = {
      fetchSheetRanges: vi.fn().mockResolvedValue({ status: 'UNAUTHENTICATED' }),
      checkAccess: vi.fn(),
    };
    const { moduleRef, service, tokenSessions } = await buildService(sheetFeed);
    const invalidateSpy = vi.spyOn(tokenSessions, 'invalidate');

    await expect(service.getTenders(user)).rejects.toThrow(
      UnauthorizedException,
    );
    expect(invalidateSpy).toHaveBeenCalledWith('token-alice');
    await moduleRef.close();
  });

  it('does not cache PERMISSION_DENIED so newly granted users receive data on next call', async () => {
    const fetchSheetRanges = vi
      .fn()
      .mockResolvedValueOnce({
        status: 'PERMISSION_DENIED',
        spreadsheetId: 't-id',
        reason: 'FORBIDDEN',
      })
      .mockResolvedValueOnce({
        status: 'OK',
        ranges: {
          'Thông tin gói thầu!A1:S': [],
          'Ban nhap thong tin VTTH!A1:N': [],
        },
      });

    const sheetFeed: SheetFeedPort = {
      fetchSheetRanges,
      checkAccess: vi.fn(),
    };
    const { moduleRef, service } = await buildService(sheetFeed);

    const first = await service.getTenders(user);
    expect(first.status).toBe('PERMISSION_DENIED');

    const second = await service.getTenders(user);
    expect(second.status).toBe('OK');
    expect(fetchSheetRanges).toHaveBeenCalledTimes(2);

    await moduleRef.close();
  });

  it('returns NOT_CONFIGURED cleanly without calling Sheets when SPREADSHEET_CHEMICAL_TENDERS_ID is empty', async () => {
    const fetchSheetRanges = vi.fn();
    const sheetFeed: SheetFeedPort = {
      fetchSheetRanges,
      checkAccess: vi.fn(),
    };
    const { moduleRef, service } = await buildService(sheetFeed, 't-id', '');

    const res = await service.getChemicalTenders(user);
    expect(res).toMatchObject({
      status: 'NOT_CONFIGURED',
      spreadsheetId: '',
      screen: 'chemical-tenders',
    });
    expect(fetchSheetRanges).not.toHaveBeenCalled();

    await moduleRef.close();
  });

  it('fetches and parses HCXN ranges via getChemicalTenders', async () => {
    const fetchSheetRanges = vi.fn().mockResolvedValue({
      status: 'OK',
      ranges: {
        'Thông tin gói thầu!A1:T': [],
        'Ban nhap thong tin HCXN!A1:U': [],
      },
    });
    const sheetFeed: SheetFeedPort = {
      fetchSheetRanges,
      checkAccess: vi.fn(),
    };
    const { moduleRef, service } = await buildService(sheetFeed);

    const result = await service.getChemicalTenders(user);
    expect(result.status).toBe('OK');
    expect(fetchSheetRanges).toHaveBeenCalledWith('token-alice', 'hc-id', [
      'Thông tin gói thầu!A1:T',
      'Ban nhap thong tin HCXN!A1:U',
    ]);

    await moduleRef.close();
  });

  it('throws NotFoundException when custom tender sourceId is not configured', async () => {
    const kv = createMemoryKv();
    const fetchSheetRanges = vi.fn();
    const sheetFeed: SheetFeedPort = {
      fetchSheetRanges,
      checkAccess: vi.fn(),
    };

    await workerEnvStorage.run(
      { env: { MED_CONFIG_KV: kv } },
      async () => {
        const { moduleRef, controller } = await buildService(sheetFeed);

        await expect(
          controller.getCustomTenderSource(
            { user } as never,
            'missing-source',
            { refresh: false },
          ),
        ).rejects.toThrow(NotFoundException);
        expect(fetchSheetRanges).not.toHaveBeenCalled();

        await moduleRef.close();
      },
    );
  });

  it('loads custom tender source via adaptive parser, caches with sourceId + formatPreset key, and supports ?refresh=true', async () => {
    const kv = createMemoryKv();
    const fetchSheetRanges = vi.fn().mockResolvedValue({
      status: 'OK',
      ranges: {
        'Thông tin gói thầu!A1:S': [
          ['STT', 'Tên gói thầu', 'Các phần trúng thầu', 'Phần', 'Quyết định phê duyệt Kế hoạch', 'Giá trị các phần', 'Quyết định phê duyệt KQLCNT', 'Quyết định phê duyệt KQLCNT (BV)', 'Thương thảo hợp đồng số.. ngày...', 'Đơn vị cung cấp', 'Mã Số Thuế', 'Số Hợp đồng', 'Ngày ký hợp đồng', 'Ngày thanh lý hợp đồng', 'Giá trị các phần', 'Giá trị hàng hóa đã nghiệm thu', 'Thanh lý hợp đồng', 'Còn lại', 'Giá trị hợp đồng bằng chữ'],
          ['1', 'Gói VTTH 2027', 'Vật tư tim mạch', 'TM27', '10/QĐ', '100.000.000', '20/QĐ', '', '', 'Công ty A', '103657372', 'HD-TM27', '05/02/2027', '', '100.000.000', '0', '', '100.000.000', 'Một trăm triệu'],
        ],
        'VTTH_2027!A1:O': [
          ['GÓI THẦU CHUYÊN KHOA 2027'],
          ['Đơn vị cung cấp', '', 'Mã', 'Số hợp đồng', 'Đơn vị tính', 'Các khoa dự trù', 'Danh mục', 'Tên thương mại', 'Đơn giá', 'Số lượng trúng thầu', 'Tùy chọn mua thêm', 'Gọi hàng', 'Số lượng đã thực hiện', 'Còn lại thầu', '% đã thực hiện'],
          ['Công ty A', 'TM27', 'TM27-1', 'HD-TM27', 'Bộ', 'Tim mạch', 'Stent', 'Coroflex ISAR', '10.000.000', '10', '0', '2', '2', '8', '20,00%'],
        ],
      },
    });
    const sheetFeed: SheetFeedPort = {
      fetchSheetRanges,
      checkAccess: vi.fn(),
    };

    await workerEnvStorage.run(
      { env: { MED_CONFIG_KV: kv } },
      async () => {
        const { moduleRef, controller, sheetConfig } =
          await buildService(sheetFeed);

        const buildPayload = (formatPreset: 'vtth' | 'hcxn') =>
          updateSheetSettingsSchema.parse({
            summaryDate: '2027-03-01',
            sheets: {
              retailWarehouse: {
                spreadsheetLinkOrId: '',
                summaryRange: 'XNT_KHOLE!A1:Z',
                historyRange: 'nhap_su_dung kho le!A1:O',
              },
              mainWarehouse: {
                spreadsheetLinkOrId: '',
                summaryRange: 'TongHop!A1:K',
                inboundRange: 'NhapKho!A1:L',
                outboundRange: 'XuatKho!A1:L',
                catalogRange: 'DM_VatTu!A1:K',
              },
              tenders: {
                spreadsheetLinkOrId: '',
                contractsRange: 'Thông tin gói thầu!A1:S',
                itemsRange: 'Ban nhap thong tin VTTH!A1:N',
              },
              chemicalTenders: {
                spreadsheetLinkOrId: '',
                contractsRange: 'Thông tin gói thầu!A1:T',
                itemsRange: 'Ban nhap thong tin HCXN!A1:U',
              },
              tenderSources: [
                {
                  id: 'goi-vtth-2027',
                  name: 'Gói VTTH 2027',
                  formatPreset,
                  spreadsheetLinkOrId: 'custom-sheet-2027',
                  contractsRange: 'Thông tin gói thầu!A1:S',
                  itemsRange: 'VTTH_2027!A1:O',
                  pinnedToSidebar: true,
                },
              ],
            },
          });

        await sheetConfig.updateSettings(buildPayload('vtth'));

        const first = await controller.getCustomTenderSource(
          { user } as never,
          'goi-vtth-2027',
          { refresh: false },
        );

        expect(first).toMatchObject({
          status: 'OK',
          source: {
            id: 'goi-vtth-2027',
            name: 'Gói VTTH 2027',
            formatPreset: 'vtth',
          },
          meta: { spreadsheetId: 'custom-sheet-2027' },
        });
        if (first.status === 'OK') {
          expect(first.items).toHaveLength(1);
          expect(first.items[0]).toMatchObject({
            code: 'TM27-1',
            tradeName: 'Coroflex ISAR',
          });
        }

        // Cached hit for same user, sourceId, and formatPreset
        await controller.getCustomTenderSource(
          { user } as never,
          'goi-vtth-2027',
          { refresh: false },
        );
        expect(fetchSheetRanges).toHaveBeenCalledTimes(1);

        // Refresh bypasses cache
        await controller.getCustomTenderSource(
          { user } as never,
          'goi-vtth-2027',
          { refresh: true },
        );
        expect(fetchSheetRanges).toHaveBeenCalledTimes(2);

        // Changing formatPreset on the same sourceId + spreadsheetId + ranges uses a distinct cache key
        await sheetConfig.updateSettings(buildPayload('hcxn'));
        const afterPresetChange = await controller.getCustomTenderSource(
          { user } as never,
          'goi-vtth-2027',
          { refresh: false },
        );
        expect(afterPresetChange).toMatchObject({
          status: 'OK',
          source: { id: 'goi-vtth-2027', formatPreset: 'hcxn' },
        });
        expect(fetchSheetRanges).toHaveBeenCalledTimes(3);

        // Different user gets isolated cache entry
        await controller.getCustomTenderSource(
          {
            user: {
              sub: 'sub-bob',
              email: 'bob@hospital.vn',
              accessToken: 'token-bob',
            },
          } as never,
          'goi-vtth-2027',
          { refresh: false },
        );
        expect(fetchSheetRanges).toHaveBeenCalledTimes(4);

        await moduleRef.close();
      },
    );
  });

  it('handles PERMISSION_DENIED (uncached) and UNAUTHENTICATED for custom tender sources', async () => {
    const kv = createMemoryKv();
    const fetchSheetRanges = vi
      .fn()
      .mockResolvedValueOnce({
        status: 'PERMISSION_DENIED',
        spreadsheetId: 'custom-hcxn-sheet',
        reason: 'FORBIDDEN',
      })
      .mockResolvedValueOnce({ status: 'UNAUTHENTICATED' });
    const sheetFeed: SheetFeedPort = {
      fetchSheetRanges,
      checkAccess: vi.fn(),
    };

    await workerEnvStorage.run(
      { env: { MED_CONFIG_KV: kv } },
      async () => {
        const { moduleRef, service, tokenSessions, sheetConfig } =
          await buildService(sheetFeed);
        const invalidateSpy = vi.spyOn(tokenSessions, 'invalidate');

        await sheetConfig.updateSettings(
          updateSheetSettingsSchema.parse({
            summaryDate: '2027-03-01',
            sheets: {
              retailWarehouse: {
                spreadsheetLinkOrId: '',
                summaryRange: 'XNT_KHOLE!A1:Z',
                historyRange: 'nhap_su_dung kho le!A1:O',
              },
              mainWarehouse: {
                spreadsheetLinkOrId: '',
                summaryRange: 'TongHop!A1:K',
                inboundRange: 'NhapKho!A1:L',
                outboundRange: 'XuatKho!A1:L',
                catalogRange: 'DM_VatTu!A1:K',
              },
              tenders: {
                spreadsheetLinkOrId: '',
                contractsRange: 'Thông tin gói thầu!A1:S',
                itemsRange: 'Ban nhap thong tin VTTH!A1:N',
              },
              chemicalTenders: {
                spreadsheetLinkOrId: '',
                contractsRange: 'Thông tin gói thầu!A1:T',
                itemsRange: 'Ban nhap thong tin HCXN!A1:U',
              },
              tenderSources: [
                {
                  id: 'sinh-pham-2027',
                  name: 'Sinh phẩm 2027',
                  formatPreset: 'hcxn',
                  spreadsheetLinkOrId: 'custom-hcxn-sheet',
                  contractsRange: 'Thông tin gói thầu!A1:T',
                  itemsRange: 'Ban nhap thong tin HCXN!A1:U',
                },
              ],
            },
          }),
        );

        const denied = await service.getCustomTenderSource(
          user,
          'sinh-pham-2027',
        );
        expect(denied).toMatchObject({
          status: 'PERMISSION_DENIED',
          spreadsheetId: 'custom-hcxn-sheet',
          screen: 'custom-tender',
          source: {
            id: 'sinh-pham-2027',
            name: 'Sinh phẩm 2027',
            formatPreset: 'hcxn',
          },
        });

        await expect(
          service.getCustomTenderSource(user, 'sinh-pham-2027'),
        ).rejects.toThrow(UnauthorizedException);
        expect(invalidateSpy).toHaveBeenCalledWith('token-alice');
        expect(fetchSheetRanges).toHaveBeenCalledTimes(2);

        await moduleRef.close();
      },
    );
  });

  it('loads monthly VT and HC invoices independently, caches per user, and degrades gracefully when one source is PERMISSION_DENIED', async () => {
    const fetchSheetRanges = vi
      .fn()
      .mockImplementation(async (_token, spreadsheetId, ranges) => {
        if (spreadsheetId === 't-id') {
          return {
            status: 'OK',
            ranges: {
              [ranges[0]]: [
                [
                  'STT',
                  'Hoá đơn',
                  'Ngày xuất hoá đơn',
                  'Đơn vị',
                  'Số tiền hoá đơn',
                  'Đơn vị cung cấp',
                ],
                ['1', '1647', '29/05/2026', 'LL', '100.000.000', 'Lê Lợi'],
              ],
            },
          };
        }
        return {
          status: 'PERMISSION_DENIED',
          spreadsheetId: 'hc-id',
          reason: 'FORBIDDEN',
        };
      });

    const sheetFeed: SheetFeedPort = {
      fetchSheetRanges,
      checkAccess: vi.fn(),
    };
    const { moduleRef, service } = await buildService(sheetFeed);

    const first = await service.getMonthlyInvoices(user);
    const second = await service.getMonthlyInvoices(user);

    expect(first.status).toBe('OK');
    expect(first.sources.vt.status).toBe('OK');
    expect(first.sources.hc.status).toBe('PERMISSION_DENIED');
    expect(first.months).toEqual([
      {
        month: '2026-05',
        vtAmountVnd: 100000000,
        hcAmountVnd: 0,
        vtCount: 1,
        hcCount: 0,
        totalAmountVnd: 100000000,
      },
    ]);
    // VT is cached on second call, HC PERMISSION_DENIED is not cached
    expect(second.months).toEqual(first.months);
    expect(fetchSheetRanges).toHaveBeenCalledTimes(3);

    await moduleRef.close();
  });

  it('rejects confirmOrder with CONFIRMATION_SHEET_NOT_CONFIGURED when orderConfirmation sheet is unset', async () => {
    const sheetFeed: SheetFeedPort = {
      fetchSheetRanges: vi.fn(),
      checkAccess: vi.fn(),
      appendValues: vi.fn(),
    };
    const { moduleRef, service } = await buildService(sheetFeed);

    await expect(
      service.confirmOrder(user, {
        category: 'VTTH',
        orderCode: 'GH-20261227-01',
        note: 'Gọi gấp',
        items: [
          {
            partCode: 'NS26',
            code: '0042',
            description: 'Dây dẫn nội soi',
            unit: 'Bộ',
            proposedQty: 10,
            unitPriceVnd: 150000,
            remainingQty: 100,
            supplier: 'Việt Đông',
          },
        ],
      }),
    ).rejects.toThrow(BadRequestException);

    await moduleRef.close();
  });

  it('appends 14-column log rows with auto-header on empty sheet and deduplicates repeated orderCode', async () => {
    const kv = createMemoryKv();
    const fetchSheetRanges = vi.fn().mockResolvedValue({
      status: 'OK',
      ranges: { 'XacNhanGoiHang!A1:N1': [] },
    });
    const appendValues = vi.fn().mockResolvedValue({
      status: 'OK',
      updatedRows: 2,
    });

    const sheetFeed: SheetFeedPort = {
      fetchSheetRanges,
      checkAccess: vi.fn(),
      appendValues,
    };

    await workerEnvStorage.run(
      { env: { MED_CONFIG_KV: kv } },
      async () => {
        const { moduleRef, service, sheetConfig } =
          await buildService(sheetFeed);

        await sheetConfig.updateSettings(
          updateSheetSettingsSchema.parse({
            summaryDate: '2026-12-27',
            sheets: {
              retailWarehouse: {
                spreadsheetLinkOrId: '',
                summaryRange: '',
                historyRange: '',
              },
              mainWarehouse: {
                spreadsheetLinkOrId: '',
                summaryRange: '',
                inboundRange: '',
                outboundRange: '',
                catalogRange: '',
              },
              tenders: {
                spreadsheetLinkOrId: '',
                contractsRange: '',
                itemsRange: '',
              },
              orderConfirmation: {
                spreadsheetLinkOrId: 'order-log-id',
                range: 'XacNhanGoiHang!A1:N',
              },
            },
          }),
        );

        const payload = {
          category: 'HCXN' as const,
          orderCode: 'GH-20261227-9999',
          note: 'Đợt tháng 12',
          items: [
            {
              partCode: 'XN26',
              code: 'XN26-1',
              description: 'Dung dịch pha loãng',
              tradeName: 'Cellpack DCL',
              unit: 'Thùng',
              proposedQty: 5,
              unitPriceVnd: 3000000,
              remainingQty: 60,
              supplier: 'Hamemy',
            },
          ],
        };

        const first = await service.confirmOrder(user, payload);
        expect(first).toMatchObject({
          status: 'OK',
          orderCode: 'GH-20261227-9999',
          appendedRows: 1,
          alreadyConfirmed: false,
        });
        expect(appendValues).toHaveBeenCalledTimes(1);
        const [, , rangeArg, rowsArg] = appendValues.mock.calls[0];
        expect(rangeArg).toBe('XacNhanGoiHang!A1:N');
        expect(rowsArg).toHaveLength(2); // Header row + 1 data row
        expect(rowsArg[0]).toHaveLength(14);
        expect(rowsArg[1][0]).toBe('GH-20261227-9999');
        expect(rowsArg[1][2]).toBe('HCXN');
        expect(rowsArg[1][6]).toBe('Cellpack DCL');
        expect(rowsArg[1][10]).toBe(15000000);
        expect(rowsArg[1][12]).toBe('alice@hospital.vn');
        expect(rowsArg[1][13]).toBe('Đợt tháng 12');

        const duplicate = await service.confirmOrder(user, payload);
        expect(duplicate).toMatchObject({
          status: 'OK',
          orderCode: 'GH-20261227-9999',
          alreadyConfirmed: true,
        });
        expect(appendValues).toHaveBeenCalledTimes(1);

        await moduleRef.close();
      },
    );
  });
});
