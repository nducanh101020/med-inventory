import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { configureApp } from './../src/app.bootstrap';
import { AppModule } from './../src/app.module';
import { workerEnvStorage } from './../src/config/worker-env.context';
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

const SAMPLE_CONTRACTS_GRID: string[][] = [
  [
    'STT',
    'Tên gói thầu',
    'Các phần trúng thầu',
    'Phần',
    'Quyết định phê duyệt Kế hoạch',
    'Giá trị các phần',
    'Quyết định phê duyệt KQLCNT',
    'Quyết định phê duyệt KQLCNT (BV)',
    'Thương thảo hợp đồng số.. ngày...',
    'Đơn vị cung cấp',
    'Mã Số Thuế',
    'Số Hợp đồng',
    'Ngày ký hợp đồng',
    'Ngày thanh lý hợp đồng',
    'Giá trị các phần',
    'Giá trị hàng hóa đã nghiệm thu',
    'Thanh lý hợp đồng',
    'Còn lại',
    'Giá trị hợp đồng bằng chữ',
  ],
  [
    '1',
    'Mua sắm vật tư tiêu hao 2026',
    'Vật tư sử dụng nội soi can thiệp',
    'NS26',
    '324/QĐ-BV',
    '57.460.000',
    '368/QĐ-BV ngày 19/05/2026',
    '368/QĐ-BV ngày 19/05/2026',
    '15/05/2026',
    'CÔNG TY TNHH THIẾT BỊ Y TẾ VIỆT ĐÔNG',
    '0106215710',
    'HD2600117324_2605221637',
    '22/5/2026',
    '',
    '60.000.000',
    '10.000.000',
    '',
    '47.460.000',
    'Năm mươi bảy triệu',
  ],
  [
    '2',
    'Mua sắm vật tư tiêu hao 2026',
    'Bông thấm, Băng, gạc',
    'BG26',
    '324/QĐ-BV',
    '476.334.114',
    '368/QĐ-BV',
    '368/QĐ-BV',
    '15/05/2026',
    'CÔNG TY TNHH LÊ LỢI',
    '500391288',
    'HD2600117265_2605221619',
    '22/05/2026',
    '',
    '476.334.114',
    '',
    '',
    '476334114',
    'Bốn trăm bảy mươi sáu triệu',
  ],
  ['', '', '', '', '', '', '', '', '', 'Việt Đông', '', '', '', '', '57.460.000'],
  ['Tổng', '', '', 'Lê Lợi', '', '', '', '', '', 'Lê Lợi', '', '', '', '', '2.684.270.064'],
];

const SAMPLE_ITEMS_GRID: string[][] = [
  [
    'Đơn vị cung cấp',
    '',
    'Mã',
    'Số hợp đồng',
    'Đơn vị tính',
    'Các khoa dự trù',
    'Danh mục',
    'Đơn giá',
    'Số lượng trúng thầu',
    'Tùy chọn mua thêm',
    'Gọi hàng',
    'Số lượng đã thực hiện',
    'Còn lại thầu',
    '% đã thực hiện ',
  ],
  [],
  [],
  ['', '', '', '', '', '', '', '', '5.579.891.064', '36.136.500', '', '2.128.860.470', '3.451.030.594', '38,15%'],
  [
    'CÔNG TY TNHH THIẾT BỊ Y TẾ VIỆT ĐÔNG ',
    'NS26',
    'NS26-1',
    'HD2600117324_2605221637',
    'Cái',
    'Nội soi',
    'Thòng lọng cắt nóng độ mở 25mm',
    '500.000',
    '5',
    '',
    '',
    '0',
    '5',
    '0,00%',
  ],
  [
    'CÔNG TY TNHH LÊ LỢI',
    'BG26',
    'BG26-1',
    'HD2600117265_2605221619',
    'Cái',
    'Ngoại',
    'Băng gạc vô khuẩn',
    '400.000',
    '15',
    '2',
    '15',
    '15',
    '0',
    '100,00%',
  ],
];

