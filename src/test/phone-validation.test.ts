import {describe, expect, it} from 'vitest';
import {validateOrderPhone} from '@/lib/phoneValidation';

describe('validateOrderPhone anti-spam rules', () => {
  it('rejects numbers with fewer than 10 digits', () => {
    expect(validateOrderPhone('98765432').valid).toBe(false);
  });

  it('rejects repeated digit numbers like 9999999999 and 0000000000', () => {
    expect(validateOrderPhone('9999999999').valid).toBe(false);
    expect(validateOrderPhone('0000000000').valid).toBe(false);
  });

  it('rejects sequential fake numbers like 1234567890 and 9876543210', () => {
    expect(validateOrderPhone('1234567890').valid).toBe(false);
    expect(validateOrderPhone('9876543210').valid).toBe(false);
  });

  it('rejects repeating pattern numbers like 9898989898', () => {
    expect(validateOrderPhone('9898989898').valid).toBe(false);
  });

  it('rejects 10-digit numbers not starting with 6-9', () => {
    expect(validateOrderPhone('4123456789').valid).toBe(false);
  });

  it('accepts genuine 10-digit and +91 Indian mobile numbers', () => {
    expect(validateOrderPhone('9820145678').valid).toBe(true);
    const withCode = validateOrderPhone('+91 98201 45678');
    expect(withCode.valid).toBe(true);
    expect(withCode.normalized).toBe('9820145678');
  });
});