import { IsEnum, IsNotEmpty, IsOptional, Matches } from 'class-validator';
import {
  PaymentStatusEnum,
  PaymentMethodEnum,
} from '../../../../../enums/invoices';
import { tmpPrefix } from '../../../../../enums/objectStorage';

const escapeRegExp = (str: string): string =>
  str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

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

  @Matches(new RegExp(`^${escapeRegExp(tmpPrefix)}`), {
    message: `proof_object_key must start with the prefix "${tmpPrefix}" and be a valid object key`,
  })
  proof_object_key: string;
}
