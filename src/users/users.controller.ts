import {
  Controller,
  Get,
  Body,
  Patch,
  Param,
  Delete,
  ParseIntPipe,
  UseGuards,
  Post,
} from '@nestjs/common';
import { UsersService } from '@/users/users.service';
import { UpdateUserDto } from '@/users/dto/update-user.dto';
import { JwtGuard } from '@/auth/jwt/jwt.guard';
import { Roles } from '@/auth/decorators/roles.decorator';
import { RolesGuard } from '@/auth/guards/roles.guard';
import { CurrentUser } from '@/auth/decorators/current-user.decorator';
import { Role } from '@prisma/client';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Controller('users')
@UseGuards(JwtGuard, RolesGuard) // Protect all user endpoints
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @Roles(Role.ADMIN)
  findAll() {
    return this.usersService.findAll();
  }

  @Get('me')
  findMe(@CurrentUser('id') id: number) {
    return this.usersService.findOne(id);
  }

  @Post()
  @Roles(Role.ADMIN)
  create(@Body() createUserDto: UpdateUserDto) {
    return this.usersService.create(createUserDto);
  }

  @Patch('me')
  async updateMe(
    @CurrentUser('id') id: number,
    @Body() updateUserDto: UpdateUserDto,
  ) {
    const updated = await this.usersService.update(id, updateUserDto);
    return updated;
  }

  @Patch('me/profile')
  @UseGuards(JwtGuard, RolesGuard)
  @Roles(Role.CANDIDATE)
  async updateProfile(
    @CurrentUser('id') id: number,
    @Body() updateProfileDto: UpdateProfileDto,
  ) {
    const updated = await this.usersService.updateProfile(id, updateProfileDto);
    return { data: updated, message: 'Profile updated' };
  }

  @Delete('me')
  async deleteMe(@CurrentUser('id') id: number) {
    await this.usersService.remove(id);
    return { message: `User ${id} deleted successfully` };
  }

  // Admin: update any user by ID
  @Patch(':id')
  @Roles(Role.ADMIN)
  async updateById(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateUserDto: UpdateUserDto,
  ) {
    const updated = await this.usersService.update(id, updateUserDto);
    return updated;
  }

  @Delete(':id')
  @Roles('ADMIN') // Only admins can delete users
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.usersService.remove(id);
    return { message: `User ${id} deleted successfully` };
  }
}
