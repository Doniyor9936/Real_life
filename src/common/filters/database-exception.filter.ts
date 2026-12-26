import { ArgumentsHost, Catch, ConflictException } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { QueryFailedError } from 'typeorm';
import { PG_ERROR } from '../constants/app.constants.js';
import { MESSAGES } from '../constants/messages.constants.js';

@Catch(QueryFailedError)
export class DatabaseExceptionFilter extends BaseExceptionFilter {
  catch(error: QueryFailedError, host: ArgumentsHost) {
    const code = (error.driverError as { code?: string } | undefined)?.code;
    if (code === PG_ERROR.UNIQUE_VIOLATION) return super.catch(new ConflictException(MESSAGES.DUPLICATE), host);
    if (code === PG_ERROR.FOREIGN_KEY_VIOLATION) return super.catch(new ConflictException(MESSAGES.RELATION_CONFLICT), host);
    super.catch(error, host);
  }
}
