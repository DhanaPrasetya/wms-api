import {
  IsBoolean,
  IsDate,
  IsEnum,
  IsInt,
  IsOptional,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { ActivityLogsOperationEnum } from '../../../../../enums/activityLogsOperation';
import {
  defaultPage,
  defaultLimit,
  maxLimit,
} from '../../../../../enums/pagination';

export class IndexDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Page must be an integer' })
  @Min(1, { message: 'Page must be at least 1' })
  page: number = defaultPage;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Limit must be an integer' })
  @Min(1, { message: 'Limit must be at least 1' })
  @Max(maxLimit, { message: `Limit cannot exceed ${maxLimit}` })
  limit: number = defaultLimit;

  @IsOptional()
  @IsUUID(4, { message: 'User ID must be a valid UUID v4' })
  user_id?: string;

  @IsOptional()
  @IsBoolean({ message: 'AI Agent must be a boolean' })
  @Transform(({ value }) => {
    if (value === 'true' || value === '1') return true;
    if (value === 'false' || value === '0') return false;
    return value; // Keeps invalid strings (e.g., "abc") so @IsBoolean() throws a validation error
  })
  ai_agent?: boolean;

  @IsOptional()
  @IsEnum(ActivityLogsOperationEnum, {
    message: `Operation must be a valid enum value (${Object.values(ActivityLogsOperationEnum).join(', ')})`,
  })
  operation?: ActivityLogsOperationEnum;

  @IsOptional()
  @Type(() => Date)
  @IsDate({ message: 'Date must be a valid date' })
  date?: Date;
}
