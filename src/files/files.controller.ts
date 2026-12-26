import { Controller, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { Staff } from '../common/decorators/roles.decorator.js';
import { FilesService } from './files.service.js';

@ApiTags('Fayllar')
@ApiBearerAuth()
@Staff()
@Controller('files')
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  /** Savol yoki yechim rasmi: PNG, JPEG, WebP */
  @Post()
  @ApiConsumes('multipart/form-data')
  @ApiBody({ schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } } })
  @UseInterceptors(FileInterceptor('file'))
  upload(@UploadedFile() file?: Express.Multer.File) {
    return this.filesService.uploadImage(file);
  }
}
