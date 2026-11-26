import { IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';
import {
  ApprovalStatusEnum,
  ApprovalTypeEnum,
} from '../../../../../enums/approvals';
import {
  defaultPage,
  defaultLimit,
  orderByEnum,
  defaultOrderBy,
  maxLimit,
} from '../../../../../enums/pagination';

export class IndexDto {
  @IsOptional()
  @IsString({ message: 'Requested by must be a string' })
  requested_by?: string;

  @IsOptional()
  @IsEnum(ApprovalTypeEnum, {
    message: `Type must be a valid ApprovalTypeEnum value (${Object.values(ApprovalTypeEnum).join(', ')})`,
  })
  type?: ApprovalTypeEnum;

  @IsOptional()
  @IsEnum(ApprovalStatusEnum, {
    message: `Status must be a valid ApprovalStatusEnum value (${Object.values(ApprovalStatusEnum).join(', ')})`,
  })
  status?: ApprovalStatusEnum;

  @IsOptional()
  @IsString({ message: 'Reviewed by must be a string' })
  reviewed_by?: string;

  @IsOptional()
  @IsEnum(orderByEnum, {
    message: `Order by must be a valid orderByEnum value (${Object.values(orderByEnum).join(', ')})`,
  })
  order_by: orderByEnum = defaultOrderBy;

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
}
