import crypto from 'crypto';

// Secret key for cryptographic signing of QR codes
// In production, configure via environment variable QR_SIGNING_SECRET
const QR_SECRET = process.env.QR_SIGNING_SECRET || 'scansafe-secure-qr-signing-key-2026-sha256';

export interface QRPayload {
  unitId: string;
  productId: string;
  serialNumber: string;
  batchId: string;
  createdAt: string;
}

/**
 * Creates a cryptographically signed QR token string.
 * Format: base64url(payloadJson) + '.' + hexSignature
 */
export function generateSignedToken(payload: QRPayload): string {
  const payloadStr = JSON.stringify(payload);
  const payloadBase64 = Buffer.from(payloadStr, 'utf-8').toString('base64url');

  const signature = crypto
    .createHmac('sha256', QR_SECRET)
    .update(payloadBase64)
    .digest('hex');

  return `${payloadBase64}.${signature}`;
}

export interface VerificationTokenResult {
  valid: boolean;
  payload?: QRPayload;
  error?: string;
}

/**
 * Cryptographically verifies a QR token against the secret key.
 * Prevents counterfeit tokens and signature tampering.
 */
export function verifySignedToken(token: string): VerificationTokenResult {
  if (!token || typeof token !== 'string') {
    return { valid: false, error: 'Token is missing or not a string' };
  }

  const parts = token.trim().split('.');
  if (parts.length !== 2) {
    return { valid: false, error: 'Malformed token structure. Expected [payload].[signature]' };
  }

  const [payloadBase64, signature] = parts;

  // Compute expected HMAC signature
  const expectedSignature = crypto
    .createHmac('sha256', QR_SECRET)
    .update(payloadBase64)
    .digest('hex');

  // Constant-time comparison to prevent timing attacks
  const sigBuffer = Buffer.from(signature, 'hex');
  const expectedBuffer = Buffer.from(expectedSignature, 'hex');

  if (sigBuffer.length !== expectedBuffer.length || !crypto.timingSafeEqual(sigBuffer, expectedBuffer)) {
    return { valid: false, error: 'Cryptographic signature mismatch. Token is counterfeit or modified.' };
  }

  try {
    const payloadStr = Buffer.from(payloadBase64, 'base64url').toString('utf-8');
    const payload = JSON.parse(payloadStr) as QRPayload;

    if (!payload.unitId || !payload.productId || !payload.serialNumber) {
      return { valid: false, error: 'Token payload missing required product fields' };
    }

    return { valid: true, payload };
  } catch (err: any) {
    return { valid: false, error: 'Failed to decode token payload JSON' };
  }
}

/**
 * Compute SHA-256 hash of arbitrary string or object
 */
export function sha256(data: any): string {
  const str = typeof data === 'string' ? data : JSON.stringify(data);
  return crypto.createHash('sha256').update(str).digest('hex');
}
