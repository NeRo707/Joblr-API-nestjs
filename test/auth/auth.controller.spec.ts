import { AuthController } from '@/auth/auth.controller';
import { AuthService } from '@/auth/auth.service';
import { Test, TestingModule } from '@nestjs/testing';

describe('AuthController', () => {
  let controller: AuthController;

  const mockAuthService = {
    register: jest.fn(),
    login: jest.fn(),
    refreshToken: jest.fn(),
    logout: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: mockAuthService }],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  afterEach(() => jest.resetAllMocks());

  it('should call register on service', async () => {
    const dto = { name: 'a', email: 'a@b', password: 'p' };
    const res: any = { cookie: jest.fn() };
    await controller.register(dto as any, res);
    expect(mockAuthService.register).toHaveBeenCalledWith(dto, res);
  });

  it('should call login on service', async () => {
    const dto = { email: 'a@b', password: 'p' };
    const res: any = { cookie: jest.fn() };
    await controller.login(dto as any, res);
    expect(mockAuthService.login).toHaveBeenCalledWith(dto, res);
  });
});
