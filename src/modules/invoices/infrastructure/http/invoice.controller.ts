import {
  Body,
  Controller,
  Patch,
  Param,
  ParseUUIDPipe,
  UseInterceptors,
} from '@nestjs/common';
import { InvoiceService } from '../../application/invoice.service';
import {
  Auth,
  CurrentUser,
} from '../../../../common/decorators/auth.decorators';
import type { AuthenticatedUser } from '../../../../common/decorators/auth.decorators';
import { UserRolesEnum } from '../../../../enums/userRoles';
import { StandardResponse } from '../../../../common/decorators/standard-response.decorators';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { RefundPaymentDto } from './dto/refund-payment.dto';
import { NoFilesInterceptor } from '@nestjs/platform-express';

@Controller('invoices')
export class InvoiceController {
  constructor(private readonly invoiceService: InvoiceService) {}

  @Auth({ allowedRoles: [UserRolesEnum.ACCOUNTANT] })
  @StandardResponse()
  @UseInterceptors(NoFilesInterceptor()) // for multipart/form-data requests
  @Patch(':id')
  async changeCustomerInvoicePaymentStatusAndMethod(
    @Body() body: UpdatePaymentDto,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.invoiceService.changeCustomerInvoicePaymentStatusAndMethod(
      {
        id: id,
        payment_status: body.payment_status,
        payment_method: body.payment_method,
      },
      user.id,
    );
  }

  @Auth({ allowedRoles: [UserRolesEnum.ACCOUNTANT] })
  @StandardResponse()
  @UseInterceptors(NoFilesInterceptor())
  @Patch(':id/refund')
  async refundCustomerInvoice(
    @Body() body: RefundPaymentDto,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.invoiceService.refundCustomerInvoice(
      {
        id: id,
        is_refunded: body.is_refunded,
      },
      user.id,
    );
  }
}
