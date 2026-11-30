import { NotFoundException } from '@nestjs/common';
import argon2 from 'argon2';
import { UserService } from './user.service';
import type { RegisteringUser } from '../domain/port/user.repository.port';
import { createMock, type TestMock } from '../../../../test/helpers/jest-mock';

describe('UserService', () => {
  let userService: UserService;
  let repository: {
    findByEmail: TestMock;
    registeringUser: TestMock;
    findbyId: TestMock;
    changeUserPassword: TestMock;
  };

  beforeEach(() => {
    repository = {
      findByEmail: createMock(),
      registeringUser: createMock(),
      findbyId: createMock(),
      changeUserPassword: createMock(),
    };
    userService = new UserService(repository as never);
  });

  it('should be defined', () => {
    expect(userService).toBeDefined();
  });

  describe('findByEmail', () => {
    it('should return a user if found', async () => {
      const mockUser: { id: string; email: string } = {
        id: '1',
        email: 'test@example.com',
      };
      repository.findByEmail.mockResolvedValue(mockUser);

      const result: Awaited<ReturnType<UserService['findByEmail']>> =
        await userService.findByEmail('test@example.com');

      expect(repository.findByEmail).toHaveBeenCalledWith('test@example.com');
      expect(result).toEqual(mockUser);
    });

    it('should throw NotFoundException if user is not found', async () => {
      repository.findByEmail.mockResolvedValue(null);

      await expect(
        userService.findByEmail('notfound@example.com'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  it('hashes a new user password before passing the user to the repository', async () => {
    const user: RegisteringUser = {
      role: 'Manager',
      email: 'test@example.com',
      name: 'Test User',
      password: 'password',
      is_active: true,
    };

    repository.registeringUser.mockResolvedValue(undefined);

    await userService.registeringUser(user);

    const [savedUser] = repository.registeringUser.mock.calls[0] as unknown as [
      RegisteringUser,
    ];
    expect(savedUser.password).not.toBe('password');
    await expect(argon2.verify(savedUser.password, 'password')).resolves.toBe(
      true,
    );
    expect(savedUser.email).toBe('test@example.com');
  });

  it('finds a user by ID', async () => {
    const user: { id: string } = { id: 'user-1' };
    repository.findbyId.mockResolvedValue(user);

    await expect(userService.findbyId('user-1')).resolves.toBe(user);
    expect(repository.findbyId).toHaveBeenCalledWith('user-1');
  });

  it('throws NotFoundException when the ID is unknown', async () => {
    repository.findbyId.mockResolvedValue(null);

    await expect(userService.findbyId('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('hashes changed passwords before saving them', async () => {
    repository.changeUserPassword.mockResolvedValue(undefined);

    await userService.changeUserPassword('user-1', 'new-password');

    const [userId, passwordHash] = repository.changeUserPassword.mock
      .calls[0] as unknown as [string, string];
    expect(userId).toBe('user-1');
    expect(passwordHash).not.toBe('new-password');
    await expect(argon2.verify(passwordHash, 'new-password')).resolves.toBe(
      true,
    );
  });
});
