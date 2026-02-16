import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { AuthService } from '@/auth/auth.service';
import { PrismaService } from '@/prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';

describe('AuthService', () => {
  let service: AuthService;

  const mockPrisma: any = {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
    refreshToken: {
      create: jest.fn(),
      findUnique: jest.fn(),
      delete: jest.fn(),
      deleteMany: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  const mockJwtService: any = {
    signAsync: jest.fn(),
    sign: jest.fn(),
    verify: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: JwtService, useValue: mockJwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  it('register throws ConflictException when user exists', async () => {
    mockPrisma.user.findUnique.mockResolvedValue({ id: 1, email: 'a@b' });

    await expect(
      service.register({ name: 'x', email: 'a@b', password: 'p' }, {
        cookie: jest.fn().mockReturnThis(),
        status: jest.fn().mockReturnThis(),
        send: jest.fn().mockReturnThis(),
        json: jest.fn().mockReturnThis(),
      } as any),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('register successfully creates user and sets cookies', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);
    jest.spyOn(bcrypt, 'hash').mockResolvedValue('hashed-password' as never);

    const createdUser = {
      id: 10,
      name: 'Name',
      email: 'n@e',
      createdAt: new Date(),
    };
    mockPrisma.user.create.mockResolvedValue(createdUser);

    // jwt returns access and refresh tokens
    mockJwtService.signAsync.mockResolvedValueOnce('access-token');
    mockJwtService.signAsync.mockResolvedValueOnce('refresh-token');

    // prisma.refreshToken.create resolves
    mockPrisma.refreshToken.create.mockResolvedValue({
      token: 'refresh-token',
    });

    const res: any = { cookie: jest.fn() };

    const result = await service.register(
      { name: 'Name', email: 'n@e', password: 'p' } as any,
      res,
    );

    expect(result).toEqual({ user: createdUser });
    expect(res.cookie).toHaveBeenCalledTimes(2);
    expect(mockPrisma.refreshToken.create).toHaveBeenCalled();
  });

  it('validateUser throws Unauthorized when not found', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);
    await expect(service.validateUser(999)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
