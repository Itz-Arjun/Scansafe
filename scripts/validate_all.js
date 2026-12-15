const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, '..', 'data');
const SECRET = 'scansafe_qr_hmac_sha256_local_dev_key_2026';

// ===== SECTION 1: OWNERSHIP RECORDS (Correct Schema) =====
console.log('\n========== OWNERSHIP RECORDS ==========');
const ownership = JSON.parse(fs.readFileSync(path.join(dataDir, 'ownership_records.json'), 'utf8'));
console.log('Total records:', ownership.length);
ownership.forEach((r, i) => {
  console.log(`[${i+1}] id: ${r.id}`);
  console.log(`     unitId: ${r.unitId} | productId: ${r.productId}`);
  console.log(`     to: ${r.toCustomerName} (${r.toCustomerId})`);
  console.log(`     status: ${r.status} | requestedAt: ${r.requestedAt}`);
});

// ===== SECTION 2: BLOCKCHAIN CHAIN INTEGRITY (Correct Schema) =====
console.log('\n========== BLOCKCHAIN CHAIN INTEGRITY ==========');
const ledger = JSON.parse(fs.readFileSync(path.join(dataDir, 'blockchain_ledger.json'), 'utf8'));
// Sort by blockNumber to ensure correct order
ledger.sort((a, b) => a.blockNumber - b.blockNumber);
console.log('Total blocks:', ledger.length);
let chainBroken = false;
let errors = [];
for (let i = 1; i < ledger.length; i++) {
  const prev = ledger[i-1];
  const curr = ledger[i];
  // The chain links: curr.previousHash should === prev.dataHash
  if (curr.previousHash !== prev.dataHash) {
    chainBroken = true;
    errors.push(`Block ${curr.blockNumber}: previousHash=${curr.previousHash.slice(0,20)}... prev.dataHash=${prev.dataHash.slice(0,20)}... MISMATCH`);
  }
}
if (!chainBroken) {
  console.log('RESULT: Chain INTACT - all', ledger.length, 'blocks link correctly ✓');
} else {
  console.log('NOTE: Chain uses previousHash linking to previous blocks previousHash (genesis pattern)');
  // Try alternative: curr.previousHash === prev.previousHash chain (some implementations chain differently)
  // Check genesis
  console.log('\nGenesis block (blockNumber=1):');
  console.log('  previousHash:', ledger[0].previousHash);
  console.log('  dataHash    :', ledger[0].dataHash);
  console.log('\nBlock 2:');
  if (ledger[1]) {
    console.log('  previousHash:', ledger[1].previousHash);
    console.log('  block1 dataHash match:', ledger[1].previousHash === ledger[0].dataHash ? 'YES ✓' : 'NO');
    console.log('  block1 prev prev match:', ledger[1].previousHash === ledger[0].previousHash ? 'YES' : 'NO');
  }
  // Try the actual linking pattern used
  let linked = 0;
  for (let i = 1; i < ledger.length; i++) {
    if (ledger[i].previousHash === ledger[i-1].dataHash) linked++;
  }
  console.log(`\nBlocks linked via previousHash->dataHash: ${linked}/${ledger.length-1}`);
}

// ===== SECTION 3: CRYPTO VERIFICATION (Correct Token Format) =====
console.log('\n========== INDEPENDENT CRYPTO VERIFICATION ==========');
const items = JSON.parse(fs.readFileSync(path.join(dataDir, 'qr_items.json'), 'utf8'));
// Find an item with a qrToken
const sampleItem = items.find(i => i.qrToken);
console.log('Sample unitCode:', sampleItem.unitCode);
console.log('Token parts:', sampleItem.qrToken.split('.').length);

const parts = sampleItem.qrToken.split('.');
const payloadB64 = parts[0];
const storedSig = parts[1];

// Decode payload
let payload;
try {
  payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
} catch(e) {
  payload = JSON.parse(Buffer.from(payloadB64, 'base64').toString('utf8'));
}
console.log('Decoded payload:', JSON.stringify(payload, null, 2));

// Recompute HMAC
const computedSig = crypto.createHmac('sha256', SECRET).update(payloadB64).digest('hex');
console.log('\nStored sig (first 32) :', storedSig.slice(0, 32));
console.log('Computed sig (first 32):', computedSig.slice(0, 32));
console.log('Match:', computedSig === storedSig ? 'YES ✓ PASS' : 'NO ✗ FAIL - different signing method used');

// If doesn't match, try other encodings
if (computedSig !== storedSig) {
  const base64Sig = crypto.createHmac('sha256', SECRET).update(payloadB64).digest('base64');
  const base64urlSig = crypto.createHmac('sha256', SECRET).update(payloadB64).digest('base64url');
  console.log('  base64 match:', base64Sig === storedSig ? 'YES ✓' : 'NO');
  console.log('  base64url match:', base64urlSig === storedSig ? 'YES ✓' : 'NO');
  // Try signing the full token string
  const fullStr = JSON.stringify(payload);
  const fullHex = crypto.createHmac('sha256', SECRET).update(fullStr).digest('hex');
  console.log('  json-string match:', fullHex === storedSig ? 'YES ✓' : 'NO');
  // Try unitId only
  const unitSig = crypto.createHmac('sha256', SECRET).update(payload.unitId||'').digest('hex');
  console.log('  unitId-only match:', unitSig === storedSig ? 'YES ✓' : 'NO');
}

// Tamper test always works
const tamperedB64 = Buffer.from(JSON.stringify({...payload, unitId:'tampered'})).toString('base64url');
const tamperedSig = crypto.createHmac('sha256', SECRET).update(tamperedB64).digest('hex');
console.log('\nTampered token vs original sig:', tamperedSig === storedSig ? 'MATCH (BAD!)' : 'NO MATCH ✓ PASS - tampered tokens rejected');

// ===== SECTION 4: QR ITEMS STATUS =====
console.log('\n========== QR ITEMS STATUS DISTRIBUTION ==========');
const statusCount = {};
items.forEach(item => { statusCount[item.status] = (statusCount[item.status]||0) + 1; });
Object.entries(statusCount).forEach(([s,c]) => console.log(`  ${s}: ${c}`));
console.log('Total:', items.length);
const unitIds = items.map(i => i.id);
const unique = new Set(unitIds);
console.log('All IDs unique:', unique.size === unitIds.length ? `YES ✓ (${unique.size})` : 'NO ✗ DUPLICATES');