const SAMPLE_XNT_KHOLE_GRID: string[][] = [
  ['I. TỔNG HỢP THEO VẬT TƯ / HÓA CHẤT'],
  [],
  [],
  [],
  ['BÁO CÁO KHO LẺ'],
  [
    'ID VT',
    'Tên vật tư / hóa chất',
    'Loại vật tư',
    'ĐVT',
    'Đơn giá',
    'Tồn đầu kỳ',
    'Nhập trong kỳ',
    'Khoa Khám bệnh',
    'Khoa Nội',
    'Khoa Ngoại',
    'Khoa Gây mê hồi sức',
    'Khoa Phục hồi chức năng',
    'Khoa Sản',
    'Khoa Hồi sức chống độc',
    'Khoa Lão khoa',
    'Khoa Nhi',
    'Khoa Châm cứu',
    'Khoa Ngũ Quan',
    'Phòng khám A',
    'Tổng hoàn trả',
    'Số lượng sử dụng kho lẻ',
    ' Giá trị sử dụng ',
    'Tồn cuối kỳ',
    'Giá trị tồn cuối',
    'Tồn gốc KL (01/10)',
    'STT',
  ],
  [
    'BOM049',
    'Bơm tiêm MPV 5ml',
    '',
    'Cái',
    '819',
    '1.000',
    '0',
    '0',
    '0',
    '370',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '81',
    '0',
    '0',
    '451',
    '369.369',
    '549',
    '449.631',
    '1.000',
    '1',
  ],
  [
    'DMC013',
    'Băng dán cá nhân A',
    'Vật tư',
    'Cái',
    '380',
    '10',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '',
    '0',
    '  -   ',
    '10',
    '3.800',
    '10',
    '2',
  ],
  [
    'DMC013',
    'Băng dán cá nhân B',
    'Vật tư',
    'Cái',
    '500',
    '20',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '',
    '1',
    '500',
    '19',
    '9.500',
    '20',
    '3',
  ],
  [
    'TỔNG CỘNG TOÀN VIỆN',
    '',
    '',
    '',
    '',
    '',
    '',
    '0',
    '0',
    '370',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '81',
    '0',
    '0',
    '452',
    '369.869',
    '',
    '462.931',
  ],
];

const SAMPLE_NHAP_SU_DUNG_GRID: string[][] = [
  [
    'STT',
    'Ngày tháng năm',
    'Số phiếu',
    'ID VT',
    'Tên vật tư/hóa chất',
    'Loại vật tư',
    'Khoa/Phòng sử dụng',
    'Số lượng xuất dùng',
    'Số lượng không hoàn',
    'Đơn giá',
    'Giá trị sử dụng',
    'Người nhập',
    'Ghi chú',
    'Mã DMC',
    'Tên danh mục dùng chung',
  ],
  [
    '1',
    '05/10/2025',
    'PX001',
    ' bom049 ',
    'Bơm tiêm MPV 5ml',
    'Vật tư',
    'Khoa Ngoại',
    '370',
    '370',
    '819',
    '303.030',
    'Nhân viên A',
    'DA LIỄU - tủ trực',
    'DMC01',
    'Bơm tiêm 5ml',
  ],
  [
    '2',
    '20/10/2025',
    'PX002',
    'BOM049',
    'Bơm tiêm MPV 5ml',
    'Vật tư',
    'Khoa Ngũ Quan',
    '81',
    '81',
    '819',
    '66.339',
    'Nhân viên B',
    'TMH + RHM',
    'DMC01',
    'Bơm tiêm 5ml',
  ],
];

const SAMPLE_TONG_HOP_GRID: string[][] = [
  ['BÁO CÁO KHO CHÍNH'],
  [],
  [
    'Mã VT',
    'Tên dùng chung',
    'Tên thương mại',
    'Quy cách',
    'ĐVT',
    'Tồn đầu',
    'Nhập',
    'Xuất',
    'Tồn cuối',
    'Giá trị tồn cuối',
    'Số hợp đồng',
  ],
  [
    '  BỘ 001 ',
    'Bộ dụng cụ mở khí quản',
    'Canuy mở khí quản số 7',
    'Hộp 1 bộ',
    'Bộ',
    '10',
    '5',
    '0',
    '15',
    '750.000,00',
    'HD26-01',
  ],
  [
    'URE019',
    'Dây dẫn niệu quản',
    'Dây JJ 6Fr',
    'Cái',
    'Cái',
    '20',
    '10',
    '25',
    '5',
    '1.250.000',
    'HD26-02',
  ],
  [
    'MAY001',
    'Giấy in nhiệt 5,5 cm',
    'Giấy in nhiệt',
    'Cuộn',
    'Cuộn',
    '30',
    '0',
    '5',
    '25',
    '250.000',
    'HD26-04',
  ],
];

const SAMPLE_NHAP_KHO_GRID: string[][] = [
  [
    'STT',
    'Ngày nhập',
    'Số hóa đơn',
    'Số chứng từ',
    'ID vật tư',
    'Tên vật tư / hóa chất',
    'Lô date',
    'Hạn sử dụng',
    ' Số lượng ',
    ' Đơn giá ',
    ' Thành tiền ',
    'Đơn vị tính',
  ],
  [
    '1',
    '01/09/2026',
    'INV-01',
    'PN-01',
    'bộ 001',
    'Bộ dụng cụ mở khí quản',
    'L01',
    '15/11/2026',
    '  5 ',
    ' 50.000 ',
    ' 250.000 ',
    'Bộ',
  ],
  [
    '2',
    '01/09/2026',
    'INV-02',
    'PN-02',
    'URE019',
    'Dây dẫn niệu quản',
    'L02',
    '31/12/2050',
    '5',
    '250.000',
    '1.250.000',
    'Cái',
  ],
  [
    '3',
    '15/09/2026',
    'INV-03',
    'PN-03',
    'URE019',
    'Dây dẫn niệu quản',
    'L03',
    '01/02/2028',
    '5',
    '250.000',
    '1.250.000',
    'Cái',
  ],
  [
    '4',
    '01/08/2026',
    'INV-06',
    'PN-06',
    'MAY001',
    'Giấy in nhiệt 5,5 cm',
    'L06',
    '31/12/2050',
    '30',
    '10.000',
    '300.000',
    'Cuộn',
  ],
  [' ', ' ', ' ', ' ', '  ', '  ', '  ', ' ', '  ', '  ', '  ', ' '],
];

