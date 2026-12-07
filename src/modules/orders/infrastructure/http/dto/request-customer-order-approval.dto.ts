import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsInt,
  IsNotEmpty,
  IsPositive,
  IsString,
  IsUUID,
  MaxLength,
  ValidateNested,
  Max,
} from 'class-validator';

export class RequestPurchaseOrderItemDto {
  @IsNotEmpty({ message: 'UOM ID is required' })
  @IsUUID('4', { message: 'UOM ID must be a valid UUID' })
  id!: string;

  @IsNotEmpty({ message: 'Quantity is required' })
  @Type(() => Number) // Ensures the value is transformed to a number
  @IsInt({ message: 'Quantity must be an integer' }) // Ensures the number is an integer
  @IsPositive({ message: 'Quantity must be a positive number' }) // Ensures the number is > 0 (rejects 0 and negative numbers)
  @Max(100, { message: 'Quantity cannot exceed 100' }) // Ensures the number is <= 100
  quantity!: number;
}

export class RequestCustomerOrderApprovalDto {
  @IsNotEmpty({ message: 'Title is required' })
  @IsString({ message: 'Title must be a string' })
  @MaxLength(255, { message: 'Title cannot exceed 255 characters' })
  title!: string;

  @IsNotEmpty({ message: 'Uoms cannot be empty' })
  @ValidateNested({ each: true })
  @Type(() => RequestPurchaseOrderItemDto)
  @ArrayMinSize(1, { message: 'At least one UOM is required' })
  @ArrayMaxSize(20, { message: 'No more than 20 UOMs are allowed' })
  uoms!: RequestPurchaseOrderItemDto[];
}
