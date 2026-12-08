import { ConflictException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
  };

  const mockJwt = {
    signAsync: jest.fn().mockResolvedValue('mock-jwt-token'),
  };

  const mockConfig = {
    get: jest.fn().mockReturnValue('test-secret'),
  };

  const mockRes = {
    cookie: jest.fn(),
    clearCookie: jest.fn(),
  } as any;

  let service: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AuthService(
      mockPrisma as any,
      mockJwt as any,
      mockConfig as any,
    );
  });

  it('registers a new user with hashed password and sets HTTP-only cookies', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);
    mockPrisma.user.create.mockResolvedValue({
      id: 'usr_1',
      name: 'Ravi',
      email: 'ravi@example.com',
      createdAt: new Date(),
    });

    const result = await service.register(
      { name: 'Ravi', email: 'ravi@example.com', password: 'password123' },
      mockRes,
    );

    expect(result.user.email).toBe('ravi@example.com');
    const createdArgs = mockPrisma.user.create.mock.calls[0][0];
    expect(createdArgs.data.passwordHash).not.toBe('password123');
    expect(mockRes.cookie).toHaveBeenCalledTimes(2);
  });

  it('throws ConflictException if email is already registered', async () => {
    mockPrisma.user.findUnique.mockResolvedValue({ id: 'usr_1' });

    await expect(
      service.register(
        { name: 'Ravi', email: 'ravi@example.com', password: 'password123' },
        mockRes,
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('throws UnauthorizedException when login password is invalid', async () => {
    const hash = await bcrypt.hash('correct-password', 10);
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'usr_1',
      name: 'Ravi',
      email: 'ravi@example.com',
      passwordHash: hash,
    });

    await expect(
      service.login(
        { email: 'ravi@example.com', password: 'wrong-password' },
        mockRes,
      ),
    ).rejects.toThrow(UnauthorizedException);
  });
});
