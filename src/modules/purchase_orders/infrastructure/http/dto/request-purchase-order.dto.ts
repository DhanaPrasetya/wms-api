import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsPositive,
  IsString,
  IsUUID,
  MaxLength,
  ValidateNested,
} from 'class-validator';

export class RequestPurchaseOrderItemDto {
  @IsNotEmpty({ message: 'Product ID is required' })
  @IsUUID('4', { message: 'Product ID must be a valid UUID' })
  product_id!: string;

  @IsNotEmpty({ message: 'UOM ID is required' })
  @IsUUID('4', { message: 'UOM ID must be a valid UUID' })
  uom_id!: string;

  @IsNotEmpty({ message: 'Expected quantity is required' })
  @IsNumber({}, { message: 'Expected quantity must be a number' })
  @IsPositive() // Ensures the number is > 0 (rejects 0 and negative numbers)
  expected_quantity!: number;
}

export class RequestPurchaseOrderDto {
  @IsNotEmpty({ message: 'Title is required' })
  @IsString({ message: 'Title must be a string' })
  @MaxLength(255, { message: 'Title cannot exceed 255 characters' })
  title!: string;

  @IsNotEmpty({ message: 'Supplier name is required' })
  @IsString({ message: 'Supplier name must be a string' })
  @MaxLength(255, { message: 'Supplier name cannot exceed 255 characters' })
  supplier_name!: string;

  @IsArray({ message: 'Items must be an array' })
  @ArrayMinSize(1, { message: 'At least one purchase order item is required' })
  @ArrayMaxSize(40, {
    message: 'A maximum of 40 purchase order items are allowed',
  })
  @IsNotEmpty({ message: 'Items cannot be empty' })
  @ValidateNested({ each: true })
  @Type(() => RequestPurchaseOrderItemDto)
  items!: RequestPurchaseOrderItemDto[];
}
