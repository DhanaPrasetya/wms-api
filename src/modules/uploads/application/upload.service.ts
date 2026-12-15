import { tmpPrefix } from '../../../enums/objectStorage';
import { OBJECT_STORAGE_PORT } from '../../../object_storage/object.storage.port';
import type {
  GetPreSignedUploadUrlReturn,
  ObjectStorageInterface,
} from '../../../object_storage/object.storage.port';
import { Injectable, Inject } from '@nestjs/common';
import { ContentTypeEnum } from '../../../enums/objectStorage';
import crypto from 'node:crypto';

const ALPHABET: string =
  '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

function generateRandomBase62(length: number) {
  let result: string = '';
  for (let i: number = 0; i < length; i++) {
    result += ALPHABET[crypto.randomInt(0, 62)];
  }
  return result;
}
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
    const newKey: string = `${tmpPrefix}/${generateRandomBase62(20)}_${param.fileName}`;

    return this.objectStorage.getPreSignedUploadUrl({
      key: newKey,
      contentType: param.contentType,
      allowedContentType: [
        ContentTypeEnum.JPEG,
        ContentTypeEnum.PNG,
        ContentTypeEnum.SVG,
      ],
    });
  }
}
