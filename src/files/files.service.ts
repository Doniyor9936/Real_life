import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { MESSAGES } from '../common/constants/messages.constants.js';
import { StorageService } from './storage/storage.service.js';
import { detectImageType } from './utils/image-type.util.js';

@Injectable()
export class FilesService {
  constructor(private readonly storage: StorageService) {}

  async uploadImage(file?: Express.Multer.File): Promise<{ url: string }> {
    const type = file && detectImageType(file.buffer);
    if (!type) throw new BadRequestException(MESSAGES.IMAGE_REQUIRED);
    return { url: await this.storage.save(`${randomUUID()}.${type.extension}`, file.buffer, type.mime) };
  }
}
