import { Injectable, NotFoundException, Inject } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { PrismaService } from '@/prisma/prisma.service';
import { Task } from '@/tasks/entities/task.entity';
import { CreateTaskDto } from '@/tasks/dto/create-task.dto';
import { UpdateTaskDto } from '@/tasks/dto/update-task.dto';

@Injectable()
export class TasksService {
  private readonly userSelect = {
    select: { id: true, name: true, email: true },
  };
  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {}

  // Get all tasks
  async findAll(): Promise<Task[]> {
    const cacheKey = 'tasks:all';

    // Try to get from cache
    const cached = await this.cacheManager.get<Task[]>(cacheKey);
    if (cached) {
      return cached;
    }

    // If not in cache, get from database
    const tasks = await this.prisma.task.findMany({
      include: {
        user: this.userSelect,
      },
    });

    // Store in cache (TTL: 5 minutes)
    await this.cacheManager.set(cacheKey, tasks, 300000);

    return tasks;
  }

  // Get one task by ID
  async findOne(id: number): Promise<Task> {
    const cacheKey = `task:${id}`;

    // Try to get from cache
    const cached = await this.cacheManager.get<Task>(cacheKey);
    if (cached) {
      return cached;
    }

    // If not in cache, get from database
    const task = await this.prisma.task.findUnique({
      where: { id },
      include: {
        user: this.userSelect,
      },
    });

    if (!task) {
      throw new NotFoundException(`Task with ID ${id} not found`);
    }

    // Store in cache (TTL: 5 minutes)
    await this.cacheManager.set(cacheKey, task, 300000);

    return task;
  }

  // Get tasks by user ID
  async findByUserId(userId: number): Promise<Task[]> {
    const cacheKey = `tasks:user:${userId}`;

    // Try to get from cache
    const cached = await this.cacheManager.get<Task[]>(cacheKey);
    if (cached) {
      return cached;
    }

    // If not in cache, get from database
    const tasks = await this.prisma.task.findMany({
      where: { userId },
      include: {
        user: this.userSelect,
      },
    });

    // Store in cache (TTL: 5 minutes)
    await this.cacheManager.set(cacheKey, tasks, 300000);

    return tasks;
  }

  // Create new task
  async create(createTaskDto: CreateTaskDto, userId: number): Promise<Task> {
    const task = await this.prisma.task.create({
      data: {
        title: createTaskDto.title,
        description: createTaskDto.description || '',
        completed: false,
        userId: userId,
      },
      include: {
        user: this.userSelect,
      },
    });

    // Invalidate relevant caches
    await this.invalidateTaskCaches(userId);

    return task;
  }

  // Update task
  async update(id: number, updateTaskDto: UpdateTaskDto): Promise<Task> {
    // Get task from database directly (not from cache) to ensure we have userId
    const existingTask = await this.prisma.task.findUnique({
      where: { id },
    });

    if (!existingTask) {
      throw new NotFoundException(`Task with ID ${id} not found`);
    }

    const task = await this.prisma.task.update({
      where: { id },
      data: updateTaskDto,
      include: {
        user: this.userSelect,
      },
    });

    // Invalidate relevant caches
    await this.invalidateTaskCaches(existingTask.userId, id);

    return task;
  }

  // Delete task
  async remove(id: number): Promise<void> {
    // Get task from database directly to get userId before deletion
    const task = await this.prisma.task.findUnique({
      where: { id },
    });

    if (!task) {
      throw new NotFoundException(`Task with ID ${id} not found`);
    }

    await this.prisma.task.delete({
      where: { id },
    });

    // Invalidate relevant caches
    await this.invalidateTaskCaches(task.userId, id);
  }

  // Cache the task
  async cacheTask(id: number) {
    const task = await this.prisma.task.findUnique({
      where: { id },
      include: {
        user: this.userSelect,
      },
    });

    if (task) {
      const cacheKey = `task:${id}`;
      await this.cacheManager.set(cacheKey, task, 300000); // TTL: 5 minutes
    }

    return task;
  }

  // Helper method to invalidate caches
  private async invalidateTaskCaches(
    userId: number,
    taskId?: number,
  ): Promise<void> {
    // Invalidate all tasks cache
    await this.cacheManager.del('tasks:all');

    // Invalidate user-specific tasks cache
    await this.cacheManager.del(`tasks:user:${userId}`);

    // Invalidate specific task cache if provided
    if (taskId) {
      await this.cacheManager.del(`task:${taskId}`);
    }
  }
}
