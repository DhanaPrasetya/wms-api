import { Module, Global } from '@nestjs/common';
import ObjectStorageService from './s3.service';

@Global() // make the module global so that it can be imported in other modules without needing to import it again
@Module({
  providers: [ObjectStorageService],
  exports: [ObjectStorageService],
})
export class ObjectStorageModule {}
