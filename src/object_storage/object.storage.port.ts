import type { HeadObjectCommandOutput } from '@aws-sdk/client-s3';

export const OBJECT_STORAGE_PORT: unique symbol = Symbol('OBJECT_STORAGE_PORT');

export type GetPreSignedUploadUrlParam = {
  key: string;
  contentType: string;
};

export type GetPreSignedUploadUrlReturn = {
  uploadUrl: string;
  objectKey: string;
};

export type CopyObjectParam = {
  sourceKey: string;
  destinationKey: string;
};

export type GetObjectMetadataReturn = HeadObjectCommandOutput;

export type isObjectValidParam = {
  key: string;
  allowedContentType: string[];
  maxFileSizeInMegaBytes: number;
};

export type ProcessObjectParam = {
  oldKey: string;
  newKey: string;
};

export interface ObjectStorageInterface {
  getPreSignedUploadUrl(
    param: GetPreSignedUploadUrlParam,
  ): Promise<GetPreSignedUploadUrlReturn>;

  getSignedObjectUrl(key: string): Promise<string>;

  getObjectMetadata(key: string): Promise<GetObjectMetadataReturn>;

  deleteObject(key: string): Promise<void>;

  copyObject(param: CopyObjectParam): Promise<void>;

  isObjectValid(param: isObjectValidParam): Promise<boolean | string[]>;

  processObject(param: ProcessObjectParam): Promise<void>;
}
