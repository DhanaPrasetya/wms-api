import { IsNotEmpty, IsString, Matches } from 'class-validator';

export class OrderNumberParamDto {
  @IsNotEmpty({ message: 'Order number is required' })
  @IsString({ message: 'Order number must be a string' })
  @Matches(/^ORDER-\d{8}-[A-F0-9]{8}$/, {
    message:
      'Order number must follow the format ORDER-YYYYMMDD-XXXXXXXX (8-digit date and 8 uppercase hex characters)',
  })
  order_number!: string;
}
