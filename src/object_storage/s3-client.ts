import { S3Client } from '@aws-sdk/client-s3';

const region: string | undefined = process.env.AWS_REGION;
const accessKeyId: string | undefined = process.env.AWS_ACCESS_KEY_ID;
const secretAccessKey: string | undefined = process.env.AWS_SECRET_ACCESS_KEY;

if (!region || !accessKeyId || !secretAccessKey) {
  throw new Error(
    'AWS credentials or region are not set in environment variables',
  );
}

const s3Client: S3Client = new S3Client({
  region: region,
  credentials: {
    accessKeyId: accessKeyId,
    secretAccessKey: secretAccessKey,
  },
});

export default s3Client;
