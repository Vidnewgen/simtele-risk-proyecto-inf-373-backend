import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { DomainValidationError, NotFoundError } from '../../domain/errors/domain.errors';

@Injectable()
export class HttpLoggerInterceptor implements NestInterceptor {
    private readonly log = new Logger('HTTP');

    intercept(ctx: ExecutionContext, next: CallHandler): Observable<any> {
        const http = ctx.switchToHttp();
        const req = http.getRequest();
        const t0 = Date.now();
        const body = req.method === 'POST' ? ` body=${JSON.stringify(req.body).slice(0, 300)}` : '';
        const line = (status: number) => `${req.method} ${req.originalUrl} → ${status} (${Date.now() - t0} ms)${body}`;

        return next.handle().pipe(
            tap({
                next: () => this.log.log(line(http.getResponse().statusCode)),
                error: (e) => {
                    const status =
                        e instanceof NotFoundError ? 404 : e instanceof DomainValidationError ? 400 : e?.status ?? 500;
                    this.log.warn(`${line(status)} :: ${e?.message ?? e}`);
                },
            }),
        );
    }
}