import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { UpdateUserDto } from '@/users/dto/update-user.dto';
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
        tasks: {
          select: {
            id: true,
            title: true,
            completed: true,
          },
        },
      },
      where: { role: 'USER' }, // Only return regular users, not admins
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
        tasks: {
          select: {
            id: true,
            title: true,
            description: true,
            completed: true,
            createdAt: true,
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
      throw new NotFoundException(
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

  // Delete user
  async remove(id: number): Promise<void> {
    // Check if user exists
    if (!(await this.findOne(id)))
      throw new NotFoundException(`User with ID ${id} not found`);

    // This will cascade delete all tasks and refresh tokens
    await this.prisma.user.delete({
      where: { id },
    });
  }
}
