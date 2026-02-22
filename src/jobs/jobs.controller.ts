import {
  Controller,
  Get,
  Query,
  Param,
  ParseIntPipe,
  Post,
  Body,
  UseGuards,
  Patch,
  Delete,
} from '@nestjs/common';
import { JobsService } from './jobs.service';
import { CreateJobDto } from './dto/create-job.dto';
import { UpdateJobDto } from './dto/update-job.dto';
import { JwtGuard } from '@/auth/jwt/jwt.guard';
import { RolesGuard } from '@/auth/guards/roles.guard';
import { Roles } from '@/auth/decorators/roles.decorator';
import { CurrentUser } from '@/auth/decorators/current-user.decorator';
import { Role } from '@prisma/client';
@Controller('jobs')
export class JobsController {
  constructor(private readonly jobsService: JobsService) {}

  @Get()
  async findAll(
    @Query('type') type?: string,
    @Query('tags') tags?: string,
    @Query('location') location?: string,
    @Query('search') search?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    const res = await this.jobsService.findAll({
      type,
      tags,
      location,
      search,
      page,
      limit,
    });
    return res;
  }

  @Get('tags')
  async getTags() {
    return this.jobsService.getAvailableTags();
  }

  @Get('mine')
  @UseGuards(JwtGuard, RolesGuard)
  @Roles(Role.EMPLOYER)
  findMine(@CurrentUser('id') userId: number) {
    return this.jobsService.findByCompanyOwner(userId);
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.jobsService.findOne(id);
  }

  @Post()
  @UseGuards(JwtGuard, RolesGuard)
  @Roles(Role.EMPLOYER)
  async create(@CurrentUser('id') userId: number, @Body() dto: CreateJobDto) {
    return this.jobsService.create(userId, dto);
  }

  @Patch(':id')
  @UseGuards(JwtGuard, RolesGuard)
  @Roles(Role.EMPLOYER)
  async update(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser('id') userId: number,
    @Body() dto: UpdateJobDto,
  ) {
    return this.jobsService.update(id, userId, dto);
  }

  @Patch(':id/close')
  @UseGuards(JwtGuard, RolesGuard)
  @Roles(Role.EMPLOYER)
  async close(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser('id') userId: number,
  ) {
    return this.jobsService.close(id, userId);
  }

  @Delete(':id')
  @UseGuards(JwtGuard, RolesGuard)
  @Roles(Role.EMPLOYER)
  async remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser('id') userId: number,
  ) {
    return this.jobsService.remove(id, userId);
  }
}
