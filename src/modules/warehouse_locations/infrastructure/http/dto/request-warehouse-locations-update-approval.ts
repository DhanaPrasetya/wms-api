import {
  ArrayMinSize,
  ArrayMaxSize,
  IsArray,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  ValidateNested,
  IsUUID,
  IsOptional,
} from 'class-validator';
import { Type } from 'class-transformer';

export class WarehouseLocationDto {
  @IsNotEmpty({ message: 'Location code is required' })
  @IsUUID(4, { message: 'Location code must be a uuid' })
  id: string;

  @IsOptional()
  @IsString({ message: 'Location code must be a string' })
  @Matches(/^[a-zA-Z0-9-]+$/, {
    message: 'Location code must contain only letters, numbers, and dashes',
  })
  @MaxLength(50, { message: 'Location code cannot exceed 50 characters' })
  location_code?: string;

  @IsOptional()
  @IsString({ message: 'Zone must be a string' })
  @Matches(/^[a-zA-Z0-9-]+$/, {
    message: 'Zone must contain only letters, numbers, and dashes',
  })
  @MaxLength(50, { message: 'Zone cannot exceed 50 characters' })
  zone?: string;
}

export class RequestWarehouseLocationUpdateDto {
  @IsString({ message: 'Title must be a string' })
  @MaxLength(255, { message: 'Title cannot exceed 255 characters' })
  title: string;

  @IsArray({ message: 'warehouse_locations must be an array' })
  @ArrayMinSize(1, { message: 'At least one warehouse location is required' })
  @ArrayMaxSize(20, {
    message: 'A maximum of 20 warehouse locations are allowed',
  })
  @ValidateNested({ each: true }) // Validates every object inside the array
  @Type(() => WarehouseLocationDto) // Instantiates each plain object as WarehouseLocationDto
  warehouse_locations!: WarehouseLocationDto[];
}
