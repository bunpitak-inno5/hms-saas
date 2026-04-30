import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { Response } from 'express';
import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

export const APP_VERSION_HEADER = 'X-App-Version';

function getAppVersion(): string {
  const tryPaths = [
    join(process.cwd(), 'apps', 'api', 'package.json'),
    join(process.cwd(), 'package.json'),
  ];
  for (const p of tryPaths) {
    if (existsSync(p)) {
      try {
        const pkg = JSON.parse(readFileSync(p, 'utf-8'));
        return pkg.version ?? '0.0.0';
      } catch {
        // ignore
      }
    }
  }
  return '0.0.0';
}

const appVersion = getAppVersion();

@Injectable()
export class VersionHeaderInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const res = context.switchToHttp().getResponse<Response>();
    res.setHeader(APP_VERSION_HEADER, appVersion);
    return next.handle();
  }
}
