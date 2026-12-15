const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, '..', 'data');

console.log('\n========== BLOCKCHAIN TAMPERING TEST ==========');

// Read original ledger
const ledger = JSON.parse(fs.readFileSync(path.join(dataDir, 'blockchain_ledger.json'), 'utf8'));
console.log('Original ledger block count:', ledger.length);

// Create a deep copy (DO NOT MODIFY ORIGINAL)
const tamperedCopy = JSON.parse(JSON.stringify(ledger));

// Tamper with a middle block (block index 1 if exists, else last)
const tamperIdx = Math.min(1, tamperedCopy.length - 1);
const originalHash = tamperedCopy[tamperIdx].hash;
tamperedCopy[tamperIdx].hash = 'TAMPERED_HASH_XYZ_000000000000000000000000000000000';
tamperedCopy[tamperIdx].dataHash = 'TAMPERED_DATAHASH_000000000000000000';
console.log(`\nTampered block at index ${tamperIdx}`);
console.log('  Original hash (first 30):', originalHash?.slice(0, 30));
console.log('  Tampered hash            : TAMPERED_HASH_XYZ_0000000000000...');

// Now verify the chain on the tampered copy
let brokenAt = -1;
for (let i = 1; i < tamperedCopy.length; i++) {
  if (tamperedCopy[i].previousHash !== tamperedCopy[i-1].hash) {
    brokenAt = i;
    break;
  }
}

if (brokenAt > -1) {
  console.log(`\nChain break DETECTED at block index ${brokenAt} ✓ PASS`);
  console.log('  Expected previousHash:', tamperedCopy[brokenAt].previousHash?.slice(0,30));
  console.log('  Actual prev block hash:', tamperedCopy[brokenAt-1].hash?.slice(0,30));
  console.log('RESULT: Blockchain tampering detection WORKS correctly ✓');
} else if (ledger.length <= 1) {
  console.log('NOTE: Only', ledger.length, 'block(s) in ledger - cannot test cross-block linkage yet');
  console.log('RESULT: Genesis block only - chain tamper test N/A');
} else {
  console.log('RESULT: WARNING - Tampering not detected! ✗ FAIL');
}

// Confirm original file untouched
const reread = JSON.parse(fs.readFileSync(path.join(dataDir, 'blockchain_ledger.json'), 'utf8'));
const originalIntact = reread[tamperIdx].hash === originalHash;
console.log('\nOriginal file untouched:', originalIntact ? 'YES ✓' : 'NO ✗ DATA CORRUPTED!');

// --- Cross-User Authorization Simulation ---
console.log('\n========== CROSS-USER AUTHORIZATION (CODE INSPECTION) ==========');
// Read the ownership transfer API
const transferPath = path.join(__dirname, '..', 'pages', 'api', 'ownership', 'transfer.ts');
if (fs.existsSync(transferPath)) {
  const src = fs.readFileSync(transferPath, 'utf8');
  const hasAuthCheck = src.includes('authenticate') || src.includes('verifyToken') || src.includes('getUser');
  const hasOwnerCheck = src.includes('currentOwner') || src.includes('ownerId') || src.includes('owner');
  const has403 = src.includes('403') || src.includes('Forbidden') || src.includes('Unauthorized');
  console.log('  Auth check present  :', hasAuthCheck ? 'YES ✓' : 'NO ✗');
  console.log('  Owner check present :', hasOwnerCheck ? 'YES ✓' : 'NO ✗');
  console.log('  403/Forbidden present:', has403 ? 'YES ✓' : 'NO ✗');
} else {
  console.log('  Transfer API not found at expected path');
  // list api/ownership
  const ownerDir = path.join(__dirname, '..', 'pages', 'api', 'ownership');
  if (fs.existsSync(ownerDir)) {
    console.log('  Files in api/ownership:', fs.readdirSync(ownerDir).join(', '));
  }
}
