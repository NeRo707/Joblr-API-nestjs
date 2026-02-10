import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class LoggerMiddleware implements NestMiddleware {
  private logger = new Logger('HTTP');

  use(req: Request, res: Response, next: NextFunction) {
    const { method, originalUrl, ip } = req;
    // const userAgent = req.get('user-agent') || '';

    // Log when request starts
    // this.logger.log(`📨 ${method} ${originalUrl} - ${ip} - ${userAgent}`);

    // Capture response time
    const start = Date.now();

    // Log when response finishes
    res.on('finish', () => {
      const { statusCode } = res;
      const responseTime = Date.now() - start;

      this.logger.log(
        `✅ ${method} ${originalUrl} ${statusCode} - ${responseTime}ms`,
      );
    });

    next();
  }
}
