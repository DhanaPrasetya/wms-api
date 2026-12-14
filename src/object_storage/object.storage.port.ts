export const OBJECT_STORAGE_PORT: unique symbol = Symbol('OBJECT_STORAGE_PORT');

export type GetPreSignedUploadUrlParam = {
  key: string;
  contentType: string;
};

export type GetPreSignedUploadUrlReturn = {
  uploadUrl: string;
  objectKey: string;
};

export interface ObjectStorageInterface {
  getPreSignedUploadUrl(
    param: GetPreSignedUploadUrlParam,
  ): Promise<GetPreSignedUploadUrlReturn>;

  getSignedObjectUrl(key: string): Promise<string>;
}
