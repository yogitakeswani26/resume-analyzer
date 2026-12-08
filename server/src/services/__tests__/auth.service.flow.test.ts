jest.mock('../../config/supabase', () => ({
  db: {
    getUserByEmail: jest.fn(),
    createUser: jest.fn(),
  },
}));

jest.mock('../../utils/jwt', () => ({
  tokenUtils: {
    generateTokenPair: jest.fn(() => ({ accessToken: 'test-access-token', refreshToken: 'test-refresh-token' })),
  },
}));

jest.mock('bcryptjs', () => ({
  __esModule: true,
  default: {
    hash: jest.fn(),
    compare: jest.fn(),
  },
}));

import bcryptjs from 'bcryptjs';
import { db } from '../../config/supabase';
import { authService } from '../auth.service';

const mockedDb = db as unknown as { getUserByEmail: jest.Mock; createUser: jest.Mock };
const mockedBcrypt = bcryptjs as unknown as { hash: jest.Mock; compare: jest.Mock };

describe('Auth service account flow', () => {
  beforeEach(() => jest.clearAllMocks());

  test('registers normalized email and name and returns a session', async () => {
    const user = { id: 'user-1', email: 'person@example.com', name: 'Person', password_hash: 'hashed' };
    mockedDb.getUserByEmail.mockResolvedValue({ data: null, error: null });
    mockedBcrypt.hash.mockResolvedValue('hashed');
    mockedDb.createUser.mockResolvedValue({ data: user, error: null });

    const result = await authService.register(' Person@Example.com ', ' Person ', 'ValidPass123!');

    expect(mockedDb.getUserByEmail).toHaveBeenCalledWith('person@example.com');
    expect(mockedDb.createUser).toHaveBeenCalledWith('person@example.com', 'Person', 'hashed');
    expect(result.user).toEqual({ id: 'user-1', email: 'person@example.com', name: 'Person' });
    expect(result.accessToken).toBe('test-access-token');
  });

  test('keeps unknown emails indistinguishable from wrong passwords', async () => {
    mockedDb.getUserByEmail.mockResolvedValue({ data: null, error: null });

    await expect(authService.login('missing@example.com', 'AnyPass123!'))
      .rejects.toMatchObject({ statusCode: 401, code: 'INVALID_CREDENTIALS' });
    expect(mockedBcrypt.compare).not.toHaveBeenCalled();
  });

  test('normalizes email before looking up and verifying an existing account', async () => {
    const user = { id: 'user-1', email: 'person@example.com', name: 'Person', password_hash: 'hashed' };
    mockedDb.getUserByEmail.mockResolvedValue({ data: user, error: null });
    mockedBcrypt.compare.mockResolvedValue(true);

    const result = await authService.login(' PERSON@Example.com ', 'ValidPass123!');

    expect(mockedDb.getUserByEmail).toHaveBeenCalledWith('person@example.com');
    expect(mockedBcrypt.compare).toHaveBeenCalledWith('ValidPass123!', 'hashed');
    expect(result.user.email).toBe('person@example.com');
    expect(result.refreshToken).toBe('test-refresh-token');
  });

  test('rejects an incorrect password without exposing account existence', async () => {
    mockedDb.getUserByEmail.mockResolvedValue({
      data: { id: 'user-1', email: 'person@example.com', name: 'Person', password_hash: 'hashed' },
      error: null,
    });
    mockedBcrypt.compare.mockResolvedValue(false);

    await expect(authService.login('person@example.com', 'WrongPass123!'))
      .rejects.toMatchObject({ statusCode: 401, code: 'INVALID_CREDENTIALS' });
  });

  test('reports database lookup failures as service errors, not invalid credentials', async () => {
    mockedDb.getUserByEmail.mockResolvedValue({ data: null, error: new Error('database unavailable') });

    await expect(authService.login('person@example.com', 'ValidPass123!'))
      .rejects.toMatchObject({ statusCode: 500, code: 'AUTH_LOOKUP_FAILED' });
  });

  test('does not attempt duplicate checks when the account lookup failed', async () => {
    mockedDb.getUserByEmail.mockResolvedValue({ data: null, error: new Error('database unavailable') });

    await expect(authService.register('person@example.com', 'Person', 'ValidPass123!'))
      .rejects.toMatchObject({ statusCode: 500, code: 'AUTH_LOOKUP_FAILED' });
    expect(mockedDb.createUser).not.toHaveBeenCalled();
  });
});
