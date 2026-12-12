import { IsUUID, MaxLength } from 'class-validator';

export class MoveInventoryStockDto {
  @IsUUID(4, { message: 'Invalid UUID format for inventory stock ID' })
  @MaxLength(255, { message: 'Title cannot exceed 255 characters' })
  inventory_stock_id!: string;

  @IsUUID(4, { message: 'Invalid UUID format for inventory stock ID' })
  @MaxLength(255, { message: 'Title cannot exceed 255 characters' })
  to_location_id!: string;
}
