import { tmpPath } from '../../../enums/objectStorage';
import { OBJECT_STORAGE_PORT } from '../../../object_storage/object.storage.port';
import type {
  GetPreSignedUploadUrlReturn,
  ObjectStorageInterface,
} from '../../../object_storage/object.storage.port';
import { Injectable, Inject } from '@nestjs/common';

export interface GetPreSignedUploadUrlParams {
  fileName: string;
  contentType: string;
  fileSize: number;
}

@Injectable()
export default class UploadService {
  constructor(
    @Inject(OBJECT_STORAGE_PORT)
    private readonly objectStorage: ObjectStorageInterface,
  ) {}

  public async getPreSignedUploadUrl(
    param: GetPreSignedUploadUrlParams,
  ): Promise<GetPreSignedUploadUrlReturn> {
    return this.objectStorage.getPreSignedUploadUrl({
      key: `${tmpPath}/${param.fileName}`,
      contentType: param.contentType,
    });
  }
}
