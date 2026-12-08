import {
  CreateBucketCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly s3: S3Client;
  private readonly bucket: string;
  private readonly endpoint: string;
  private bucketReady = false;

  constructor(private readonly configService: ConfigService) {
    this.endpoint =
      this.configService.get<string>('S3_ENDPOINT') || 'http://localhost:9000';
    this.bucket =
      this.configService.get<string>('S3_BUCKET') || 'job-tracker-docs';

    this.s3 = new S3Client({
      region: this.configService.get<string>('S3_REGION') || 'us-east-1',
      endpoint: this.endpoint,
      forcePathStyle: true, // Required for MinIO
      credentials: {
        accessKeyId:
          this.configService.get<string>('S3_ACCESS_KEY') || 'minioadmin',
        secretAccessKey:
          this.configService.get<string>('S3_SECRET_KEY') || 'minioadmin',
      },
    });
  }

  private async ensureBucket() {
    if (this.bucketReady) return;
    try {
      await this.s3.send(new HeadBucketCommand({ Bucket: this.bucket }));
      this.bucketReady = true;
    } catch {
      await this.s3.send(new CreateBucketCommand({ Bucket: this.bucket }));
      this.bucketReady = true;
      this.logger.log(`Created MinIO/S3 bucket "${this.bucket}"`);
    }
  }

  async uploadFile(
    key: string,
    body: Buffer,
    contentType: string,
  ): Promise<string> {
    await this.ensureBucket();
    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
      }),
    );

    const base = this.endpoint.replace(/\/$/, '');
    return `${base}/${this.bucket}/${key}`;
  }

  async getPresignedDownloadUrl(
    key: string,
    expiresInSeconds = 3600,
  ): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
    });
    return getSignedUrl(this.s3, command, { expiresIn: expiresInSeconds });
  }

  async deleteFile(key: string): Promise<void> {
    try {
      await this.s3.send(
        new DeleteObjectCommand({
          Bucket: this.bucket,
          Key: key,
        }),
      );
    } catch (err) {
      this.logger.warn(
        `Could not delete S3 object "${key}": ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }
}
