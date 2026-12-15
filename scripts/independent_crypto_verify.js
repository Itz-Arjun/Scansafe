const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, '..', 'data');
const SECRET = 'scansafe_qr_hmac_sha256_local_dev_key_2026';

console.log('\n========== INDEPENDENT CRYPTO VERIFICATION ==========');

// Load a real QR token from qr_items.json
const items = JSON.parse(fs.readFileSync(path.join(dataDir, 'qr_items.json'), 'utf8'));
const sampleItem = items[0];
console.log('Sample QR item unitId:', sampleItem.unitId);
console.log('Token preview:', sampleItem.qrToken?.slice(0, 60) + '...');

// Parse token
const tokenParts = sampleItem.qrToken?.split('.');
if (!tokenParts || tokenParts.length < 2) {
  console.log('ERROR: Token format unexpected. Parts:', tokenParts?.length);
  process.exit(1);
}

// The token format: base64url(payload).hexSignature
const payloadB64 = tokenParts[0];
const signature = tokenParts[1];

// Decode payload
let payload;
try {
  payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
} catch(e) {
  // try regular base64
  payload = JSON.parse(Buffer.from(payloadB64, 'base64').toString('utf8'));
}
console.log('Decoded payload:', JSON.stringify(payload));

// Recompute HMAC-SHA256
const expectedSig = crypto.createHmac('sha256', SECRET).update(payloadB64).digest('hex');
console.log('\nStored signature  :', signature?.slice(0, 32) + '...');
console.log('Computed signature:', expectedSig.slice(0, 32) + '...');
console.log('Signatures match  :', expectedSig === signature ? 'YES ✓ PASS' : 'NO ✗ FAIL');

// --- QR Token Replay Test ---
console.log('\n========== QR TOKEN REPLAY TEST ==========');
console.log('Simulating scanning same token twice (stateless HMAC - both should verify):');
const scan1 = crypto.createHmac('sha256', SECRET).update(payloadB64).digest('hex') === signature;
const scan2 = crypto.createHmac('sha256', SECRET).update(payloadB64).digest('hex') === signature;
console.log('Scan 1 result:', scan1 ? 'VERIFIED ✓' : 'FAILED');
console.log('Scan 2 result:', scan2 ? 'VERIFIED ✓' : 'FAILED');
console.log('NOTE: Both verify = EXPECTED behavior (stateless HMAC). Token replay is by design.');
console.log('RISK: A copied QR code WILL verify as authentic. Known limitation documented.');

// --- Test with Tampered Token ---
console.log('\n========== TAMPERED TOKEN TEST ==========');
const tamperedPayload = JSON.parse(JSON.stringify(payload));
tamperedPayload.unitId = 'tampered-unit-99999';
const tamperedB64 = Buffer.from(JSON.stringify(tamperedPayload)).toString('base64url');
const tamperedSig = crypto.createHmac('sha256', SECRET).update(tamperedB64).digest('hex');
const verifyTampered = tamperedSig === signature;
console.log('Using original signature on tampered payload - match?', verifyTampered ? 'YES (BAD!)' : 'NO ✓ PASS');
console.log('Tampered token correctly rejected:', !verifyTampered ? 'YES ✓' : 'NO ✗');
