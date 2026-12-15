import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { createPresignedPost } from '@aws-sdk/s3-presigned-post';
import {
  CopyObjectParam,
  GetObjectMetadataReturn,
  GetPreSignedUploadUrlParam,
  GetPreSignedUploadUrlReturn,
  isObjectValidParam,
  ObjectStorageInterface,
} from './object.storage.port';
import s3Client from './s3-client';
import {
  CopyObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  NotFound,
  S3ServiceException,
} from '@aws-sdk/client-s3';
import { HeadObjectCommand } from '@aws-sdk/client-s3';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ContentTypeEnum, maxFileSizeInBytes } from '../enums/objectStorage';

const bucketName: string | undefined = process.env.AWS_BUCKET_NAME;

if (!bucketName) {
  throw new Error('AWS_BUCKET_NAME environment variable is not set');
}

export default class S3Service implements ObjectStorageInterface {
  async getPreSignedUploadUrl(
    param: GetPreSignedUploadUrlParam,
  ): Promise<GetPreSignedUploadUrlReturn> {
    const allowedContentTypes: string[] =
      param.allowedContentType ?? Object.values(ContentTypeEnum);
    if (
      !allowedContentTypes.includes(param.contentType) ||
      !Object.values(ContentTypeEnum).some(
        (contentType: ContentTypeEnum) => contentType === param.contentType,
      )
    ) {
      throw new BadRequestException(
        `Unsupported content type: ${param.contentType}`,
      );
    }

    const presignedPost: Awaited<ReturnType<typeof createPresignedPost>> =
      await createPresignedPost(s3Client, {
        Bucket: bucketName!,
        Key: param.key,
        Conditions: [
          ['content-length-range', 1, maxFileSizeInBytes],
          ['eq', '$Content-Type', param.contentType],
        ],
        Fields: { 'Content-Type': param.contentType },
        Expires: 900, // 15 minutes
      });

    return {
      uploadUrl: presignedPost.url,
      objectKey: `${param.key}`,
      fields: presignedPost.fields,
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

      const metadata: GetObjectMetadataReturn | null =
        await this.getObjectMetadata(param.key);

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

      const isFileSizeValid: boolean = contentLength <= maxFileSizeInBytes;

      if (!isContentTypeValid) {
        error.push(
          `Invalid content type. Allowed types: ${param.allowedContentType.join(', ')}. Object content type: ${contentType}`,
        );
      }

      if (!isFileSizeValid) {
        error.push(
          `Object size exceeds the maximum limit of ${maxFileSizeInBytes} bytes. Actual size: ${contentLength} bytes`,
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
}
