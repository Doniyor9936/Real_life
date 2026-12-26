import { Module } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { MulterModule } from '@nestjs/platform-express';
import { appConfig, storageConfig } from '../config/configuration.js';
import { FilesController } from './files.controller.js';
import { FilesService } from './files.service.js';
import { LocalStorageService } from './storage/local-storage.service.js';
import { S3StorageService } from './storage/s3-storage.service.js';
import { StorageService } from './storage/storage.service.js';

@Module({
  imports: [
    MulterModule.registerAsync({
      inject: [storageConfig.KEY],
      useFactory: (config: ConfigType<typeof storageConfig>) => ({ limits: { fileSize: config.maxBytes, files: 1 } }),
    }),
  ],
  controllers: [FilesController],
  providers: [
    FilesService,
    {
      provide: StorageService,
      inject: [storageConfig.KEY, appConfig.KEY],
      useFactory: (storage: ConfigType<typeof storageConfig>, app: ConfigType<typeof appConfig>) =>
        storage.s3 ? new S3StorageService(storage.s3) : new LocalStorageService(storage.localDir, app.publicUrl),
    },
  ],
})
export class FilesModule {}
