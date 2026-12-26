import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { UPLOADS_ROUTE } from '../../common/constants/app.constants.js';
import { StorageService } from './storage.service.js';

export class LocalStorageService extends StorageService {
  constructor(private readonly dir: string, private readonly publicUrl: string) {
    super();
  }

  async save(key: string, body: Buffer): Promise<string> {
    await mkdir(this.dir, { recursive: true });
    await writeFile(join(this.dir, key), body);
    return `${this.publicUrl}${UPLOADS_ROUTE}/${key}`;
  }
}
