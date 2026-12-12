import {
  IsUUID,
  Max,
  MaxLength,
  Min,
  IsInt,
  IsPositive,
} from 'class-validator';

export class TransferInventoryStockDto {
  @IsUUID(4, { message: 'Invalid UUID format for inventory stock ID' })
  @MaxLength(255, { message: 'Title cannot exceed 255 characters' })
  inventory_stock_id!: string;

  @IsInt({ message: 'Quantity on hand must be an integer' })
  @IsPositive({ message: 'Quantity on hand must be a positive integer' })
  @Min(1, { message: 'Quantity on hand must be at least 1' })
  @Max(1000000, { message: 'Quantity on hand cannot exceed 1,000,000' })
  quantity_to_transfer!: number;
}
