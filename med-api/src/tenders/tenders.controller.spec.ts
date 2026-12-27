import {
  type INestApplication,
  StandardSchemaValidationPipe,
  VersioningType,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TendersController } from './tenders.controller';
import { TendersService } from './tenders.service';

describe('TendersController', () => {
  let app: INestApplication<App>;
  const getCustomTenderSource = vi.fn();
  const confirmOrder = vi.fn();

  beforeEach(async () => {
    getCustomTenderSource.mockReset().mockResolvedValue({
      status: 'OK',
      contracts: [],
      items: [],
      kpis: {
        totalPackages: 0,
        totalContractValueVnd: 0,
        totalItems: 0,
        parts: [],
        suppliers: [],
      },
      source: {
        id: 'goi-vtth-2027',
        name: 'Gói VTTH 2027',
        formatPreset: 'vtth',
      },
      meta: {
        spreadsheetId: 'sheet-1',
        cachedAt: '2027-01-01T00:00:00.000Z',
      },
    });

    confirmOrder.mockReset().mockResolvedValue({
      status: 'OK',
      orderCode: 'GH-20261227-01',
      appendedRows: 1,
      alreadyConfirmed: false,
      spreadsheetId: 'order-log-id',
      range: 'XacNhanGoiHang!A1:N',
    });

    const moduleRef = await Test.createTestingModule({
      controllers: [TendersController],
      providers: [
        {
          provide: TendersService,
          useValue: {
            getTenders: vi.fn(),
            getChemicalTenders: vi.fn(),
            getCustomTenderSource,
            getMonthlyInvoices: vi.fn(),
            confirmOrder,
          },
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.enableVersioning({
      type: VersioningType.URI,
      defaultVersion: '1',
    });
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new StandardSchemaValidationPipe({
        transform: true,
      }),
    );
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('rejects invalid :sourceId formatting at the HTTP boundary with 400 and forwards valid slugs', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/tenders/sources/Invalid_ID')
      .expect(400);
    await request(app.getHttpServer())
      .get('/api/v1/tenders/sources/-leading-dash')
      .expect(400);
    await request(app.getHttpServer())
      .get('/api/v1/tenders/sources/bad!slug')
      .expect(400);

    expect(getCustomTenderSource).not.toHaveBeenCalled();

    await request(app.getHttpServer())
      .get('/api/v1/tenders/sources/goi-vtth-2027?refresh=true')
      .expect(200);

    expect(getCustomTenderSource).toHaveBeenCalledWith(
      undefined,
      'goi-vtth-2027',
      true,
    );
  });

  it('validates confirm-order body with 400 when empty or proposedQty exceeds remainingQty, and forwards valid payloads', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/tenders/confirm-order')
      .send({ category: 'VTTH', orderCode: 'GH-1', items: [] })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/v1/tenders/confirm-order')
      .send({
        category: 'VTTH',
        orderCode: 'GH-1',
        items: [
          {
            partCode: 'NS26',
            code: '0042',
            description: 'Dây dẫn',
            unit: 'Bộ',
            proposedQty: 50,
            unitPriceVnd: 10000,
            remainingQty: 10,
            supplier: 'Việt Đông',
          },
        ],
      })
      .expect(400);

    expect(confirmOrder).not.toHaveBeenCalled();

    await request(app.getHttpServer())
      .post('/api/v1/tenders/confirm-order')
      .send({
        category: 'VTTH',
        orderCode: 'GH-1',
        note: 'Gấp',
        items: [
          {
            partCode: 'NS26',
            code: '0042',
            description: 'Dây dẫn',
            unit: 'Bộ',
            proposedQty: 10,
            unitPriceVnd: 10000,
            remainingQty: 20,
            supplier: 'Việt Đông',
          },
        ],
      })
      .expect(201);

    expect(confirmOrder).toHaveBeenCalledTimes(1);
  });
});