const SAMPLE_XUAT_KHO_GRID: string[][] = [
  [
    'STT',
    'Ngày sử dụng',
    'Số phiếu',
    'ID VT',
    'Tên vật tư / hóa chất',
    'Loại vật tư',
    'Khoa phòng',
    'Đơn vị tính',
    'Số lượng sử dụng',
    'Đơn giá',
    'Giá trị sử dụng',
    'Ghi chú',
  ],
  [
    '1',
    '10/09/2026',
    'PX-01',
    'ure019',
    'Dây dẫn niệu quản',
    'Vật tư',
    'Khoa Ngoại',
    'Cái',
    '  10 ',
    ' 250.000 ',
    ' 2.500.000 ',
    'Xuất sử dụng',
  ],
  [
    '2',
    '25/09/2026',
    'PX-02',
    'URE019',
    'Dây dẫn niệu quản',
    'Vật tư',
    'Kho lẻ tây y',
    'Cái',
    '15',
    '250.000',
    '3.750.000',
    'Bổ sung kho lẻ',
  ],
];

const SAMPLE_DM_VAT_TU_GRID: string[][] = [
  ['DANH MỤC VẬT TƯ - KHO CHÍNH'],
  [],
  [
    'Mã VT',
    'Tên vật tư',
    'Tên thương mại',
    'Quy cách',
    'ĐVT',
    'Tồn đầu',
    'Nhập',
    'Xuất',
    'Tồn cuối',
    'Giá trị tồn cuối',
    'Loại vật tư',
  ],
  [
    '  BỘ 001 ',
    'Bộ dụng cụ mở khí quản',
    'Canuy mở khí quản số 7',
    'Hộp 1 bộ',
    'Bộ',
    '10',
    '5',
    '0',
    '15',
    '750.000,00',
    'Vật tư y dụng cụ khác',
  ],
  [
    'URE019',
    'Dây dẫn niệu quản',
    'Dây JJ 6Fr',
    'Cái',
    'Cái',
    '20',
    '10',
    '25',
    '5',
    '1.250.000',
    'Hóa chất',
  ],
];

