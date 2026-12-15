import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { DatabaseModule } from './database/database.module'; //  global module
import { AuthModule } from './modules/auth/infrastructure/auth.module';
import { LoggerMiddleware } from './common/middleware/logger.middleware';
import { CacheModule } from './cache/cache.module'; //  global module
import { SettingsModule } from './modules/settings/settings.module';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { AllExceptionsFilter } from './common/filters/all-exception.filter';
import { ProductModule } from './modules/products/infrastructure/product.module';
import { ApprovalModule } from './modules/approvals/infrastructure/approval.module';
import { ProcessingApprovalModule } from './modules/approvals/infrastructure/processing.approval.module';
import { UomModule } from './modules/uom_metrics/infrastructure/uom.module';
import { PurchaseOrderModule } from './modules/purchase_orders/infrastructure/purchase-order.module';
import { ActivityLogsModule } from './modules/activity_logs/infrastructure/activity-logs.module'; // global module
import { WarehouseLocationsModule } from './modules/warehouse_locations/infrastructure/warehouse-locations.module';
import { InventoryBatchesModule } from './modules/inventory_batches/infrastructure/inventory-batches.module';
import { InventoryStocksModule } from './modules/inventory_stocks/infrastructure/inventory-stocks.module';
import { OrderModule } from './modules/orders/infrastructure/order.module';
import { OrderedItemsModule } from './modules/ordered_items/infrastructure/ordered-items.module';
import { StockMovementsModule } from './modules/stock_movements/infrastructure/stock-movements.module';
import { ObjectStorageModule } from './object_storage/object-storage.module';
import { UploadModule } from './modules/uploads/infrastructure/upload.module';
import { InvoiceModule } from './modules/invoices/infrastructure/invoice.module';

@Module({
  providers: [
    { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
  imports: [
    DatabaseModule,
    AuthModule,
    CacheModule,
    SettingsModule,
    ProductModule,
    ApprovalModule,
    ProcessingApprovalModule,
    UomModule,
    PurchaseOrderModule,
    ActivityLogsModule,
    WarehouseLocationsModule,
    InventoryBatchesModule,
    InventoryStocksModule,
    OrderModule,
    OrderedItemsModule,
    StockMovementsModule,
    ObjectStorageModule,
    UploadModule,
    InvoiceModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // Applies logging globally to all routes
    consumer.apply(LoggerMiddleware).forRoutes('*');
  }
}
