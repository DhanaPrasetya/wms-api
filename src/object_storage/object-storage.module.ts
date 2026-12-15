import { Module, Global } from '@nestjs/common';
import ObjectStorageService from './s3.service';
import { OBJECT_STORAGE_PORT } from './object.storage.port';

export const OBJECT_STORAGE_SERVICE: unique symbol = Symbol(
  'OBJECT_STORAGE_SERVICE',
);

@Global() // make the module global so that it can be imported in other modules without needing to import it again
@Module({
  providers: [
    ObjectStorageService,
    {
      provide: OBJECT_STORAGE_PORT,
      useExisting: ObjectStorageService,
    },
    {
      provide: OBJECT_STORAGE_SERVICE,
      useExisting: ObjectStorageService,
    },
  ],
  exports: [ObjectStorageService, OBJECT_STORAGE_PORT, OBJECT_STORAGE_SERVICE],
})
export class ObjectStorageModule {}
