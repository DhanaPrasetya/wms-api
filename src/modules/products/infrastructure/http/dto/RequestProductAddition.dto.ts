import {
  ArrayMinSize,
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
  Min,
  ValidateNested,
  IsEnum,
} from 'class-validator';
import { Type } from 'class-transformer';
import { BarcodeTypeEnum } from '../../../../../enums/uoms';

export class UomMetricDto {
  @IsNotEmpty({ message: 'barcode is required' })
  @IsString({ message: 'barcode must be a string' })
  @MaxLength(14, { message: 'barcode maximum 14 digits' })
  @Matches(/^\d+$/, { message: 'barcode must contain only numeric digits' })
  barcode!: string;

  @IsNotEmpty({ message: 'barcode_type is required' })
  @IsString({ message: 'barcode_type must be a string' })
  @IsEnum(BarcodeTypeEnum, {
    message: `barcode_type must be either ${Object.values(BarcodeTypeEnum).join(', ')}`,
  })
  barcode_type!: string;

  @IsNotEmpty({ message: 'UOM name is required' })
  @IsString({ message: 'UOM name must be a string' })
  @MaxLength(20, { message: 'UOM name cannot exceed 20 characters' })
  uom_name!: string;

  @IsNotEmpty({ message: 'Multiplier is required' })
  @Type(() => Number)
  @IsInt({ message: 'Multiplier must be an integer' })
  @Min(1, { message: 'Multiplier must be at least 1' })
  multiplier!: number;

  @IsNotEmpty({ message: 'Metric name is required' })
  @IsString({ message: 'Metric name must be a string' })
  @MaxLength(100, { message: 'Metric name cannot exceed 100 characters' })
  metric_name!: string;

  @IsNotEmpty({ message: 'is_base_uom flag is required' })
  @IsBoolean({ message: 'is_base_uom must be a boolean' })
  is_base_uom!: boolean;
}

export class RequestProductAdditionDto {
  @IsString({ message: 'Title must be a string' })
  @MaxLength(255, { message: 'Title cannot exceed 255 characters' })
  title: string;

  @IsNotEmpty({ message: 'Product name is required' })
  @IsString({ message: 'Product name must be a string' })
  @MaxLength(255, { message: 'Product name cannot exceed 255 characters' })
  name!: string;

  @IsNotEmpty({ message: 'EAN code is required' })
  @IsString({ message: 'EAN code must be a string' })
  @Length(8, 13, { message: 'EAN code must be between 8 and 13 digits' })
  @Matches(/^\d+$/, { message: 'EAN code must contain only numeric digits' })
  ean_code!: string;

  @IsOptional()
  @IsString({ message: 'Description must be a string' })
  @MaxLength(1000, { message: 'Description cannot exceed 1000 characters' })
  description?: string;

  @IsArray({ message: 'uom_metrics must be an array' })
  @ArrayMinSize(1, { message: 'At least one UOM metric is required' })
  @ArrayMaxSize(3, { message: 'A maximum of 3 UOM metrics are allowed' })
  @ValidateNested({ each: true }) // Validates every object inside the array
  @Type(() => UomMetricDto) // Instantiates each plain object as UomMetricDto
  uom_metrics!: UomMetricDto[];
}
