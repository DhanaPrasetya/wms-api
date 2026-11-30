import { ValidationPipe } from '@nestjs/common';
import type { ExecutionContext, INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { jest } from '@jest/globals';
import type { AuthenticatedUser } from '../src/common/decorators/auth.decorators';
import { AuthService } from '../src/modules/auth/application/auth.service';
import { AuthController } from '../src/modules/auth/infrastructure/http/auth.controller';
import { UserService } from '../src/modules/users/application/user.service';
import { UserController } from '../src/modules/users/infrastructure/http/user.controller';
import ProductService from '../src/modules/products/application/product.service';
import ProductController from '../src/modules/products/infrastructure/http/product.controller';
import { SettingService } from '../src/modules/settings/application/setting.service';
import { SettingsController } from '../src/modules/settings/settings.controller';
import ApprovalService from '../src/modules/approvals/application/approval.service';
import ApprovalsController from '../src/modules/approvals/infrastructure/http/approval.controller';
import ProcessingApprovalService from '../src/modules/approvals/application/processing.approval.service';
import ProcessingApprovalsController from '../src/modules/approvals/infrastructure/http/processing.approval.controller';
import PurchaseOrderService from '../src/modules/purchase_orders/application/purchase-order.service';
import { PurchaseOrderController } from '../src/modules/purchase_orders/infrastructure/http/purchase-order.controller';
import { JwtAuthGuard } from '../src/modules/auth/infrastructure/passport/jwt-auth.guard';
import { RolesGuard } from '../src/common/guards/roles.guard';
import { UserThrottlerGuard } from '../src/common/guards/user-throttler.guard';
import { ThrottlerGuard } from '@nestjs/throttler';
import { UserRolesEnum } from '../src/enums/userRoles';
import { SettingsEnum } from '../src/enums/settings';
import { ApprovalStatusEnum } from '../src/enums/approvals';
import { createMock, type TestMock } from './helpers/jest-mock';
import type { Response as SupertestResponse } from 'supertest';

describe('HTTP controller integration', () => {
  let app: INestApplication;
  const currentUser: AuthenticatedUser = {
    id: '00000000-0000-4000-8000-000000000001',
    name: 'Integration User',
    role: UserRolesEnum.ROOT_ADMIN,
    jti: 'integration-token-id',
    exp: Math.floor(Date.now() / 1000) + 3600,
  };

  const authService: Record<string, TestMock> = {
    conventionalLogin: createMock(),
    getJwks: createMock(),
    logout: createMock(),
    refreshingToken: createMock(),
    changePassword: createMock(),
  };
  const userService: Record<string, TestMock> = {
    registeringUser: createMock(),
  };
  const productService: Record<string, TestMock> = {
    index: createMock(),
    requestProductAddition: createMock(),
  };
  const settingService: Record<string, TestMock> = {
    index: createMock(),
    updateSetting: createMock(),
    getContext: createMock(),
  };
  const approvalService: Record<string, TestMock> = { index: createMock() };
  const processingApprovalService: Record<string, TestMock> = {
    changeApprovalStatus: createMock(),
  };
  const purchaseOrderService: Record<string, TestMock> = {
    createPurchaseOrder: createMock(),
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [
        AuthController,
        UserController,
        ProductController,
        SettingsController,
        ApprovalsController,
        ProcessingApprovalsController,
        PurchaseOrderController,
      ],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: UserService, useValue: userService },
        { provide: ProductService, useValue: productService },
        { provide: SettingService, useValue: settingService },
        { provide: ApprovalService, useValue: approvalService },
        {
          provide: ProcessingApprovalService,
          useValue: processingApprovalService,
        },
        { provide: PurchaseOrderService, useValue: purchaseOrderService },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate: (context: ExecutionContext) => {
          context.switchToHttp().getRequest().user = currentUser;
          return true;
        },
      })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(UserThrottlerGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(ThrottlerGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = moduleFixture.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
      }),
    );
    await app.init();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    authService.conventionalLogin.mockResolvedValue({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    });
    authService.getJwks.mockResolvedValue({ keys: [{ kid: 'test-key' }] });
    authService.logout.mockResolvedValue(undefined);
    authService.refreshingToken.mockResolvedValue({
      accessToken: 'new-access-token',
      refreshToken: 'new-refresh-token',
    });
    authService.changePassword.mockResolvedValue(undefined);
    userService.registeringUser.mockResolvedValue(undefined);
    productService.index.mockResolvedValue([{ id: 'product-1' }]);
    productService.requestProductAddition.mockResolvedValue(undefined);
    settingService.index.mockResolvedValue([
      { name: 'setting-1', value: ['x'] },
    ]);
    settingService.updateSetting.mockResolvedValue(undefined);
    settingService.getContext.mockResolvedValue({
      whitelist_ips: ['127.0.0.1'],
      start_time: '09:00',
      end_time: '17:00',
    });
    approvalService.index.mockResolvedValue([{ id: 'approval-1' }]);
    processingApprovalService.changeApprovalStatus.mockResolvedValue(undefined);
    purchaseOrderService.createPurchaseOrder.mockResolvedValue(undefined);
  });

  afterAll(async () => {
    await app.close();
  });

  it('POST /auth/login extracts Basic credentials and sets auth cookies', async () => {
    const authorization: string = Buffer.from(
      'admin@example.com:secret',
    ).toString('base64');

    const response: SupertestResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .set('Authorization', `Basic ${authorization}`)
      .expect(200);

    expect(response.body).toEqual({ message: 'Logged in successfully !' });
    expect(response.headers['set-cookie']).toHaveLength(2);
    expect(authService.conventionalLogin).toHaveBeenCalledWith(
      'admin@example.com',
      'secret',
    );
  });

  it('GET /auth/.well-known/jwks.json returns signing keys', async () => {
    const response: SupertestResponse = await request(app.getHttpServer())
      .get('/auth/.well-known/jwks.json')
      .expect(200);

    expect(response.body).toEqual({ keys: [{ kid: 'test-key' }] });
    expect(authService.getJwks).toHaveBeenCalledTimes(1);
  });

  it('POST /auth/logout revokes the user session and clears cookies', async () => {
    const response: SupertestResponse = await request(app.getHttpServer())
      .post('/auth/logout')
      .set('Cookie', 'refresh_token=old-refresh-token')
      .expect(200);

    expect(response.body).toEqual({ message: 'Logged out successfully !' });
    expect(authService.logout).toHaveBeenCalledWith(
      currentUser,
      'old-refresh-token',
    );
    expect(response.headers['set-cookie']).toHaveLength(2);
  });

  it('GET /auth/refresh rotates cookies from the refresh token', async () => {
    const response: SupertestResponse = await request(app.getHttpServer())
      .get('/auth/refresh')
      .set('Cookie', 'refreshToken=old-refresh-token')
      .expect(200);

    expect(response.body).toEqual({
      message: 'Token refreshed successfully !',
    });
    expect(authService.refreshingToken).toHaveBeenCalledWith(
      'old-refresh-token',
    );
    expect(response.headers['set-cookie']).toHaveLength(2);
  });

  it('POST /auth/change-password passes the authenticated user and DTO', async () => {
    const body: { old_password: string; new_password: string } = {
      old_password: 'old-password',
      new_password: 'new-password',
    };

    const response: SupertestResponse = await request(app.getHttpServer())
      .post('/auth/change-password')
      .send(body)
      .expect(200);

    expect(response.body).toEqual({
      message: 'Password changed successfully!',
    });
    expect(authService.changePassword).toHaveBeenCalledWith(
      body,
      currentUser.id,
    );
  });

  it('POST /users validates and forwards a registration request', async () => {
    const body: {
      email: string;
      name: string;
      role: UserRolesEnum;
      password: string;
      is_active: boolean;
    } = {
      email: 'new-user@example.com',
      name: 'New User',
      role: UserRolesEnum.MANAGER,
      password: 'long-enough-password',
      is_active: true,
    };

    const response: SupertestResponse = await request(app.getHttpServer())
      .post('/users')
      .send(body)
      .expect(201);

    expect(response.body).toEqual({
      message: 'User registered successfully!',
    });
    expect(userService.registeringUser).toHaveBeenCalledWith(body);
  });

  it('GET /products forwards pagination and search filters', async () => {
    const response: SupertestResponse = await request(app.getHttpServer())
      .get('/products?page=2&limit=5&order_by=desc&name=rice')
      .expect(200);

    expect(response.body).toEqual(
      expect.objectContaining({ success: true, data: [{ id: 'product-1' }] }),
    );
    expect(productService.index).toHaveBeenCalledWith(2, 5, 'desc', 'rice');
  });

  it('POST /products validates and submits a product addition request', async () => {
    const body: {
      title: string;
      name: string;
      ean_code: string;
      uom_metrics: {
        barcode: string;
        barcode_type: string;
        uom_name: string;
        multiplier: number;
        metric_name: string;
        is_base_uom: boolean;
      }[];
    } = {
      title: 'Add rice',
      name: 'Rice',
      ean_code: '12345678',
      uom_metrics: [
        {
          barcode: '12345678',
          barcode_type: 'EAN-13',
          uom_name: 'bag',
          multiplier: 1,
          metric_name: 'unit',
          is_base_uom: true,
        },
      ],
    };

    const response: SupertestResponse = await request(app.getHttpServer())
      .post('/products')
      .send(body)
      .expect(201);

    expect(response.body).toEqual(
      expect.objectContaining({ success: true, data: null }),
    );
    expect(productService.requestProductAddition).toHaveBeenCalledWith(
      currentUser.id,
      body,
    );
  });

  it('GET /settings forwards query filters and returns settings', async () => {
    const response: SupertestResponse = await request(app.getHttpServer())
      .get('/settings?page=3&limit=8&name=WHITELIST_IPS')
      .expect(200);

    expect(response.body).toEqual(
      expect.objectContaining({
        success: true,
        data: [{ name: 'setting-1', value: ['x'] }],
      }),
    );
    expect(settingService.index).toHaveBeenCalledWith(
      3,
      8,
      SettingsEnum.WHITELIST_IPS,
    );
  });

  it('PATCH /settings validates and updates a setting', async () => {
    const body: { name: SettingsEnum; value: string[] } = {
      name: SettingsEnum.WHITELIST_IPS,
      value: ['127.0.0.1'],
    };

    const response: SupertestResponse = await request(app.getHttpServer())
      .patch('/settings')
      .send(body)
      .expect(200);

    expect(response.body).toEqual(
      expect.objectContaining({
        success: true,
        data: { message: 'Setting updated successfully' },
      }),
    );
    expect(settingService.updateSetting).toHaveBeenCalledWith(
      body.name,
      body.value,
    );
  });

  it('GET /settings/.well-known/context.json returns public context settings', async () => {
    const response: SupertestResponse = await request(app.getHttpServer())
      .get('/settings/.well-known/context.json')
      .expect(200);

    expect(response.body).toEqual({
      whitelist_ips: ['127.0.0.1'],
      start_time: '09:00',
      end_time: '17:00',
    });
    expect(settingService.getContext).toHaveBeenCalledTimes(1);
  });

  it('GET /approvals forwards reviewer role and query filters', async () => {
    const response: SupertestResponse = await request(app.getHttpServer())
      .get('/approvals?page=2&limit=10&status=PENDING')
      .expect(200);

    expect(response.body).toEqual(
      expect.objectContaining({ success: true, data: [{ id: 'approval-1' }] }),
    );
    expect(approvalService.index).toHaveBeenCalledWith(
      expect.objectContaining({
        reviewerRole: currentUser.role,
        page: 2,
        limit: 10,
        status: ApprovalStatusEnum.PENDING,
      }),
    );
  });

  it('PATCH /approvals/:id processes a valid approval decision', async () => {
    const approvalId: string = '00000000-0000-4000-8000-000000000002';

    const response: SupertestResponse = await request(app.getHttpServer())
      .patch(`/approvals/${approvalId}`)
      .send({ status: ApprovalStatusEnum.APPROVED })
      .expect(200);

    expect(response.body).toEqual(
      expect.objectContaining({
        success: true,
        data: { message: 'Approval status changed successfully' },
      }),
    );
    expect(processingApprovalService.changeApprovalStatus).toHaveBeenCalledWith(
      {
        id: approvalId,
        status: ApprovalStatusEnum.APPROVED,
        reviewedById: currentUser.id,
        reviewerRole: currentUser.role,
      },
    );
  });

  it('POST /purchase-orders validates and submits a purchase-order request', async () => {
    const body: {
      title: string;
      supplier_name: string;
      items: {
        product_id: string;
        uom_id: string;
        expected_quantity: string;
      }[];
    } = {
      title: 'Restock rice',
      supplier_name: 'Supplier One',
      items: [
        {
          product_id: '00000000-0000-4000-8000-000000000003',
          uom_id: '00000000-0000-4000-8000-000000000004',
          expected_quantity: '4',
        },
      ],
    };

    const response: SupertestResponse = await request(app.getHttpServer())
      .post('/purchase-orders')
      .send(body)
      .expect(201);

    expect(response.body).toEqual(
      expect.objectContaining({ success: true, data: null }),
    );
    expect(purchaseOrderService.createPurchaseOrder).toHaveBeenCalledWith(
      currentUser.id,
      body,
    );
  });
});
