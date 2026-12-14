import { Module } from '@nestjs/common';
import UploadController from './http/upload.controller';
import UploadService from '../application/upload.service';

@Module({
  imports: [],
  controllers: [UploadController],
  providers: [UploadService],
})
export class UploadModule {}
