import {
  Controller,
  Post,
  Param,
  ParseIntPipe,
  UseGuards,
  Body,
  Get,
  Patch,
} from '@nestjs/common';
import { ApplicationsService } from './applications.service';
import { ApplyDto } from './dto/apply.dto';
import { UpdateStatusDto } from './dto/update-status.dto';
import { JwtGuard } from '@/auth/jwt/jwt.guard';
import { RolesGuard } from '@/auth/guards/roles.guard';
import { Roles } from '@/auth/decorators/roles.decorator';
import { CurrentUser } from '@/auth/decorators/current-user.decorator';
import { Role } from '@prisma/client';
@Controller()
export class ApplicationsController {
  constructor(private readonly applicationsService: ApplicationsService) {}

  // Candidate applies to a job
  @Post('jobs/:id/apply')
  @UseGuards(JwtGuard, RolesGuard)
  @Roles(Role.CANDIDATE)
  async apply(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser('id') userId: number,
    @Body() dto: ApplyDto,
  ) {
    return this.applicationsService.apply(id, userId, dto);
  }

  // Candidate: list own applications
  @Get('applications/me')
  @UseGuards(JwtGuard, RolesGuard)
  @Roles(Role.CANDIDATE)
  async myApplications(@CurrentUser('id') userId: number) {
    return this.applicationsService.findMine(userId);
  }

  // Employer: list applications for a job they own
  @Get('jobs/:id/applications')
  @UseGuards(JwtGuard, RolesGuard)
  @Roles(Role.EMPLOYER)
  async listByJob(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser('id') userId: number,
  ) {
    return this.applicationsService.findByJob(id, userId);
  }

  // Employer: update status
  @Patch('applications/:id/status')
  @UseGuards(JwtGuard, RolesGuard)
  @Roles(Role.EMPLOYER)
  async updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser('id') userId: number,
    @Body() dto: UpdateStatusDto,
  ) {
    return this.applicationsService.updateStatus(id, userId, dto);
  }
}
