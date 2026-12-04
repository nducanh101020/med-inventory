import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { configureApp } from './../src/app.bootstrap';
import { AppModule } from './../src/app.module';
import {
  GOOGLE_TOKEN_VERIFIER,
  type GoogleTokenVerifierPort,
  type VerifiedGoogleUser,
} from './../src/auth/google-token-verifier.port';
import { ShutdownService } from './../src/health/shutdown.service';
import {
  SHEET_FEED_PORT,
  type SheetAccessResult,
  type SheetFeedPort,
  type SheetFetchResult,
} from './../src/sheets/sheet-feed.port';

describe('Application (e2e)', () => {
  let app: INestApplication<App>;
  let verifyCalls: string[];
  let checkAccessCalls: Array<{ token: string; spreadsheetId: string }>;

  const fakeUsers = new Map<string, VerifiedGoogleUser>([
    [
      'token-alice',
      { sub: 'sub-alice', email: 'alice@hospital.vn', name: 'Alice' },
    ],
    ['token-bob', { sub: 'sub-bob', email: 'bob@hospital.vn', name: 'Bob' }],
  ]);

  const fakeTokenVerifier: GoogleTokenVerifierPort = {
    verify: async (accessToken: string) => {
      verifyCalls.push(accessToken);
      return fakeUsers.get(accessToken) ?? null;
    },
  };

  const fakeSheetFeed: SheetFeedPort = {
    fetchSheetRanges: async (
      _accessToken: string,
      spreadsheetId: string,
    ): Promise<SheetFetchResult> => ({
      status: 'PERMISSION_DENIED',
      spreadsheetId,
      reason: 'FORBIDDEN',
    }),
    checkAccess: async (
      accessToken: string,
      spreadsheetId: string,
    ): Promise<SheetAccessResult> => {
      checkAccessCalls.push({ token: accessToken, spreadsheetId });
      if (accessToken === 'token-alice' && spreadsheetId === 'retail-sheet') {
        return {
          status: 'PERMISSION_DENIED',
          spreadsheetId,
          reason: 'FORBIDDEN',
        };
      }
      if (accessToken === 'token-bob' && spreadsheetId !== 'retail-sheet') {
        return {
          status: 'PERMISSION_DENIED',
          spreadsheetId,
          reason: 'NOT_FOUND',
        };
      }
      return { status: 'GRANTED', spreadsheetId };
    },
  };

  beforeEach(async () => {
    process.env.SPREADSHEET_TENDERS_ID = 'tenders-sheet';
    process.env.SPREADSHEET_RETAIL_ID = 'retail-sheet';
    process.env.SPREADSHEET_MAIN_ID = 'main-sheet';
    verifyCalls = [];
    checkAccessCalls = [];

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(GOOGLE_TOKEN_VERIFIER)
      .useValue(fakeTokenVerifier)
      .overrideProvider(SHEET_FEED_PORT)
      .useValue(fakeSheetFeed)
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET /health/live stays @Public() without token', () => {
    return request(app.getHttpServer())
      .get('/health/live')
      .expect(200)
      .expect((res) => {
        expect(res.body).toHaveProperty('status', 'ok');
      });
  });

  it('GET /health/ready stays @Public() and returns 503 when shutting down', () => {
    const shutdownService = app.get(ShutdownService);
    shutdownService.markShuttingDown();

    return request(app.getHttpServer()).get('/health/ready').expect(503);
  });

  it('rejects unauthenticated or invalid Bearer requests with 401', async () => {
    await request(app.getHttpServer()).get('/api/v1').expect(401);
    await request(app.getHttpServer()).get('/api/v1/auth/me').expect(401);
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', 'Basic abc')
      .expect(401);
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer expired-token')
      .expect(401);
  });

  it('GET /api/v1 returns app info and x-request-id when authenticated', () => {
    return request(app.getHttpServer())
      .get('/api/v1')
      .set('Authorization', 'Bearer token-alice')
      .expect(200)
      .expect((res) => {
        expect(res.headers['x-request-id']).toBeDefined();
        expect(res.body).toEqual({
          name: 'med-inventory',
          status: 'ok',
        });
      });
  });

  it('GET /api/v1/auth/me returns user profile and per-sheet granted/denied matrix', () => {
    return request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer token-alice')
      .expect(200)
      .expect((res) => {
        expect(res.body).toEqual({
          user: {
            sub: 'sub-alice',
            email: 'alice@hospital.vn',
            name: 'Alice',
          },
          permissions: {
            tenders: { status: 'granted', spreadsheetId: 'tenders-sheet' },
            retailWarehouse: {
              status: 'denied',
              spreadsheetId: 'retail-sheet',
              reason: 'FORBIDDEN',
            },
            mainWarehouse: { status: 'granted', spreadsheetId: 'main-sheet' },
          },
        });
      });
  });

  it('GET /api/v1/auth/me rejects unknown query params via zod StandardSchemaValidationPipe', () => {
    return request(app.getHttpServer())
      .get('/api/v1/auth/me?unknownParam=bad')
      .set('Authorization', 'Bearer token-alice')
      .expect(400);
  });

  it('caches token verification and per-user permissions, isolates users, and bypasses on ?refresh=true', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer token-alice')
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer token-alice')
      .expect(200);

    expect(verifyCalls).toEqual(['token-alice']);
    expect(checkAccessCalls).toHaveLength(3);

    const bobRes = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer token-bob')
      .expect(200);

    expect(bobRes.body.permissions).toEqual({
      tenders: {
        status: 'denied',
        spreadsheetId: 'tenders-sheet',
        reason: 'NOT_FOUND',
      },
      retailWarehouse: { status: 'granted', spreadsheetId: 'retail-sheet' },
      mainWarehouse: {
        status: 'denied',
        spreadsheetId: 'main-sheet',
        reason: 'NOT_FOUND',
      },
    });
    expect(checkAccessCalls).toHaveLength(6);

    await request(app.getHttpServer())
      .get('/api/v1/auth/me?refresh=true')
      .set('Authorization', 'Bearer token-alice')
      .expect(200);

    expect(checkAccessCalls).toHaveLength(9);
  });

  it('GET /api/v1/tenders transforms query params when authenticated', () => {
    return request(app.getHttpServer())
      .get('/api/v1/tenders')
      .set('Authorization', 'Bearer token-alice')
      .query({
        search: '  NS26 ',
        percentOperator: 'gte',
        percentValue: '80',
        suppliers: 'Việt Đông,Lê Lợi',
      })
      .expect(200)
      .expect((res) => {
        expect(res.body).toEqual({
          module: 'tenders',
          status: 'initialized',
          supportedFilters: {
            search: 'NS26',
            percentOperator: 'gte',
            percentValue: 80,
            suppliers: ['Việt Đông', 'Lê Lợi'],
            page: 1,
            limit: 50,
          },
        });
      });
  });

  it('GET /api/v1/tenders rejects unknown query params via ValidationPipe', () => {
    return request(app.getHttpServer())
      .get('/api/v1/tenders?unknownParam=bad')
      .set('Authorization', 'Bearer token-alice')
      .expect(400)
      .expect((res) => {
        expect(res.body).toHaveProperty('statusCode', 400);
        expect(res.body).toHaveProperty('path', '/api/v1/tenders?unknownParam=bad');
        expect(res.body).toHaveProperty('requestId');
      });
  });
});