describe('Application (e2e)', () => {
  let app: INestApplication<App>;
  let verifyCalls: string[];
  let checkAccessCalls: Array<{ token: string; spreadsheetId: string }>;
  let fetchRangesCalls: Array<{
    token: string;
    spreadsheetId: string;
    ranges: readonly string[];
  }>;

  const fakeUsers = new Map<string, VerifiedGoogleUser>([
    [
      'token-alice',
      { sub: 'sub-alice', email: 'alice@hospital.vn', name: 'Alice' },
    ],
    ['token-bob', { sub: 'sub-bob', email: 'bob@hospital.vn', name: 'Bob' }],
    [
      'token-charlie',
      { sub: 'sub-charlie', email: 'charlie@hospital.vn', name: 'Charlie' },
    ],
  ]);

  const fakeTokenVerifier: GoogleTokenVerifierPort = {
    verify: async (accessToken: string) => {
      verifyCalls.push(accessToken);
      return fakeUsers.get(accessToken) ?? null;
    },
  };

  const fakeSheetFeed: SheetFeedPort = {
    fetchSheetRanges: async (
      accessToken: string,
      spreadsheetId: string,
      ranges: readonly string[],
    ): Promise<SheetFetchResult> => {
      fetchRangesCalls.push({ token: accessToken, spreadsheetId, ranges });
      if (accessToken === 'token-bob' && spreadsheetId === 'tenders-sheet') {
        return {
          status: 'PERMISSION_DENIED',
          spreadsheetId,
          reason: 'FORBIDDEN',
        };
      }
      if (spreadsheetId === 'tenders-sheet') {
        return {
          status: 'OK',
          ranges: {
            'Thông tin gói thầu!A1:S': SAMPLE_CONTRACTS_GRID,
            'Ban nhap thong tin VTTH!A1:N': SAMPLE_ITEMS_GRID,
          },
        };
      }
      if (accessToken === 'token-bob' && spreadsheetId === 'retail-sheet') {
        return {
          status: 'OK',
          ranges: {
            'XNT_KHOLE!A1:Z': SAMPLE_XNT_KHOLE_GRID,
            'nhap_su_dung kho le!A1:O': SAMPLE_NHAP_SU_DUNG_GRID,
          },
        };
      }
      if (
        (accessToken === 'token-alice' || accessToken === 'token-charlie') &&
        spreadsheetId === 'main-sheet'
      ) {
        return {
          status: 'OK',
          ranges: {
            'TongHop!A1:K': SAMPLE_TONG_HOP_GRID,
            'NhapKho!A1:L': SAMPLE_NHAP_KHO_GRID,
            'XuatKho!A1:L': SAMPLE_XUAT_KHO_GRID,
            'DM_VatTu!A1:K': SAMPLE_DM_VAT_TU_GRID,
          },
        };
      }
      return {
        status: 'PERMISSION_DENIED',
        spreadsheetId,
        reason: 'FORBIDDEN',
      };
    },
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
    fetchRangesCalls = [];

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
    await request(app.getHttpServer()).get('/api/v1/tenders').expect(401);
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
            chemicalTenders: {
              status: 'denied',
              spreadsheetId: '',
              reason: 'NOT_CONFIGURED',
            },
            retailWarehouse: {
              status: 'denied',
              spreadsheetId: 'retail-sheet',
              reason: 'FORBIDDEN',
            },
            mainWarehouse: { status: 'granted', spreadsheetId: 'main-sheet' },
          },
          tenderSources: [],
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
      chemicalTenders: {
        status: 'denied',
        spreadsheetId: '',
        reason: 'NOT_CONFIGURED',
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

  it('GET /api/v1/tenders normalizes contracts & items, caches per user, and supports ?refresh=true', async () => {
    const first = await request(app.getHttpServer())
      .get('/api/v1/tenders')
      .set('Authorization', 'Bearer token-alice')
      .expect(200);

    expect(first.body).toMatchObject({
      status: 'OK',
      kpis: {
        totalPackages: 2,
        totalContractValueVnd: 536334114,
        totalItems: 2,
        parts: ['BG26', 'NS26'],
        suppliers: [
          'CÔNG TY TNHH LÊ LỢI',
          'CÔNG TY TNHH THIẾT BỊ Y TẾ VIỆT ĐÔNG',
        ],
      },
    });

    expect(first.body.contracts).toEqual([
      {
        stt: 1,
        tenderName: 'Mua sắm vật tư tiêu hao 2026',
        partTitle: 'Vật tư sử dụng nội soi can thiệp',
        partCode: 'NS26',
        planDecision: '324/QĐ-BV',
        plannedValueVnd: 57460000,
        awardDecision: '368/QĐ-BV ngày 19/05/2026',
        hospitalAwardDecision: '368/QĐ-BV ngày 19/05/2026',
        negotiationRef: '15/05/2026',
        supplier: 'CÔNG TY TNHH THIẾT BỊ Y TẾ VIỆT ĐÔNG',
        taxId: '0106215710',
        contractNumber: 'HD2600117324_2605221637',
        signedDate: '2026-05-22',
        liquidatedDate: null,
        contractValueVnd: 60000000,
        acceptedValueVnd: 10000000,
        liquidatedValueVnd: null,
        remainingValueVnd: 47460000,
        valueInWords: 'Năm mươi bảy triệu',
      },
      {
        stt: 2,
        tenderName: 'Mua sắm vật tư tiêu hao 2026',
        partTitle: 'Bông thấm, Băng, gạc',
        partCode: 'BG26',
        planDecision: '324/QĐ-BV',
        plannedValueVnd: 476334114,
        awardDecision: '368/QĐ-BV',
        hospitalAwardDecision: '368/QĐ-BV',
        negotiationRef: '15/05/2026',
        supplier: 'CÔNG TY TNHH LÊ LỢI',
        taxId: '0500391288',
        contractNumber: 'HD2600117265_2605221619',
        signedDate: '2026-05-22',
        liquidatedDate: null,
        contractValueVnd: 476334114,
        acceptedValueVnd: null,
        liquidatedValueVnd: null,
        remainingValueVnd: 476334114,
        valueInWords: 'Bốn trăm bảy mươi sáu triệu',
      },
    ]);

    expect(first.body.items).toEqual([
      {
        supplier: 'CÔNG TY TNHH THIẾT BỊ Y TẾ VIỆT ĐÔNG',
        partCode: 'NS26',
        code: 'NS26-1',
        contractNumber: 'HD2600117324_2605221637',
        unit: 'Cái',
        requestingDepartments: 'Nội soi',
        description: 'Thòng lọng cắt nóng độ mở 25mm',
        unitPriceVnd: 500000,
        awardedQty: 5,
        extraOptionQty: null,
        calledQty: null,
        executedQty: 0,
        remainingQty: 5,
        executedPercent: 0,
        exhaustionAlertQty: null,
        exhaustionAlertStatus: 'UNLINKED',
      },
      {
        supplier: 'CÔNG TY TNHH LÊ LỢI',
        partCode: 'BG26',
        code: 'BG26-1',
        contractNumber: 'HD2600117265_2605221619',
        unit: 'Cái',
        requestingDepartments: 'Ngoại',
        description: 'Băng gạc vô khuẩn',
        unitPriceVnd: 400000,
        awardedQty: 15,
        extraOptionQty: 2,
        calledQty: 15,
        executedQty: 15,
        remainingQty: 0,
        executedPercent: 100,
        exhaustionAlertQty: null,
        exhaustionAlertStatus: 'UNLINKED',
      },
    ]);

    await request(app.getHttpServer())
      .get('/api/v1/tenders')
      .set('Authorization', 'Bearer token-alice')
      .expect(200);
    expect(fetchRangesCalls).toHaveLength(1);

    await request(app.getHttpServer())
      .get('/api/v1/tenders?refresh=true')
      .set('Authorization', 'Bearer token-alice')
      .expect(200);
    expect(fetchRangesCalls).toHaveLength(2);
  });

  it('GET /api/v1/tenders returns PERMISSION_DENIED when user lacks sheet access and does not leak cache', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/tenders')
      .set('Authorization', 'Bearer token-alice')
      .expect(200);

    const bobRes = await request(app.getHttpServer())
      .get('/api/v1/tenders')
      .set('Authorization', 'Bearer token-bob')
      .expect(200);

    expect(bobRes.body).toEqual({
      status: 'PERMISSION_DENIED',
      spreadsheetId: 'tenders-sheet',
      screen: 'tenders',
      message: 'Bạn chưa được cấp quyền xem Google Sheet Thầu & Tiếp Liệu.',
    });
  });

  it('GET /api/v1/tenders rejects invalid or unknown query params via zod StandardSchemaValidationPipe', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/tenders?unknownParam=bad')
      .set('Authorization', 'Bearer token-alice')
      .expect(400);

    await request(app.getHttpServer())
      .get('/api/v1/tenders?refresh=maybe')
      .set('Authorization', 'Bearer token-alice')
      .expect(400);
  });

  it('GET /api/v1/retail-warehouse requires bearer auth (401 without token)', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/retail-warehouse')
      .expect(401);
  });

  it('GET /api/v1/retail-warehouse returns stock items, KPIs, and summaryRow for authorized user, filters in memory, and refreshes on request', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/retail-warehouse')
      .set('Authorization', 'Bearer token-bob')
      .expect(200);

    expect(res.body).toMatchObject({
      status: 'OK',
      meta: { spreadsheetId: 'retail-sheet' },
    });
    expect(res.body.items).toHaveLength(3);
    expect(res.body.items[0]).toMatchObject({
      idVt: 'BOM049',
      category: 'Chưa phân loại',
      totalAmountVnd: 369369,
      sheetUsageValueVnd: 369369,
    });
    expect(res.body.items[1].rowKey).not.toBe(res.body.items[2].rowKey);
    expect(res.body.items[1].sheetUsageValueVnd).toBeNull();
    expect(res.body.kpis.summaryRow).toEqual({
      totalUsageQty: 452,
      totalUsageValueVnd: 369869,
      totalClosingValueVnd: 462931,
    });
    expect(res.body.kpis.departments).toHaveLength(12);
    expect(fetchRangesCalls).toHaveLength(1);

    const filteredRes = await request(app.getHttpServer())
      .get('/api/v1/retail-warehouse?from=01/10/2025&to=10/10/2025')
      .set('Authorization', 'Bearer token-bob')
      .expect(200);

    expect(filteredRes.body.items[0].totalAmountVnd).toBe(303030);
    expect(filteredRes.body.meta).toMatchObject({
      from: '2025-10-01',
      to: '2025-10-10',
    });
    expect(fetchRangesCalls).toHaveLength(1);

    await request(app.getHttpServer())
      .get('/api/v1/retail-warehouse?refresh=true')
      .set('Authorization', 'Bearer token-bob')
      .expect(200);

    expect(fetchRangesCalls).toHaveLength(2);
  });

  it('GET /api/v1/retail-warehouse returns PERMISSION_DENIED for token-alice', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/retail-warehouse')
      .set('Authorization', 'Bearer token-alice')
      .expect(200);

    expect(res.body).toMatchObject({
      status: 'PERMISSION_DENIED',
      spreadsheetId: 'retail-sheet',
      screen: 'retail-warehouse',
    });
  });

  it('GET /api/v1/retail-warehouse/:idVt/history returns column M badges and department breakdown for authorized user, and PERMISSION_DENIED for token-alice', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/retail-warehouse/BOM049/history')
      .set('Authorization', 'Bearer token-bob')
      .expect(200);

    expect(res.body).toMatchObject({
      status: 'OK',
      idVt: 'BOM049',
      totals: {
        transactionCount: 2,
        totalIssuedQty: 451,
        totalUnreturnedQty: 451,
        totalUsageValueVnd: 369369,
      },
    });
    expect(res.body.transactions[0].noteBadges).toEqual(['Da liễu', 'Tủ trực']);
    expect(res.body.transactions[1].noteBadges).toEqual(['RHM', 'TMH']);
    expect(res.body.departmentBreakdown).toHaveLength(12);
    expect(res.body.departmentBreakdown).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          department: 'Khoa Ngoại',
          quantity: 370,
        }),
      ]),
    );

    const deptRes = await request(app.getHttpServer())
      .get('/api/v1/retail-warehouse/BOM049/history?department=Khoa%20Ngo%E1%BA%A1i')
      .set('Authorization', 'Bearer token-bob')
      .expect(200);

    expect(deptRes.body).toMatchObject({
      status: 'OK',
      meta: { department: 'Khoa Ngoại' },
      totals: {
        transactionCount: 1,
        totalUsageValueVnd: 303030,
      },
    });

    const denied = await request(app.getHttpServer())
      .get('/api/v1/retail-warehouse/BOM049/history')
      .set('Authorization', 'Bearer token-alice')
      .expect(200);

    expect(denied.body).toMatchObject({
      status: 'PERMISSION_DENIED',
      spreadsheetId: 'retail-sheet',
      screen: 'retail-warehouse',
    });
  });

  it('GET /api/v1/retail-warehouse rejects invalid query params, invalid date ranges, or unknown query keys (400)', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/retail-warehouse?unknownParam=bad')
      .set('Authorization', 'Bearer token-bob')
      .expect(400);

    await request(app.getHttpServer())
      .get('/api/v1/retail-warehouse?from=2025-10-20&to=2025-10-10')
      .set('Authorization', 'Bearer token-bob')
      .expect(400);

    await request(app.getHttpServer())
      .get('/api/v1/retail-warehouse?from=not-a-date')
      .set('Authorization', 'Bearer token-bob')
      .expect(400);
  });

  it('GET /api/v1/main-warehouse requires bearer auth (401 without token)', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/main-warehouse')
      .expect(401);
  });

  it('GET /api/v1/main-warehouse returns TongHop items with expiry/stock alerts, caches per user, supports ?refresh=true, and returns PERMISSION_DENIED for unauthorized users', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/main-warehouse')
      .set('Authorization', 'Bearer token-alice')
      .expect(200);

    expect(res.body).toMatchObject({
      status: 'OK',
      meta: { spreadsheetId: 'main-sheet' },
      kpis: {
        totalItems: 3,
        totalClosingValueVnd: 2250000,
        expiredCount: 1,
        lowStockCount: 1,
      },
    });
    expect(res.body.items[0]).toMatchObject({
      maVt: 'BỘ 001',
      category: 'Vật tư y dụng cụ khác',
      closingValueVnd: 750000,
      nearestInboundExpiry: '2026-11-15',
      expiryAlertStatus: 'EXPIRED',
      stockStatus: 'OK',
    });
    expect(res.body.items[1]).toMatchObject({
      maVt: 'URE019',
      category: 'Hóa chất',
      nearestInboundExpiry: '2028-02-01',
      expiryAlertStatus: 'OK',
      stockStatus: 'LOW_STOCK',
    });
    expect(res.body.items[2]).toMatchObject({
      maVt: 'MAY001',
      category: '',
      nearestInboundExpiry: null,
      expiryAlertStatus: 'NONE_LONG_TERM',
    });
    expect(fetchRangesCalls).toHaveLength(1);
    expect(fetchRangesCalls[0].ranges).toEqual([
      'TongHop!A1:K',
      'NhapKho!A1:L',
      'XuatKho!A1:L',
      'DM_VatTu!A1:K',
    ]);

    await request(app.getHttpServer())
      .get('/api/v1/main-warehouse')
      .set('Authorization', 'Bearer token-alice')
      .expect(200);
    expect(fetchRangesCalls).toHaveLength(1);

    await request(app.getHttpServer())
      .get('/api/v1/main-warehouse')
      .set('Authorization', 'Bearer token-charlie')
      .expect(200);
    expect(fetchRangesCalls).toHaveLength(2);
    expect(fetchRangesCalls[1].token).toBe('token-charlie');

    await request(app.getHttpServer())
      .get('/api/v1/main-warehouse?refresh=true')
      .set('Authorization', 'Bearer token-alice')
      .expect(200);
    expect(fetchRangesCalls).toHaveLength(3);

    const denied = await request(app.getHttpServer())
      .get('/api/v1/main-warehouse')
      .set('Authorization', 'Bearer token-bob')
      .expect(200);

    expect(denied.body).toMatchObject({
      status: 'PERMISSION_DENIED',
      spreadsheetId: 'main-sheet',
      screen: 'main-warehouse',
    });
  });

  it('GET /api/v1/main-warehouse/:maVt/history returns dual-tab NhapKho & XuatKho history with case-insensitive join and filters', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/main-warehouse/ure019/history')
      .set('Authorization', 'Bearer token-alice')
      .expect(200);

    expect(res.body).toMatchObject({
      status: 'OK',
      maVt: 'ure019',
      totals: {
        inboundCount: 2,
        totalInboundQty: 10,
        totalInboundValueVnd: 2500000,
        outboundCount: 2,
        totalOutboundQty: 25,
        totalOutboundValueVnd: 6250000,
      },
    });
    expect(res.body.item).toMatchObject({
      maVt: 'URE019',
      category: 'Hóa chất',
    });
    expect(res.body.inboundReceipts.map((r: { lotNumber: string }) => r.lotNumber)).toEqual(['L03', 'L02']);
    expect(res.body.outboundDispatches.map((d: { voucherNo: string }) => d.voucherNo)).toEqual(['PX-02', 'PX-01']);

    const filteredRes = await request(app.getHttpServer())
      .get(
        '/api/v1/main-warehouse/URE019/history?from=2026-09-15&to=2026-09-30&department=Kho%20l%E1%BA%BB%20t%C3%A2y%20y',
      )
      .set('Authorization', 'Bearer token-alice')
      .expect(200);

    expect(filteredRes.body.inboundReceipts).toHaveLength(1);
    expect(filteredRes.body.outboundDispatches).toHaveLength(1);
    expect(filteredRes.body.meta).toMatchObject({
      from: '2026-09-15',
      to: '2026-09-30',
      department: 'Kho lẻ tây y',
    });

    const denied = await request(app.getHttpServer())
      .get('/api/v1/main-warehouse/URE019/history')
      .set('Authorization', 'Bearer token-bob')
      .expect(200);
    expect(denied.body).toMatchObject({
      status: 'PERMISSION_DENIED',
      spreadsheetId: 'main-sheet',
      screen: 'main-warehouse',
    });
  });

  it('GET /api/v1/main-warehouse rejects invalid query params via zod (400)', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/main-warehouse?unknownParam=bad')
      .set('Authorization', 'Bearer token-alice')
      .expect(400);

    await request(app.getHttpServer())
      .get('/api/v1/main-warehouse/URE019/history?from=2026-09-30&to=2026-09-01')
      .set('Authorization', 'Bearer token-alice')
      .expect(400);
  });

  it('OPTIONS preflight allows concurrent local origin and Bearer Authorization header', async () => {
    const allowed = await request(app.getHttpServer())
      .options('/api/v1/auth/me')
      .set('Origin', 'http://localhost:3000')
      .set('Access-Control-Request-Method', 'GET')
      .set('Access-Control-Request-Headers', 'authorization')
      .expect(204);

    expect(allowed.headers['access-control-allow-origin']).toBe(
      'http://localhost:3000',
    );
    expect(allowed.headers['access-control-allow-credentials']).toBe('true');
    expect(
      String(allowed.headers['access-control-allow-headers']).toLowerCase(),
    ).toContain('authorization');

    const blocked = await request(app.getHttpServer())
      .options('/api/v1/auth/me')
      .set('Origin', 'https://untrusted.example.com')
      .set('Access-Control-Request-Method', 'GET')
      .expect(204);

    expect(blocked.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('GET/PUT/DELETE /api/v1/settings/sheets updates KV spreadsheet IDs, ranges, and MainWarehouse evaluationDate', async () => {
    const kvStore = new Map<string, string>();
    const mockKv = {
      get: async (key: string) => kvStore.get(key) ?? null,
      put: async (key: string, value: string) => {
        kvStore.set(key, value);
      },
      delete: async (key: string) => {
        kvStore.delete(key);
      },
    };

    await workerEnvStorage.run({ env: { MED_CONFIG_KV: mockKv } }, async () => {
      await request(app.getHttpServer())
        .get('/api/v1/settings/sheets')
        .expect(401);

      const initialRes = await request(app.getHttpServer())
        .get('/api/v1/settings/sheets')
        .set('Authorization', 'Bearer token-bob')
        .expect(200);

      expect(initialRes.body).toMatchObject({
        source: 'env-default',
        sheets: {
          mainWarehouse: {
            spreadsheetId: 'main-sheet',
            url: 'https://docs.google.com/spreadsheets/d/main-sheet/edit',
            summaryRange: 'TongHop!A1:K',
            catalogRange: 'DM_VatTu!A1:K',
          },
        },
        constants: {
          lowStockThreshold: 10,
          criticalExpiryDays: 90,
          warningExpiryDays: 180,
        },
      });

      // Invalid URL and non-A start column are rejected with 400
      await request(app.getHttpServer())
        .put('/api/v1/settings/sheets')
        .set('Authorization', 'Bearer token-bob')
        .send({
          summaryDate: '2026-10-01',
          sheets: {
            retailWarehouse: {
              spreadsheetLinkOrId: 'https://example.com/bad',
              summaryRange: 'XNT_KHOLE!B1:Z',
              historyRange: 'nhap_su_dung kho le!A1:O',
            },
            mainWarehouse: {
              spreadsheetLinkOrId: 'main-sheet',
              summaryRange: 'TongHop!A1:K',
              inboundRange: 'NhapKho!A1:L',
              outboundRange: 'XuatKho!A1:L',
              catalogRange: 'DM_VatTu!A1:K',
            },
            tenders: {
              spreadsheetLinkOrId: 'tenders-sheet',
              contractsRange: 'Thông tin gói thầu!A1:S',
              itemsRange: 'Ban nhap thong tin VTTH!A1:N',
            },
          },
        })
        .expect(400);

      // A payload missing the DM_VatTu catalog range is rejected with 400
      await request(app.getHttpServer())
        .put('/api/v1/settings/sheets')
        .set('Authorization', 'Bearer token-bob')
        .send({
          summaryDate: '2026-10-01',
          sheets: {
            retailWarehouse: {
              spreadsheetLinkOrId: 'retail-sheet',
              summaryRange: 'XNT_KHOLE!A1:Z',
              historyRange: 'nhap_su_dung kho le!A1:O',
            },
            mainWarehouse: {
              spreadsheetLinkOrId: 'main-sheet',
              summaryRange: 'TongHop!A1:K',
              inboundRange: 'NhapKho!A1:L',
              outboundRange: 'XuatKho!A1:L',
            },
            tenders: {
              spreadsheetLinkOrId: 'tenders-sheet',
              contractsRange: 'Thông tin gói thầu!A1:S',
              itemsRange: 'Ban nhap thong tin VTTH!A1:N',
            },
          },
        })
        .expect(400);

      // Any authenticated user can PUT summaryDate and evaluate expiry against it
      const datedRes = await request(app.getHttpServer())
        .put('/api/v1/settings/sheets')
        .set('Authorization', 'Bearer token-bob')
        .send({
          summaryDate: '2026-10-01',
          sheets: {
            retailWarehouse: {
              spreadsheetLinkOrId: 'retail-sheet',
              summaryRange: 'XNT_KHOLE!A1:Z',
              historyRange: 'nhap_su_dung kho le!A1:O',
            },
            mainWarehouse: {
              spreadsheetLinkOrId:
                'https://docs.google.com/spreadsheets/d/main-sheet/edit#gid=0',
              summaryRange: 'TongHop!A1:K',
              inboundRange: 'NhapKho!A1:L',
              outboundRange: 'XuatKho!A1:L',
              catalogRange: 'DM_VatTu!A1:K',
            },
            tenders: {
              spreadsheetLinkOrId: 'tenders-sheet',
              contractsRange: 'Thông tin gói thầu!A1:S',
              itemsRange: 'Ban nhap thong tin VTTH!A1:N',
            },
          },
        })
        .expect(200);

      expect(datedRes.body.source).toBe('kv');
      expect(datedRes.body.summaryDate).toBe('2026-10-01');
      expect(datedRes.body.sheets.mainWarehouse.catalogRange).toBe(
        'DM_VatTu!A1:K',
      );
      expect(kvStore.has('settings:sheets:v1')).toBe(true);

      const mainAfterDate = await request(app.getHttpServer())
        .get('/api/v1/main-warehouse')
        .set('Authorization', 'Bearer token-alice')
        .expect(200);
      expect(mainAfterDate.body.status).toBe('OK');
      const bo001 = mainAfterDate.body.items.find(
        (item: { maVt: string }) => item.maVt === 'BỘ 001',
      );
      expect(bo001).toMatchObject({
        daysUntilExpiry: 45,
        expiryAlertStatus: 'CRITICAL_3M',
      });

      // Updating spreadsheetLinkOrId & summaryRange immediately routes fetches & /auth/me without stale cache
      const customRangesRes = await request(app.getHttpServer())
        .put('/api/v1/settings/sheets')
        .set('Authorization', 'Bearer token-alice')
        .send({
          summaryDate: '2026-10-01',
          sheets: {
            retailWarehouse: {
              spreadsheetLinkOrId: 'retail-sheet',
              summaryRange: 'XNT_KHOLE!A1:Z',
              historyRange: 'nhap_su_dung kho le!A1:O',
            },
            mainWarehouse: {
              spreadsheetLinkOrId:
                'https://docs.google.com/spreadsheets/d/main-sheet-custom/edit',
              summaryRange: 'TongHop!A5:K200',
              inboundRange: 'NhapKho!A1:L',
              outboundRange: 'XuatKho!A1:L',
              catalogRange: 'DM_VatTu!A3:K400',
            },
            tenders: {
              spreadsheetLinkOrId: 'tenders-sheet',
              contractsRange: 'Thông tin gói thầu!A1:S',
              itemsRange: 'Ban nhap thong tin VTTH!A1:N',
            },
          },
        })
        .expect(200);

      expect(customRangesRes.body.sheets.mainWarehouse.catalogRange).toBe(
        'DM_VatTu!A3:K400',
      );

      const customMainRes = await request(app.getHttpServer())
        .get('/api/v1/main-warehouse')
        .set('Authorization', 'Bearer token-alice')
        .expect(200);
      expect(customMainRes.body).toMatchObject({
        status: 'PERMISSION_DENIED',
        spreadsheetId: 'main-sheet-custom',
      });

      expect(
        fetchRangesCalls.some(
          (call) =>
            call.spreadsheetId === 'main-sheet-custom' &&
            call.ranges.includes('TongHop!A5:K200'),
        ),
      ).toBe(true);

      const authMeRes = await request(app.getHttpServer())
        .get('/api/v1/auth/me')
        .set('Authorization', 'Bearer token-alice')
        .expect(200);
      expect(authMeRes.body.permissions.mainWarehouse.spreadsheetId).toBe(
        'main-sheet-custom',
      );

      const resetRes = await request(app.getHttpServer())
        .delete('/api/v1/settings/sheets')
        .set('Authorization', 'Bearer token-alice')
        .expect(200);
      expect(resetRes.body.source).toBe('env-default');
      expect(resetRes.body.sheets.mainWarehouse.spreadsheetId).toBe(
        'main-sheet',
      );
      expect(kvStore.has('settings:sheets:v1')).toBe(false);
    });
  });
});
