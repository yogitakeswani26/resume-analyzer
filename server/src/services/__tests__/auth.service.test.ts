import { isValidEmail, isValidPassword } from '../../utils/validators';

describe('Auth Service', () => {
  describe('Password Validation', () => {
    test('should require minimum 8 characters', () => {
      expect(isValidPassword('Pass1!')).toBe(false);
      expect(isValidPassword('ValidPass1!')).toBe(true);
    });

    test('should require uppercase letter', () => {
      expect(isValidPassword('lowercase123!')).toBe(false);
      expect(isValidPassword('Lowercase123!')).toBe(true);
    });

    test('should require number', () => {
      expect(isValidPassword('NoNumber!')).toBe(false);
      expect(isValidPassword('WithNumber1!')).toBe(true);
    });

    test('should require special character', () => {
      expect(isValidPassword('NoSpecial123')).toBe(false);
      expect(isValidPassword('WithSpecial123!')).toBe(true);
    });
  });

  describe('Email Validation', () => {
    test('should validate email format', () => {
      expect(isValidEmail('user@example.com')).toBe(true);
      expect(isValidEmail('user+tag@domain.co.uk')).toBe(true);
    });

    test('should reject invalid emails', () => {
      expect(isValidEmail('notanemail')).toBe(false);
      expect(isValidEmail('missing@domain')).toBe(false);
    });
  });

  describe('Registration Flow', () => {
    test('should validate all fields before registration', () => {
      const data = {
        email: 'test@example.com',
        name: 'Test User',
        password: 'ValidPassword123!',
      };

      expect(isValidEmail(data.email)).toBe(true);
      expect(isValidPassword(data.password)).toBe(true);
      expect(data.name.length).toBeGreaterThanOrEqual(2);
    });
  });
});
