import { TasksController } from '@/tasks/tasks.controller';
import { TasksService } from '@/tasks/tasks.service';
import { Test, TestingModule } from '@nestjs/testing';

describe('TasksController', () => {
  let controller: TasksController;

  const mockTasksService = {
    create: jest.fn(),
    findByUserId: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TasksController],
      providers: [{ provide: TasksService, useValue: mockTasksService }],
    }).compile();

    controller = module.get<TasksController>(TasksController);
  });

  afterEach(() => jest.resetAllMocks());

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('create delegates to service with userId', async () => {
    const dto = { title: 't' } as any;
    await controller.create(dto, 5 as any);
    expect(mockTasksService.create).toHaveBeenCalledWith(dto, 5);
  });

  it('findAll delegates to service with userId', async () => {
    await controller.findAll(7 as any);
    expect(mockTasksService.findByUserId).toHaveBeenCalledWith(7);
  });
});
