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

    const moduleRef = await Test.createTestingModule({
      controllers: [TendersController],
      providers: [
        {
          provide: TendersService,
          useValue: {
            getTenders: vi.fn(),
            getChemicalTenders: vi.fn(),
            getCustomTenderSource,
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
});
