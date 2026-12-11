import { IsUUID, ArrayMaxSize, IsArray, ArrayMinSize } from 'class-validator';

export class InventoryStockMergeDto {
  @IsArray({ message: 'inventory_stock_id must be an array of ids' })
  @ArrayMinSize(1, {
    message: 'inventory_stock_id must contain at least one id',
  })
  @ArrayMaxSize(10, {
    message: 'inventory_stock_id cannot contain more than 10 ids',
  })
  @IsUUID(4, {
    each: true,
    message: 'Invalid UUID format for inventory stock ID',
  })
  inventory_stock_id!: string[];
}
