import { Type } from 'class-transformer';
import { IsUUID, IsPositive, Max, IsInt } from 'class-validator';

export class MergeInventoryStockDto {
  @IsUUID(4, {
    each: true,
    message: 'Invalid UUID format for inventory stock ID',
  })
  inventory_stock_id!: string;

  @IsInt({ message: 'Quantity to merge must be an integer' })
  @IsPositive({ message: 'Quantity to merge must be a positive number' })
  @Type(() => Number)
  @Max(1000000, { message: 'Quantity to merge cannot exceed 1,000,000' })
  quantity_on_hand_to_merge!: number;
}
