import 'reflect-metadata';
import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module.js';
import { API_PREFIX, SWAGGER_PATH, UPLOADS_ROUTE } from './common/constants/app.constants.js';
import { appConfig, storageConfig } from './config/configuration.js';

const app = await NestFactory.create<NestExpressApplication>(AppModule);
const config = app.get<ConfigType<typeof appConfig>>(appConfig.KEY);
const storage = app.get<ConfigType<typeof storageConfig>>(storageConfig.KEY);

app.set('trust proxy', config.trustProxy);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.enableCors({ origin: config.corsOrigins });
app.setGlobalPrefix(API_PREFIX);
app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
app.useStaticAssets(storage.localDir, { prefix: `${UPLOADS_ROUTE}/`, index: false });
app.enableShutdownHooks();

if (!config.production) {
  const document = new DocumentBuilder().setTitle('Onlayn test platformasi API').setVersion('1.0').addBearerAuth().build();
  SwaggerModule.setup(SWAGGER_PATH, app, SwaggerModule.createDocument(app, document));
}

await app.listen(config.port);
new Logger('Bootstrap').log(`Loyiha ishga tushdi: http://localhost:${config.port}`);
