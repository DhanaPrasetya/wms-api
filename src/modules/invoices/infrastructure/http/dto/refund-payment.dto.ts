import { Transform } from 'class-transformer';
import { IsBoolean } from 'class-validator';

export class RefundPaymentDto {
  @Transform(({ obj, key }) => {
    const rawValue: string | boolean | number = obj[key]; // 👈 Reads raw multipart string before implicit conversion

    if (
      rawValue === true ||
      rawValue === 'true' ||
      rawValue === '1' ||
      rawValue === 1
    ) {
      return true;
    }
    if (
      rawValue === false ||
      rawValue === 'false' ||
      rawValue === '0' ||
      rawValue === 0
    ) {
      return false;
    }
    return rawValue; // Preserves invalid values (e.g., "abc" or undefined) so @IsBoolean() rejects them
  })
  @IsBoolean({ message: 'is_refunded must be a boolean value' })
  is_refunded!: boolean;
}
