import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import {
  GetPreSignedUploadUrlParam,
  GetPreSignedUploadUrlReturn,
  ObjectStorageInterface,
} from './object.storage.port';
import s3Client from './s3-client';
import { GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';

export default class S3Service implements ObjectStorageInterface {
  async getPreSignedUploadUrl(
    param: GetPreSignedUploadUrlParam,
  ): Promise<GetPreSignedUploadUrlReturn> {
    const command: PutObjectCommand = new PutObjectCommand({
      Bucket: process.env.AWS_BUCKET_NAME!,
      Key: param.key,
      ContentType: param.contentType,
    });

    return {
      uploadUrl: await getSignedUrl(s3Client, command, { expiresIn: 900 }), // 15 minutes,
      objectKey: `tmp/${param.key}`,
    };
  }

  getSignedObjectUrl(key: string): Promise<string> {
    const command: GetObjectCommand = new GetObjectCommand({
      Bucket: process.env.AWS_BUCKET_NAME!,
      Key: key,
    });

    return getSignedUrl(s3Client, command, { expiresIn: 900 }); // 15 minutes
  }
}
