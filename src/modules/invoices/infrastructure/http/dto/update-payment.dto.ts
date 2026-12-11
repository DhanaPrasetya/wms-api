import { IsEnum, IsNotEmpty, IsOptional } from 'class-validator';
import {
  PaymentStatusEnum,
  PaymentMethodEnum,
} from '../../../../../enums/invoices';

export class UpdatePaymentDto {
  @IsNotEmpty({ message: 'Payment status is required' })
  @IsEnum(PaymentStatusEnum, {
    message: `Payment status must be a valid value (${Object.values(PaymentStatusEnum).join(', ')})`,
  })
  payment_status!: PaymentStatusEnum;

  @IsOptional()
  @IsEnum(PaymentMethodEnum, {
    message: `Payment method must be a valid value (${Object.values(PaymentMethodEnum).join(', ')})`,
  })
  payment_method?: PaymentMethodEnum;
}
