import {
  Body,
  Controller,
  Patch,
  Param,
  ParseUUIDPipe,
  Get,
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

@Controller('invoices')
export class InvoiceController {
  constructor(private readonly invoiceService: InvoiceService) {}

  @Auth({ allowedRoles: [UserRolesEnum.ACCOUNTANT] })
  @StandardResponse()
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
        proof_object_key: body.proof_object_key,
      },
      user.sub,
    );
  }

  @Auth({ allowedRoles: [UserRolesEnum.ACCOUNTANT] })
  @StandardResponse()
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
        proof_object_key: body.proof_object_key,
      },
      user.sub,
    );
  }

  @Auth({
    allowedRoles: [
      UserRolesEnum.ACCOUNTANT,
      UserRolesEnum.DIRECTOR,
      UserRolesEnum.PURCHASING,
    ],
    isAnMcpTool: true,
  })
  @StandardResponse()
  @Get()
  async getInvoiceData(
    @Body() body: RefundPaymentDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {}

  @Auth({
    allowedRoles: [
      UserRolesEnum.ACCOUNTANT,
      UserRolesEnum.DIRECTOR,
      UserRolesEnum.PURCHASING,
    ],
    isAnMcpTool: true,
  })
  @StandardResponse()
  @Get(':id/details')
  async getInvoiceDetails(
    @Body() body: RefundPaymentDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {}
}
