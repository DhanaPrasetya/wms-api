import {
  ArrayMinSize,
  ArrayMaxSize,
  IsArray,
  IsNotEmpty,
  IsString,
  MaxLength,
  ValidateNested,
  IsUUID,
  IsPositive,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';

export class PayloadDto {
  @IsNotEmpty({ message: 'Id is required' })
  @IsUUID(4, { message: 'Id must be a UUID' })
  id!: string;

  @IsNotEmpty({ message: 'Selling price is required' })
  @IsPositive({ message: 'Selling price must be a positive number' })
  @Max(1000000000, { message: 'Selling price cannot exceed 1 billion' })
  @Type(() => Number) // Ensures the value is transformed to a number
  selling_price!: number;
}

export class RequestUomSellingPriceUpdateApprovalDto {
  @IsString({ message: 'Title must be a string' })
  @MaxLength(255, { message: 'Title cannot exceed 255 characters' })
  title: string;

  @IsArray({ message: 'warehouse_locations must be an array' })
  @ArrayMinSize(1, { message: 'At least one warehouse location is required' })
  @ArrayMaxSize(20, {
    message: 'A maximum of 20 warehouse locations are allowed',
  })
  @ValidateNested({ each: true }) // Validates every object inside the array
  @Type(() => PayloadDto) // Instantiates each plain object as PayloadDto
  payload!: PayloadDto[];
}
