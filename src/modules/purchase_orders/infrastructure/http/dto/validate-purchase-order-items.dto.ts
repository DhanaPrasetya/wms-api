import { Type } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsPositive,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { PurchaseOrderStatusEnum } from '../../../../../enums/purchaseOrder';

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
