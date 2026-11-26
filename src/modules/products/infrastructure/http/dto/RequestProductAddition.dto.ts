import {
  ArrayMinSize,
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
} from 'class-validator';
import { Type } from 'class-transformer';

export class UomMetricDto {
  @IsNotEmpty({ message: 'ITF-14 barcode is required' })
  @IsString({ message: 'ITF-14 must be a string' })
  @Length(14, 14, { message: 'ITF-14 must be exactly 14 digits' })
  @Matches(/^\d+$/, { message: 'ITF-14 must contain only numeric digits' })
  itf_14!: string;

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
  @ValidateNested({ each: true }) // Validates every object inside the array
  @Type(() => UomMetricDto) // Instantiates each plain object as UomMetricDto
  uom_metrics!: UomMetricDto[];
}
