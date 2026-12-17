import {Logger} from '@nestjs/common';
import {ConfigService} from '@nestjs/config';
import {NestFactory} from '@nestjs/core';
import {NestExpressApplication} from '@nestjs/platform-express';
import {setDefaultAutoSelectFamilyAttemptTimeout} from 'node:net';
import {AppConfig, SystemLogger, traceRequests} from '@pd/api-core';
import {AppModule} from './app.module';

/**
 * How long Node waits for one address of a host before it tries the next (IPv4, then IPv6). Its
 * 250 ms is too short here: a far service (WakaTime, 160 ms away) fails with ETIMEDOUT as soon as
 * one packet is lost, because the system repeats it only after a second.
 */
const CONNECT_ATTEMPT_TIMEOUT_MS = 2_000;

async function bootstrap() {
  setDefaultAutoSelectFamilyAttemptTimeout(CONNECT_ATTEMPT_TIMEOUT_MS);
  // Errors and warnings also go to the system log (Settings → System).
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: new SystemLogger(),
  });
  // The AI chat sends its whole history, and it may include the text of attached files.
  app.useBodyParser('json', {limit: '5mb'});
  // First: an id for every request, carried by its log lines (and counted for Settings → System).
  app.use(traceRequests);
  app.setGlobalPrefix('api');
  // Behind Caddy (a private address): the client's address comes from X-Forwarded-For, and
  // `request.secure` from X-Forwarded-Proto — the sign-in throttle and the cookie need both.
  app.set('trust proxy', 'loopback, linklocal, uniquelocal');
  // The Android app serves its interface itself, at https://localhost (apps/mobile), and calls
  // the API from there. Only with the access token in a header: no cookies cross over, so
  // another page at that address gets nothing without the token.
  app.enableCors({
    origin: ['https://localhost'],
    credentials: false,
    maxAge: 86_400,
  });
  app.enableShutdownHooks();

  const port = app.get<AppConfig>(ConfigService).get('API_PORT', {infer: true});
  await app.listen(port);
  Logger.log(`API is running on http://localhost:${port}/api`);
}

void bootstrap();
