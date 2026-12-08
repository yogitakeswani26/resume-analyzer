import {
  isValidEmail,
  isValidPassword,
  validateResumeContent,
  sanitizeInput,
  validatePagination,
  validateJobDescription,
  validateOptionalJobDescription,
  validateTargetRole,
  validateResumeVersionText,
} from '../validators';

describe('Validators', () => {
  describe('isValidEmail', () => {
    test('should accept valid emails', () => {
      expect(isValidEmail('user@example.com')).toBe(true);
      expect(isValidEmail('test.user@domain.co.uk')).toBe(true);
    });

    test('should reject invalid emails', () => {
      expect(isValidEmail('invalid')).toBe(false);
      expect(isValidEmail('user@')).toBe(false);
      expect(isValidEmail('@example.com')).toBe(false);
    });
  });

  describe('isValidPassword', () => {
    test('should accept strong passwords', () => {
      expect(isValidPassword('ValidPass123!')).toBe(true);
      expect(isValidPassword('MyPassword1@')).toBe(true);
    });

    test('should reject weak passwords', () => {
      expect(isValidPassword('weak')).toBe(false); // too short
      expect(isValidPassword('nouppercase123!')).toBe(false); // no uppercase
      expect(isValidPassword('NoNumber!')).toBe(false); // no number
      expect(isValidPassword('NoSpecial123')).toBe(false); // no special char
      expect(isValidPassword('ValidPass1 ')).toBe(false); // whitespace is not a symbol
      expect(isValidPassword('ValidPass1_')).toBe(true); // common punctuation symbols are accepted
    });
  });

  describe('validateResumeContent', () => {
    test('should accept valid resume content', () => {
      const content = 'John Doe\nSoftware Engineer\nExperience: 5 years'.repeat(10);
      expect(() => validateResumeContent(content)).not.toThrow();
    });

    test('should reject empty content', () => {
      expect(() => validateResumeContent('')).toThrow();
    });

    test('should reject too short content', () => {
      expect(() => validateResumeContent('short')).toThrow();
    });
  });

  describe('sanitizeInput', () => {
    test('should remove dangerous characters', () => {
      const input = '<script>alert("xss")</script>';
      const result = sanitizeInput(input);
      expect(result).not.toContain('<');
      expect(result).not.toContain('>');
    });

    test('should trim whitespace', () => {
      expect(sanitizeInput('  hello  ')).toBe('hello');
    });
  });

  describe('validatePagination', () => {
    test('should return valid pagination', () => {
      const result = validatePagination(2, 20);
      expect(result.page).toBe(2);
      expect(result.limit).toBe(20);
    });

    test('should enforce minimum page of 1', () => {
      const result = validatePagination(0, 10);
      expect(result.page).toBe(1);
    });

    test('should enforce maximum limit of 100', () => {
      const result = validatePagination(1, 500);
      expect(result.limit).toBe(100);
    });
  });

  describe('job description and target role validation', () => {
    const validDescription = 'We need an engineer with experience building reliable software systems.';

    test('accepts valid job descriptions and optional empty values', () => {
      expect(() => validateJobDescription(validDescription)).not.toThrow();
      expect(validateOptionalJobDescription('')).toBeUndefined();
      expect(validateOptionalJobDescription(validDescription)).toBe(validDescription);
    });

    test('rejects missing, short, non-text, and oversized required descriptions', () => {
      expect(() => validateJobDescription(undefined)).toThrow();
      expect(() => validateJobDescription('too short')).toThrow();
      expect(() => validateJobDescription(['not', 'text'])).toThrow();
      expect(() => validateJobDescription('x'.repeat(100001))).toThrow();
    });

    test('rejects oversized optional descriptions and target roles', () => {
      expect(() => validateOptionalJobDescription('x'.repeat(100001))).toThrow();
      expect(() => validateTargetRole('Engineer'.repeat(26))).toThrow();
      expect(validateTargetRole('  Backend Engineer  ')).toBe('Backend Engineer');
    });

    test('bounds resume version inputs', () => {
      expect(() => validateResumeVersionText('')).not.toThrow();
      expect(() => validateResumeVersionText({ text: 'not a string' })).toThrow();
      expect(() => validateResumeVersionText('x'.repeat(100001))).toThrow();
    });
  });
});
