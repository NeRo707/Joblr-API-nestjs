import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { CreateCompanyDto } from './dto/create-company.dto';
import { UpdateCompanyDto } from './dto/update-company.dto';

@Injectable()
export class CompaniesService {
  constructor(private prisma: PrismaService) {}

  async create(userId: number, dto: CreateCompanyDto) {
    // ensure user doesn't already have a company
    const existing = await this.prisma.company.findUnique({
      where: { userId },
    });
    if (existing) {
      throw new ForbiddenException('User already has a company');
    }

    const company = await this.prisma.company.create({
      data: {
        userId,
        name: dto.name,
        description: dto.description || '',
        website: dto.website,
        location: dto.location,
        logoUrl: dto.logoUrl,
      },
    });

    return company;
  }

  async findOne(id: number) {
    const company = await this.prisma.company.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true } },
        jobs: {
          where: { closed: false },
        },
      },
    });

    if (!company) throw new NotFoundException('Company not found');
    return company;
  }

  async update(id: number, userId: number, dto: UpdateCompanyDto) {
    const company = await this.prisma.company.findUnique({ where: { id } });
    if (!company) throw new NotFoundException('Company not found');
    if (company.userId !== userId) throw new ForbiddenException('Not owner');

    const updated = await this.prisma.company.update({
      where: { id },
      data: dto,
    });

    return updated;
  }

  async remove(id: number, userId: number) {
    const company = await this.prisma.company.findUnique({ where: { id } });
    if (!company) throw new NotFoundException('Company not found');
    if (company.userId !== userId) throw new ForbiddenException('Not owner');

    await this.prisma.company.delete({ where: { id } });
    return { message: 'Company deleted' };
  }
}
