import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { ApplyDto } from './dto/apply.dto';
import { UpdateStatusDto } from './dto/update-status.dto';

@Injectable()
export class ApplicationsService {
  constructor(private prisma: PrismaService) {}

  async apply(jobId: number, userId: number, dto: ApplyDto) {
    const job = await this.prisma.job.findUnique({ where: { id: jobId } });
    if (!job) throw new NotFoundException('Job not found');
    if (job.closed)
      throw new BadRequestException('Cannot apply to a closed job');

    const existing = await this.prisma.application.findFirst({
      where: { jobId, userId },
    });
    if (existing)
      throw new ConflictException('You have already applied to this job');

    const application = await this.prisma.application.create({
      data: {
        jobId,
        userId,
        coverNote: dto.coverNote || '',
      },
      include: { job: { select: { id: true, title: true } } },
    });

    return { data: application, message: 'Application submitted' };
  }

  async findMine(userId: number) {
    const apps = await this.prisma.application.findMany({
      where: { userId },
      include: {
        job: { include: { company: { select: { id: true, name: true } } } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return { data: apps };
  }

  async findByJob(jobId: number, userId: number) {
    const job = await this.prisma.job.findUnique({
      include: { company: true },
      where: { id: jobId },
    });
    if (!job) throw new NotFoundException('Job not found');
    if (job.company.userId !== userId)
      throw new ForbiddenException('Not owner of this job');

    const apps = await this.prisma.application.findMany({
      where: { jobId },
      include: {
        user: { select: { id: true, name: true, email: true, profile: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return { data: apps };
  }

  async updateStatus(id: number, userId: number, dto: UpdateStatusDto) {
    const app = await this.prisma.application.findUnique({
      where: { id },
      include: { job: { include: { company: true } } },
    });
    if (!app) throw new NotFoundException('Application not found');
    if (app.job.company.userId !== userId)
      throw new ForbiddenException('Not owner of this job');

    const updated = await this.prisma.application.update({
      where: { id },
      data: { status: dto.status },
    });
    return { data: updated, message: 'Application status updated' };
  }
}
