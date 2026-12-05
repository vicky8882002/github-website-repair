/**
 * Anti-spam mobile phone validation for checkout & devotee bookings.
 * Rejects <10 digits, repeated digits (e.g. 9999999999), sequential patterns
 * (e.g. 1234567890, 9876543210), and non-mobile Indian prefixes (must start with 6-9 when 10 digits).
 */
export function validateOrderPhone(rawPhone: string): {valid: boolean; normalized: string; error?: string} {
  const digitsOnly = rawPhone.replace(/\D/g, '');
  // Strip leading India country code 91 or 0 if 11-12 digits
  let digits = digitsOnly;
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }

  if (digits.length < 10) {
    return {
      valid: false,
      normalized: digits,
      error: 'Please enter a valid 10-digit mobile number (at least 10 digits required).',
    };
  }

  const core10 = digits.slice(-10);

  // Reject all identical digits (e.g. 0000000000, 9999999999)
  if (/^(\d)\1{9}$/.test(core10)) {
    return {
      valid: false,
      normalized: core10,
      error: 'Repeated-digit phone numbers are not allowed. Please enter a real mobile number.',
    };
  }

  // Reject 7+ consecutive identical digits (e.g. 9800000000)
  if (/(\d)\1{6,}/.test(core10)) {
    return {
      valid: false,
      normalized: core10,
      error: 'This phone number looks like a placeholder. Please enter an active mobile number.',
    };
  }

  // Reject ascending or descending sequential runs (e.g. 1234567890, 9876543210, 0123456789)
  const blockedSequences = ['0123456789', '1234567890', '9876543210', '0987654321', '1234512345'];
  if (blockedSequences.includes(core10)) {
    return {
      valid: false,
      normalized: core10,
      error: 'Sequential test numbers like 1234567890 are blocked. Please enter your real mobile number.',
    };
  }

  // Reject repeating 2-digit or 3-digit patterns (e.g. 9898989898, 1212121212)
  if (/^(\d{2})\1{4}$/.test(core10)) {
    return {
      valid: false,
      normalized: core10,
      error: 'Repeating pattern numbers are not allowed. Please enter a valid mobile number.',
    };
  }

  // Standard 10-digit Indian mobile numbers start with 6, 7, 8, or 9
  if (digits.length === 10 && !/^[6-9]\d{9}$/.test(core10)) {
    return {
      valid: false,
      normalized: core10,
      error: 'Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.',
    };
  }

  return {valid: true, normalized: digits};
}