import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import {
  CopyObjectParam,
  GetObjectMetadataReturn,
  GetPreSignedUploadUrlParam,
  GetPreSignedUploadUrlReturn,
  isObjectValidParam,
  ObjectStorageInterface,
  ProcessObjectParam,
} from './object.storage.port';
import s3Client from './s3-client';
import {
  CopyObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  NotFound,
  PutObjectCommand,
  S3ServiceException,
} from '@aws-sdk/client-s3';
import { HeadObjectCommand } from '@aws-sdk/client-s3';
import { NotFoundException } from '@nestjs/common';

const bucketName: string | undefined = process.env.AWS_BUCKET_NAME;

if (!bucketName) {
  throw new Error('AWS_BUCKET_NAME environment variable is not set');
}

export default class S3Service implements ObjectStorageInterface {
  async getPreSignedUploadUrl(
    param: GetPreSignedUploadUrlParam,
  ): Promise<GetPreSignedUploadUrlReturn> {
    const command: PutObjectCommand = new PutObjectCommand({
      Bucket: bucketName,
      Key: param.key,
      ContentType: param.contentType,
    });

    return {
      uploadUrl: await getSignedUrl(s3Client, command, { expiresIn: 900 }), // 15 minutes,
      objectKey: `${param.key}`,
    };
  }

  async getSignedObjectUrl(key: string): Promise<string> {
    const command: GetObjectCommand = new GetObjectCommand({
      Bucket: bucketName,
      Key: key,
    });

    return getSignedUrl(s3Client, command, { expiresIn: 900 }); // 15 minutes
  }

  async getObjectMetadata(key: string): Promise<GetObjectMetadataReturn> {
    try {
      const command: HeadObjectCommand = new HeadObjectCommand({
        Bucket: bucketName,
        Key: key,
      });

      return await s3Client.send(command);
    } catch (error: unknown) {
      if (
        error instanceof NotFound ||
        (error instanceof S3ServiceException &&
          error.$metadata?.httpStatusCode === 404)
      ) {
        throw new NotFoundException('Object not found');
      }

      throw error;
    }
  }

  async deleteObject(key: string): Promise<void> {
    try {
      const command: DeleteObjectCommand = new DeleteObjectCommand({
        Bucket: bucketName,
        Key: key,
      });

      await s3Client.send(command);
    } catch (error: unknown) {
      if (
        error instanceof NotFound ||
        (error instanceof S3ServiceException &&
          error.$metadata?.httpStatusCode === 404)
      ) {
        throw new NotFoundException('Object not found');
      }

      throw error;
    }
  }

  async copyObject(param: CopyObjectParam): Promise<void> {
    try {
      const command: CopyObjectCommand = new CopyObjectCommand({
        Bucket: bucketName,
        CopySource: `${bucketName}/${param.sourceKey}`,
        Key: param.destinationKey,
      });

      await s3Client.send(command);
    } catch (error: unknown) {
      if (
        error instanceof NotFound ||
        (error instanceof S3ServiceException &&
          error.$metadata?.httpStatusCode === 404)
      ) {
        throw new NotFoundException('Object not found');
      }

      throw error;
    }
  }

  async isObjectValid(param: isObjectValidParam): Promise<boolean | string[]> {
    try {
      const error: string[] = [];

      const metadata: GetObjectMetadataReturn = await this.getObjectMetadata(
        param.key,
      );

      const contentType: string | undefined = metadata.ContentType;
      const contentLength: number | undefined = metadata.ContentLength;

      if (!contentLength) {
        error.push('Invalid object length');
        return error;
      }

      if (!contentType) {
        error.push('Invalid object content type');
        return error;
      }

      const isContentTypeValid: boolean =
        param.allowedContentType.includes(contentType);
      const isFileSizeValid: boolean =
        contentLength <= param.maxFileSizeInMegaBytes * 1024 * 1024;

      if (!isContentTypeValid) {
        error.push(
          `Invalid content type. Allowed types: ${param.allowedContentType.join(', ')}`,
        );
      }

      if (!isFileSizeValid) {
        error.push(
          `File size exceeds the maximum limit of ${param.maxFileSizeInMegaBytes} MB`,
        );
      }

      if (error.length > 0) {
        return error;
      }
      return true;
    } catch (error: unknown) {
      if (
        error instanceof NotFound ||
        (error instanceof S3ServiceException &&
          error.$metadata?.httpStatusCode === 404)
      ) {
        throw new NotFoundException('Object not found');
      }

      throw error;
    }
  }

  async processObject(param: ProcessObjectParam): Promise<void> {
    try {
      await this.copyObject({
        sourceKey: param.oldKey,
        destinationKey: param.newKey,
      });

      await this.deleteObject(param.oldKey);
    } catch (error: unknown) {
      if (
        error instanceof NotFound ||
        (error instanceof S3ServiceException &&
          error.$metadata?.httpStatusCode === 404)
      ) {
        throw new NotFoundException('Object not found');
      }

      throw error;
    }
  }
}
