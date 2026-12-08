import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsPositive,
  IsUUID,
  Matches,
  ValidateNested,
} from 'class-validator';
import { PurchaseOrderStatusEnum } from '../../../../../enums/purchaseOrder';
import { IsFutureDateString } from '../../../../../common/helper/is-future-date-string';

export class OrderedProductsDetails {
  @IsNotEmpty({ message: 'Product ID is required' })
  @IsUUID('4', { message: 'Product ID must be a valid UUID' })
  product_id!: string;

  @IsNotEmpty({ message: 'UOM ID is required' })
  @IsUUID('4', { message: 'UOM ID must be a valid UUID' })
  uom_id!: string;

  @IsNotEmpty({ message: 'Received quantity is required' })
  @IsNumber({}, { message: 'Received quantity must be a number' })
  @IsPositive() // Ensures the number is > 0 (rejects 0 and negative numbers)
  received_quantity!: number;

  @IsNotEmpty({ message: 'Expiration date is required' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'Expiration date must be in YYYY-MM-DD format',
  })
  @IsDateString(
    {},
    { message: 'Expiration date must be a valid calendar date' },
  )
  @IsFutureDateString({ message: 'Expiration date must be in the future' })
  exp_date!: string;
}

export class ValidatePurchaseOrderItemsDto {
  @IsNotEmpty({ message: 'Status is required' })
  @IsEnum(PurchaseOrderStatusEnum, {
    message: `Status must be a valid enum value of ${Object.values(PurchaseOrderStatusEnum).join(', ')}`,
  })
  status!: PurchaseOrderStatusEnum;

  @IsNotEmpty({ message: 'Products cannot be empty' })
  @ValidateNested({ each: true })
  @Type(() => OrderedProductsDetails)
  products!: OrderedProductsDetails[];
}
