import { IsNotEmpty, IsString, Matches } from 'class-validator';

export class PurchaseOrderNumberParamDto {
  @IsNotEmpty({ message: 'Order number is required' })
  @IsString({ message: 'Order number must be a string' })
  @Matches(/^PO-\d{8}-[A-F0-9]{8}$/, {
    message:
      'Order number must follow the format PO-YYYYMMDD-XXXXXXXX (8-digit date and 8 uppercase hex characters)',
  })
  po_number!: string;
}
