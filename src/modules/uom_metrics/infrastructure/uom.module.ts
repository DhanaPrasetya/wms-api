import { Module } from '@nestjs/common';
import UomService from '../application/uom.service';

@Module({
  imports: [],
  providers: [UomService],
  exports: [UomService],
})
export class UomModule {}
