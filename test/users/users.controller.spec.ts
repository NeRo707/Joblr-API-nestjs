import { UsersController } from '@/users/users.controller';
import { UsersService } from '@/users/users.service';
import { Test, TestingModule } from '@nestjs/testing';

describe('UsersController', () => {
  let controller: UsersController;

  const mockUsersService = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [{ provide: UsersService, useValue: mockUsersService }],
    }).compile();

    controller = module.get<UsersController>(UsersController);
  });

  afterEach(() => jest.resetAllMocks());

  it('findAll delegates to service', async () => {
    mockUsersService.findAll.mockResolvedValue([]);
    await controller.findAll();
    expect(mockUsersService.findAll).toHaveBeenCalled();
  });

  it('findOne delegates to service', async () => {
    mockUsersService.findOne.mockResolvedValue({ id: 1 });
    await controller.findOne(1);
    expect(mockUsersService.findOne).toHaveBeenCalledWith(1);
  });
});
