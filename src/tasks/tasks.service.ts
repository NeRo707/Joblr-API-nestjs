import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Task } from './entities/task.entity';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';

@Injectable()
export class TasksService {
  constructor(private prisma: PrismaService) {}

  // Get all tasks
  async findAll(): Promise<Task[]> {
    return this.prisma.task.findMany({
      include: {
        user: true,
      },
    });
  }

  // Get one task by ID
  async findOne(id: number): Promise<Task> {
    const task = await this.prisma.task.findUnique({
      where: { id },
      include: {
        user: true,
      },
    });
    if (!task) {
      throw new NotFoundException(`Task with ID ${id} not found`);
    }
    return task;
  }

  // Get tasks by user ID
  async findByUserId(userId: number): Promise<Task[]> {
    return this.prisma.task.findMany({
      where: { userId },
      include: {
        user: true,
      },
    });
  }

  // Create new task
  async create(createTaskDto: CreateTaskDto): Promise<Task> {
    // Check if user exists
    const user = await this.prisma.user.findUnique({
      where: { id: createTaskDto.userId },
    });
    if (!user) {
      throw new NotFoundException(`User with ID ${createTaskDto.userId} not found`);
    }

    return this.prisma.task.create({
      data: {
        title: createTaskDto.title,
        description: createTaskDto.description || '',
        completed: false,
        userId: createTaskDto.userId,
      },
      include: {
        user: true,
      },
    });
  }

  // Update task
  async update(id: number, updateTaskDto: UpdateTaskDto): Promise<Task> {
    // Check if task exists
    await this.findOne(id);
    
    return this.prisma.task.update({
      where: { id },
      data: updateTaskDto,
      include: {
        user: true,
      },
    });
  }

  // Delete task
  async remove(id: number): Promise<void> {
    // Check if task exists
    await this.findOne(id);
    
    await this.prisma.task.delete({
      where: { id },
    });
  }
}