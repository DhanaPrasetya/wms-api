import { Injectable, Inject } from '@nestjs/common';
import { and, isNull, asc, desc, ilike, SQL, eq, inArray } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DATABASE } from '../../../database/database.module';
import * as schema from '../../../database/schema/index';
import { ConflictException } from '@nestjs/common';
import {
  ProductData,
  ProductRepositoryInterface,
  ProductsInsertData,
} from '../domain/port/product.repository.port';
import { DatabaseTransaction } from '../../../database/config/drizzleConnection';
import { isDatabaseError } from '../../../common/helper/db-error.utils';

const escapeLikePattern = (value: string): string =>
  value.replace(/[\\%_]/g, '\\$&');

@Injectable()
export default class DrizzleProductRepository implements ProductRepositoryInterface {
  constructor(
    @Inject(DATABASE)
    private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  public async index(
    page: number,
    limit: number,
    order_by: 'asc' | 'desc' | string = 'asc',
    name?: string,
  ): Promise<ProductData[]> {
    const offset: number = (page - 1) * limit;
    const searchTerm: string | undefined = name?.trim().toLocaleLowerCase();
    const escapedSearchTerm: string | undefined = searchTerm
      ? escapeLikePattern(searchTerm)
      : undefined;

    // Determine sorting direction dynamically
    const sortOrder: SQL =
      order_by.toLowerCase() === 'desc'
        ? desc(schema.products.created_at)
        : asc(schema.products.created_at);

    return this.db.query.products.findMany({
      // Combine soft delete check and optional name filter
      where: and(
        isNull(schema.products.deleted_at),
        escapedSearchTerm
          ? ilike(schema.products.name, `%${escapedSearchTerm}%`)
          : undefined,
      ),
      orderBy: [sortOrder],
      limit,
      offset,
    });
  }

  public async batchInsert(
    data: ProductsInsertData,
    tx?: DatabaseTransaction,
  ): Promise<ProductData[]> {
    try {
      const executor: typeof this.db | DatabaseTransaction = tx ?? this.db; // Use the provided transaction if available, otherwise use the default database connection

      const insertedData: ProductData[] = await executor
        .insert(schema.products)
        .values(data)
        .returning();

      if (!insertedData) {
        throw new Error('Product insert returned no row');
      }

      return insertedData;
    } catch (error: unknown) {
      if (isDatabaseError(error)) {
        const errorCode: string | undefined = error.code || error.cause?.code;

        if (errorCode === '23505') {
          throw new ConflictException(
            'Product with same EAN code already exists!',
          );
        }
      }

      throw error;
    }
  }

  public async findByEanCode(
    ean_code: string,
    tx?: DatabaseTransaction,
  ): Promise<ProductData | null> {
    const executor: typeof this.db | DatabaseTransaction = tx ?? this.db;

    const product: ProductData | undefined =
      await executor.query.products.findFirst({
        where: and(
          eq(schema.products.ean_code, ean_code),
          isNull(schema.products.deleted_at),
        ),
      });

    return product ?? null;
  }

  public async isDuplicateEansCodeExist(
    ean_codes: string[],
    tx?: DatabaseTransaction,
  ): Promise<boolean> {
    const uniqueEanCodes: string[] = [...new Set(ean_codes)]; // Remove duplicates from the input array
    if (uniqueEanCodes.length === 0) {
      return false;
    }

    const executor: typeof this.db | DatabaseTransaction = tx ?? this.db;

    const existingProducts: { ean_code: string }[] = await executor
      .select({ ean_code: schema.products.ean_code })
      .from(schema.products)
      .where(
        and(
          inArray(schema.products.ean_code, uniqueEanCodes),
          isNull(schema.products.deleted_at),
        ),
      );

    return existingProducts.length > 0;
  }

  public async isProductExist(
    productIds: string[],
    tx?: DatabaseTransaction,
  ): Promise<boolean> {
    const uniqueProductIds: string[] = [...new Set(productIds)];
    if (uniqueProductIds.length === 0) {
      return false;
    }

    const executor: typeof this.db | DatabaseTransaction = tx ?? this.db;
    const existingProducts: { id: string }[] = await executor
      .select({ id: schema.products.id })
      .from(schema.products)
      .where(
        and(
          inArray(schema.products.id, uniqueProductIds),
          isNull(schema.products.deleted_at),
        ),
      );

    return existingProducts.length === uniqueProductIds.length;
  }
}
