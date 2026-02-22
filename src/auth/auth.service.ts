import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '@/prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { RegisterDto } from '@/auth/dto/register.dto';
import { LoginDto } from '@/auth/dto/login.dto';
import { Request, Response } from 'express';
import { Role } from '@prisma/client';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async register(registerDto: RegisterDto, res: Response) {
    // Check if user exists
    const existingUser = await this.prisma.user.findUnique({
      where: { email: registerDto.email },
    });

    if (existingUser) {
      throw new ConflictException('Email already exists');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(registerDto.password, 10);

    // Create user with provided role
    const createData: RegisterDto = {
      name: registerDto.name,
      email: registerDto.email,
      password: hashedPassword,
    };

    if (registerDto.role) createData.role = registerDto.role;

    const user = await this.prisma.user.create({
      data: createData,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    // If user is candidate, create an empty Profile
    if (user.role === Role.CANDIDATE) {
      await this.prisma.profile
        .create({
          data: {
            userId: user.id,
            bio: '',
            skills: [],
          },
        })
        .catch(() => {});
    }

    // If user is employer, create an empty Company with placeholder name
    if (user.role === Role.EMPLOYER) {
      await this.prisma.company
        .create({
          data: {
            userId: user.id,
            name: `${user.name}'s Company`,
            description: '',
          },
        })
        .catch(() => {});
    }

    // Generate tokens
    const tokens = await this.generateTokens(user.id, user.email);

    res.cookie('accessToken', tokens.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'prod',
      sameSite: process.env.NODE_ENV === 'prod' ? 'none' : 'lax',
      maxAge: 15 * 60 * 1000, // 15 minutes
    });

    res.cookie('refreshToken', tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'prod',
      sameSite: process.env.NODE_ENV === 'prod' ? 'none' : 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    return {
      user,
    };
  }

  async login(loginDto: LoginDto, res: Response) {
    // Find user
    const user = await this.prisma.user.findUnique({
      where: { email: loginDto.email },
    });

    if (!user || !user.password) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(
      loginDto.password,
      user.password,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Generate tokens
    const tokens = await this.generateTokens(user.id, user.email);

    res.cookie('accessToken', tokens.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'prod',
      sameSite: process.env.NODE_ENV === 'prod' ? 'none' : 'lax',
      maxAge: 15 * 60 * 1000, // 15 minutes
    });

    res.cookie('refreshToken', tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'prod',
      sameSite: process.env.NODE_ENV === 'prod' ? 'none' : 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }

  async refreshToken(res: Response) {
    const refreshToken = res.req.cookies?.refreshToken;

    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token not found');
    }

    const storedToken = await this.prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: { user: true },
    });

    if (!storedToken) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (storedToken.expiresAt < new Date()) {
      await this.prisma.refreshToken
        .delete({
          where: { id: storedToken.id },
        })
        .catch(() => {}); // Ignore if already deleted
      throw new UnauthorizedException('Refresh token expired');
    }

    // Generate new tokens
    const accessToken = this.jwtService.sign(
      { sub: storedToken.user.id, email: storedToken.user.email },
      { expiresIn: '15m' },
    );

    const newRefreshToken = this.jwtService.sign(
      { sub: storedToken.user.id, email: storedToken.user.email },
      { expiresIn: '7d' },
    );

    try {
      // Try to delete and create atomically
      await this.prisma.$transaction([
        this.prisma.refreshToken.delete({
          where: { id: storedToken.id },
        }),
        this.prisma.refreshToken.create({
          data: {
            token: newRefreshToken,
            userId: storedToken.user.id,
            expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          },
        }),
      ]);
    } catch (error) {
      // If delete fails (already deleted by concurrent request),
      // it means another request won the race
      throw new UnauthorizedException('Token already refreshed', error);
    }

    // Set cookies
    // Use sameSite behavior consistent with login above
    res.cookie('accessToken', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'prod',
      sameSite: process.env.NODE_ENV === 'prod' ? 'none' : 'strict',
      maxAge: 15 * 60 * 1000,
    });

    res.cookie('refreshToken', newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'prod',
      sameSite: process.env.NODE_ENV === 'prod' ? 'none' : 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return { message: 'Token refreshed successfully' };
  }

  async logout(req: Request, res: Response) {
    const refreshToken = req.cookies?.refreshToken;

    if (!refreshToken) {
      throw new UnauthorizedException('Already logged out');
    }

    let userId: number;
    try {
      const payload = this.jwtService.verify(refreshToken, {
        secret:
          process.env.JWT_REFRESH_SECRET || 'your-refresh-secret-change-this', // ✅ Use REFRESH secret!
      });
      userId = payload.sub;
    } catch (error) {
      // Clear cookies
      res.clearCookie('accessToken', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'prod',
        sameSite: process.env.NODE_ENV === 'prod' ? 'none' : 'lax',
      });

      res.clearCookie('refreshToken', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'prod',
        sameSite: process.env.NODE_ENV === 'prod' ? 'none' : 'lax',
      });

      throw new UnauthorizedException('Invalid token', error);
    }

    // Delete all refresh tokens for this user
    await this.prisma.refreshToken.deleteMany({
      where: { userId },
    });

    // Clear cookies
    res.clearCookie('accessToken', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'prod',
      sameSite: process.env.NODE_ENV === 'prod' ? 'none' : 'lax',
    });

    res.clearCookie('refreshToken', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'prod',
      sameSite: process.env.NODE_ENV === 'prod' ? 'none' : 'lax',
    });

    return { message: 'Logged out successfully from all devices' };
  }

  private async generateTokens(userId: number, email: string) {
    const payload = { sub: userId, email };

    // Generate access token (15 minutes)
    const accessToken = await this.jwtService.signAsync(payload, {
      expiresIn: '15m',
      secret: process.env.JWT_SECRET || 'your-secret-key-change-this',
    });

    // Generate refresh token (7 days) and store it, retrying on rare collisions
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days from now

    let refreshToken: string;
    const maxRetries = 5;
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      refreshToken = await this.jwtService.signAsync(payload, {
        expiresIn: '7d',
        secret:
          process.env.JWT_REFRESH_SECRET || 'your-refresh-secret-change-this',
      });

      try {
        await this.prisma.refreshToken.create({
          data: {
            token: refreshToken,
            userId,
            expiresAt,
          },
        });
        // success
        break;
      } catch (e: any) {
        // If token collision (rare), retry signing to get a new token
        if (e?.code === 'P2002') {
          if (attempt === maxRetries - 1) throw e;
          // try again
          continue;
        }
        throw e;
      }
    }

    return {
      accessToken,
      refreshToken,
    };
  }

  async validateUser(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return user;
  }
}
