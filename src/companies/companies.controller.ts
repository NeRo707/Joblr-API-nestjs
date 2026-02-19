import {
  Body,
  Controller,
  Post,
  UseGuards,
  Param,
  Get,
  Patch,
  Delete,
  ParseIntPipe,
} from '@nestjs/common';
import { CompaniesService } from './companies.service';
import { CreateCompanyDto } from './dto/create-company.dto';
import { UpdateCompanyDto } from './dto/update-company.dto';
import { JwtGuard } from '@/auth/jwt/jwt.guard';
import { RolesGuard } from '@/auth/guards/roles.guard';
import { Roles } from '@/auth/decorators/roles.decorator';
import { CurrentUser } from '@/auth/decorators/current-user.decorator';
import { Role } from '@prisma/client';
@Controller('companies')
export class CompaniesController {
  constructor(private readonly companiesService: CompaniesService) {}

  @Post()
  @UseGuards(JwtGuard, RolesGuard)
  @Roles(Role.EMPLOYER)
  async create(
    @CurrentUser('id') userId: number,
    @Body() dto: CreateCompanyDto,
  ) {
    const company = await this.companiesService.create(userId, dto);
    return { data: company, message: 'Company created' };
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number) {
    const company = await this.companiesService.findOne(id);
    return { data: company };
  }

  @Patch(':id')
  @UseGuards(JwtGuard, RolesGuard)
  @Roles(Role.EMPLOYER)
  async update(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser('id') userId: number,
    @Body() dto: UpdateCompanyDto,
  ) {
    const updated = await this.companiesService.update(id, userId, dto);
    return { data: updated, message: 'Company updated' };
  }

  @Delete(':id')
  @UseGuards(JwtGuard, RolesGuard)
  @Roles(Role.EMPLOYER)
  async remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser('id') userId: number,
  ) {
    const result = await this.companiesService.remove(id, userId);
    return { data: null, message: result.message };
  }
}
