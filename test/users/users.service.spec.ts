import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { UsersService } from '@/users/users.service';
import { PrismaService } from '@/prisma/prisma.service';

describe('UsersService', () => {
  let service: UsersService;

  const mockPrisma: any = {
    user: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  afterEach(() => jest.resetAllMocks());

  it('findAll returns users from prisma', async () => {
    const users = [{ id: 1, name: 'A' }];
    mockPrisma.user.findMany.mockResolvedValue(users);
    await expect(service.findAll()).resolves.toEqual(users);
  });

  it('findOne throws NotFoundException when not found', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);
    await expect(service.findOne(123)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('update calls prisma.update and returns user', async () => {
    const user = { id: 2, name: 'B' };
    mockPrisma.user.findUnique.mockResolvedValue(user);
    mockPrisma.user.update.mockResolvedValue(user);

    const dto: any = { name: 'B2' };
    await expect(service.update(2, dto)).resolves.toEqual(user);
    expect(mockPrisma.user.update).toHaveBeenCalledWith({
      where: { id: 2 },
      data: dto,
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
      },
    });
  });

  it('remove calls prisma.delete', async () => {
    const user = { id: 3 };
    mockPrisma.user.findUnique.mockResolvedValue(user);
    mockPrisma.user.delete.mockResolvedValue(user);

    await expect(service.remove(3)).resolves.toBeUndefined();
    expect(mockPrisma.user.delete).toHaveBeenCalledWith({ where: { id: 3 } });
  });
});
