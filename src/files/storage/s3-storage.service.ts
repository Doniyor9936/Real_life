import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { ConfigType } from '@nestjs/config';
import { storageConfig } from '../../config/configuration.js';
import { StorageService } from './storage.service.js';

type S3Options = NonNullable<ConfigType<typeof storageConfig>['s3']>;

export class S3StorageService extends StorageService {
  private readonly client: S3Client;

  constructor(private readonly options: S3Options) {
    super();
    const { region, endpoint, accessKey, secretKey } = options;
    this.client = new S3Client({
      region,
      endpoint,
      forcePathStyle: !!endpoint,
      credentials: accessKey && secretKey ? { accessKeyId: accessKey, secretAccessKey: secretKey } : undefined,
    });
  }

  async save(key: string, body: Buffer, contentType: string): Promise<string> {
    await this.client.send(new PutObjectCommand({ Bucket: this.options.bucket, Key: key, Body: body, ContentType: contentType }));
    return `${this.options.publicUrl}/${key}`;
  }
}
