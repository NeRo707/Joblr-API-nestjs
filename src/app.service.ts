import { Injectable } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';

@Injectable()
export class AppService {
  constructor(private prisma: PrismaService) {}

  getHello(): string {
    return 'Hello World!';
  }

  async getStats() {
    const [openJobs, companies, applications] = await this.prisma.$transaction([
      this.prisma.job.count({ where: { closed: false } }),
      this.prisma.company.count(),
      this.prisma.application.count(),
    ]);
    return { openJobs, companies, applications };
  }
}
