import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsDateString,
  ArrayMinSize,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsPositive,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  ValidateNested,
  IsEnum,
  Matches,
} from 'class-validator';
import { PaymentMethodEnum } from '../../../../../enums/invoices';
import { IsFutureDateString } from '../../../../../common/helper/is-future-date-string';

export class RequestPurchaseOrderItemDto {
  @IsNotEmpty({ message: 'UOM ID is required' })
  @IsUUID('4', { message: 'UOM ID must be a valid UUID' })
  id!: string;

  @IsNotEmpty({ message: 'Quantity is required' })
  @Type(() => Number)
  @IsInt({ message: 'Quantity must be an integer' })
  @IsPositive({ message: 'Quantity must be a positive number' })
  @Max(100, { message: 'Quantity cannot exceed 100' })
  quantity!: number;
}

export class RequestCustomerOrderDetailsDto {
  @IsNotEmpty({ message: 'Recipient is required' })
  @IsString({ message: 'Recipient must be a string' })
  @MaxLength(255, { message: 'Recipient cannot exceed 255 characters' })
  recipient!: string;
  @IsEnum(PaymentMethodEnum, {
    message: `Payment method must be a valid enum value of either ${Object.values(PaymentMethodEnum).join(', ')}`,
  })
  payment_method!: PaymentMethodEnum;

  @Type(() => String)
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'Order date must be in YYYY-MM-DD format',
  })
  @IsDateString(
    { strict: true },
    { message: 'Order date must be a valid calendar date' },
  )
  order_date!: string;

  @IsNotEmpty({ message: 'Deadline is required' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'Deadline must be in YYYY-MM-DD format',
  })
  @IsDateString({}, { message: 'Deadline must be a valid calendar date' })
  @IsFutureDateString({ message: 'Deadline must be in the future' })
  deadline!: string;

  @IsArray({ message: 'Uoms must be an array' })
  @ArrayMinSize(1, { message: 'At least one UOM is required' })
  @ArrayMaxSize(20, { message: 'No more than 20 UOMs are allowed' })
  @ValidateNested({ each: true })
  @Type(() => RequestPurchaseOrderItemDto)
  uoms!: RequestPurchaseOrderItemDto[];
}

export class RequestCustomerOrderApprovalDto {
  @IsNotEmpty({ message: 'Title is required' })
  @IsString({ message: 'Title must be a string' })
  @MaxLength(255, { message: 'Title cannot exceed 255 characters' })
  title!: string;

  @IsNotEmpty({ message: 'Details are required' })
  @IsObject({ message: 'Details must be an object' })
  @ValidateNested()
  @Type(() => RequestCustomerOrderDetailsDto)
  details!: RequestCustomerOrderDetailsDto;
}
