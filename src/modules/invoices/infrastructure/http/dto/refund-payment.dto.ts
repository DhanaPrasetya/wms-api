import { Transform } from 'class-transformer';
import { IsBoolean, IsString, Matches, MaxLength } from 'class-validator';
import { tmpPrefix } from '../../../../../enums/objectStorage';

const escapeRegExp = (str: string): string =>
  str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export class RefundPaymentDto {
  @Transform(({ obj, key }) => {
    const rawValue: string | boolean | number = obj[key]; //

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

  @IsString({ message: 'proof_object_key must be a string' })
  @MaxLength(100, {
    message: 'proof_object_key must not exceed 100 characters',
  })
  @Matches(new RegExp(`^${escapeRegExp(tmpPrefix)}`), {
    message: `proof_object_key must start with the prefix "${tmpPrefix}" and be a valid object key`,
  })
  proof_object_key: string;
}
