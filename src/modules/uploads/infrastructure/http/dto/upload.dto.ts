import {
  IsEnum,
  IsInt,
  IsPositive,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  ContentTypeEnum,
  maxFileSizeInBytes,
} from '../../../../../enums/objectStorage';

export class UploadDto {
  @IsString({ message: 'file_name must be a string' })
  @MaxLength(100, { message: 'file_name must not exceed 100 characters' })
  file_name: string;

  @IsEnum(ContentTypeEnum, {
    message: `Only the following content types are allowed: ${Object.values(ContentTypeEnum).join(', ')}`,
  })
  content_type: ContentTypeEnum;

  @IsInt({ message: 'file_size_in_bytes must be an integer' })
  @IsPositive({ message: 'file_size_in_bytes must be a positive number' })
  @Type(() => Number)
  @Min(1, { message: 'file_size_in_bytes must be at least 1 byte' })
  @Max(maxFileSizeInBytes, {
    message: `file_size_in_bytes must not exceed  ${maxFileSizeInBytes / (1024 * 1024)} MB`,
  })
  file_size_in_bytes: number;
}
