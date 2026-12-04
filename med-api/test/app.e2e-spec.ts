import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { configureApp } from './../src/app.bootstrap';
import { AppModule } from './../src/app.module';
import { ShutdownService } from './../src/health/shutdown.service';

describe('Application (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET /api/v1 should return app info and x-request-id', () => {
    return request(app.getHttpServer())
      .get('/api/v1')
      .expect(200)
      .expect((res) => {
        expect(res.headers['x-request-id']).toBeDefined();
        expect(res.body).toEqual({
          name: 'med-inventory',
          status: 'ok',
        });
      });
  });

  it('GET /health/live should return ok', () => {
    return request(app.getHttpServer())
      .get('/health/live')
      .expect(200)
      .expect((res) => {
        expect(res.body).toHaveProperty('status', 'ok');
      });
  });

  it('GET /health/ready should return 503 when shutting down', () => {
    const shutdownService = app.get(ShutdownService);
    shutdownService.markShuttingDown();

    return request(app.getHttpServer()).get('/health/ready').expect(503);
  });

  it('GET /api/v1/tenders should transform and validate query parameters', () => {
    return request(app.getHttpServer())
      .get('/api/v1/tenders')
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

  it('GET /api/v1/tenders should reject unknown query params via ValidationPipe', () => {
    return request(app.getHttpServer())
      .get('/api/v1/tenders?unknownParam=bad')
      .expect(400)
      .expect((res) => {
        expect(res.body).toHaveProperty('statusCode', 400);
        expect(res.body).toHaveProperty('path', '/api/v1/tenders?unknownParam=bad');
        expect(res.body).toHaveProperty('requestId');
      });
  });
});
