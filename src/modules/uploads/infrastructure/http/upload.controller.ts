import { Controller, Post, Body } from '@nestjs/common';
import { Auth } from '../../../../common/decorators/auth.decorators';
import { StandardResponse } from '../../../../common/decorators/standard-response.decorators';
import { UploadDto } from './dto/upload.dto';
import UploadService from '../../application/upload.service';
import { UserRolesEnum } from '../../../../enums/userRoles';

@Controller('uploads')
export default class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  @Auth({ allowedRoles: [UserRolesEnum.ACCOUNTANT], isAnMcpTool: true })
  @StandardResponse()
  @Post()
  async getPreSignedUploadUrl(@Body() body: UploadDto) {
    return await this.uploadService.getPreSignedUploadUrl({
      fileName: body.file_name,
      contentType: body.content_type,
      fileSize: body.file_size_in_bytes,
    });
  }
}
