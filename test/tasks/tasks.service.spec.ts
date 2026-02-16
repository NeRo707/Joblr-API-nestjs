import { Test, TestingModule } from '@nestjs/testing';
import { TasksService } from '../../src/tasks/tasks.service';
import { PrismaService } from '@/prisma/prisma.service';
import { CACHE_MANAGER } from '@nestjs/cache-manager';

describe('TasksService', () => {
  let service: TasksService;

  const mockPrisma: any = {
    task: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };

  const mockCache: any = {
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TasksService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: CACHE_MANAGER, useValue: mockCache },
      ],
    }).compile();

    service = module.get<TasksService>(TasksService);
  });

  afterEach(() => jest.resetAllMocks());

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('findAll returns cached tasks when present', async () => {
    const cached = [{ id: 1, title: 'cached' }];
    mockCache.get.mockResolvedValue(cached);

    const result = await service.findAll();
    expect(result).toBe(cached);
    expect(mockCache.get).toHaveBeenCalledWith('tasks:all');
  });

  it('findAll queries prisma and sets cache when not cached', async () => {
    mockCache.get.mockResolvedValue(null);
    const tasks = [{ id: 2, title: 'db' }];
    mockPrisma.task.findMany.mockResolvedValue(tasks);

    const result = await service.findAll();
    expect(result).toEqual(tasks);
    expect(mockPrisma.task.findMany).toHaveBeenCalled();
    expect(mockCache.set).toHaveBeenCalledWith('tasks:all', tasks, 300000);
  });

  it('findOne throws when not found', async () => {
    mockCache.get.mockResolvedValue(null);
    mockPrisma.task.findUnique.mockResolvedValue(null);
    await expect(service.findOne(999)).rejects.toThrow(/not found/i);
  });
});
