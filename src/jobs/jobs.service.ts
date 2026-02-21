import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { CreateJobDto } from './dto/create-job.dto';
import { UpdateJobDto } from './dto/update-job.dto';

@Injectable()
export class JobsService {
  constructor(private prisma: PrismaService) {}

  // Public listing with filters and pagination
  async findAll(query: {
    type?: string;
    tags?: string;
    location?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Number(query.limit) || 10);
    const skip = (page - 1) * limit;

    const where: any = { closed: false };

    if (query.type) where.type = query.type.toUpperCase();

    if (query.location)
      where.location = { contains: query.location, mode: 'insensitive' };

    if (query.search)
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
      ];

    if (query.tags) {
      const tags = query.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      if (tags.length) where.tags = { hasEvery: tags };
    }

    const [total, jobs] = await this.prisma.$transaction([
      this.prisma.job.count({ where }),
      this.prisma.job.findMany({
        where,
        include: {
          company: { select: { id: true, name: true, logoUrl: true } },
        },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const totalPages = Math.ceil(total / limit) || 1;

    return {
      jobs,
      meta: { total, page, limit, totalPages },
    };
  }

  async getAvailableTags() {
    const tags = await this.prisma.job.findMany({
      where: { closed: false },
      select: { tags: true },
    });
    const uniqueTags = new Set<string>();
    tags.forEach((job) => job.tags.forEach((tag) => uniqueTags.add(tag)));
    return Array.from(uniqueTags);
  }

  async findOne(id: number) {
    const job = await this.prisma.job.findUnique({
      where: { id },
      include: {
        company: {
          select: { id: true, name: true, website: true, logoUrl: true },
        },
      },
    });
    if (!job) throw new NotFoundException('Job not found');
    return { job };
  }

  async create(userId: number, dto: CreateJobDto) {
    // Employer must have a company
    const company = await this.prisma.company.findUnique({ where: { userId } });
    if (!company)
      throw new ForbiddenException('Employer must create a company first');

    const job = await this.prisma.job.create({
      data: {
        companyId: company.id,
        title: dto.title,
        description: dto.description || '',
        location: dto.location,
        type: dto.type,
        salary: dto.salary,
        tags: dto.tags || [],
      },
      include: { company: { select: { id: true, name: true } } },
    });

    return { job, message: 'Job created' };
  }

  async update(id: number, userId: number, dto: UpdateJobDto) {
    const job = await this.prisma.job.findUnique({
      where: { id },
      include: { company: true },
    });
    if (!job) throw new NotFoundException('Job not found');
    if (job.company.userId !== userId)
      throw new ForbiddenException('Not owner');

    const updated = await this.prisma.job.update({ where: { id }, data: dto });
    return { updated, message: 'Job updated' };
  }

  async close(id: number, userId: number) {
    const job = await this.prisma.job.findUnique({
      where: { id },
      include: { company: true },
    });
    if (!job) throw new NotFoundException('Job not found');
    if (job.company.userId !== userId)
      throw new ForbiddenException('Not owner');
    if (job.closed) throw new BadRequestException('Job already closed');

    const updated = await this.prisma.job.update({
      where: { id },
      data: { closed: true },
    });
    return { updated, message: 'Job closed' };
  }

  async remove(id: number, userId: number) {
    const job = await this.prisma.job.findUnique({
      where: { id },
      include: { company: true },
    });
    if (!job) throw new NotFoundException('Job not found');
    if (job.company.userId !== userId)
      throw new ForbiddenException('Not owner');

    await this.prisma.job.delete({ where: { id } });
    return { message: 'Job deleted' };
  }

  async findByCompanyOwner(userId: number) {
    const company = await this.prisma.company.findUnique({ where: { userId } });
    if (!company) return [];

    const jobs = await this.prisma.job.findMany({
      where: { companyId: company.id },
      orderBy: { createdAt: 'desc' },
    });

    return { jobs };
  }
}
