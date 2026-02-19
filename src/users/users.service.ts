import { PrismaService } from '@/prisma/prisma.service';
import { UpdateUserDto } from '@/users/dto/update-user.dto';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { User } from '@prisma/client';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  // Get all users
  async findAll(): Promise<Omit<User, 'password'>[]> {
    return this.prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
        profile: {
          select: {
            id: true,
            bio: true,
            resumeUrl: true,
            location: true,
            skills: true,
          },
        },
        company: {
          select: {
            id: true,
            name: true,
            website: true,
            location: true,
          },
        },
      },
      where: { role: 'CANDIDATE' }, // Only return candidate users
    });
  }

  // Get one user by ID
  async findOne(id: number): Promise<Omit<User, 'password'>> {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
        profile: {
          select: {
            id: true,
            bio: true,
            resumeUrl: true,
            location: true,
            skills: true,
            createdAt: true,
            updatedAt: true,
          },
        },
        company: {
          select: {
            id: true,
            name: true,
            description: true,
            website: true,
            location: true,
            logoUrl: true,
            createdAt: true,
            updatedAt: true,
          },
        },
      },
    });
    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }
    return user;
  }

  async create(createUserDto: UpdateUserDto): Promise<User> {
    //check if email already exists
    const existingUser = await this.prisma.user.findUnique({
      where: { email: createUserDto.email },
    });
    if (existingUser) {
      throw new ConflictException(
        `Email ${createUserDto.email} is already taken`,
      );
    }

    const newUser = await this.prisma.user.create({
      data: {
        name: createUserDto.name,
        email: createUserDto.email,
        password: createUserDto.password,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        password: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    return newUser;
  }

  // Update user (name/email only)
  async update(
    id: number,
    updateUserDto: UpdateUserDto,
  ): Promise<Omit<User, 'password'>> {
    // Check if user exists
    if (!(await this.findOne(id)))
      throw new NotFoundException(`User with ID ${id} not found`);

    if (updateUserDto.email) {
      // Check if email is taken by another user
      const existingUser = await this.prisma.user.findUnique({
        where: { email: updateUserDto.email },
      });
      if (existingUser && existingUser.id !== id) {
        throw new NotFoundException(
          `Email ${updateUserDto.email} is already taken`,
        );
      }
    }

    return await this.prisma.user.update({
      where: { id },
      data: updateUserDto,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  // Update or create candidate profile
  async updateProfile(userId: number, dto: any) {
    // Ensure user exists
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException(`User with ID ${userId} not found`);

    const profile = await this.prisma.profile.upsert({
      where: { userId },
      create: {
        userId,
        bio: dto.bio || '',
        resumeUrl: dto.resumeUrl,
        location: dto.location,
        skills: dto.skills || [],
      },
      update: {
        bio: dto.bio ?? undefined,
        resumeUrl: dto.resumeUrl ?? undefined,
        location: dto.location ?? undefined,
        skills: dto.skills ?? undefined,
      },
    });

    return profile;
  }

  // Delete user
  async remove(id: number): Promise<void> {
    // Check if user exists
    if (!(await this.findOne(id)))
      throw new NotFoundException(`User with ID ${id} not found`);

    // This will cascade delete related records (profile/company/applications/refresh tokens)
    await this.prisma.user.delete({
      where: { id },
    });
  }
}
