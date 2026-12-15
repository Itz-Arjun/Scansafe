const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, '..', 'data');

// --- 1. Ownership Records ---
console.log('\n========== OWNERSHIP RECORDS ==========');
const ownership = JSON.parse(fs.readFileSync(path.join(dataDir, 'ownership_records.json'), 'utf8'));
console.log('Total records:', ownership.length);
ownership.forEach((r, i) => {
  console.log(`[${i+1}] unitId: ${r.unitId} | from: ${r.previousOwner||'(none)'} -> to: ${r.newOwner} | type: ${r.transferType} | ts: ${r.timestamp}`);
});

// --- 2. Blockchain Chain Integrity ---
console.log('\n========== BLOCKCHAIN CHAIN INTEGRITY ==========');
const ledger = JSON.parse(fs.readFileSync(path.join(dataDir, 'blockchain_ledger.json'), 'utf8'));
console.log('Total blocks:', ledger.length);
let chainBroken = false;
let errors = [];
for (let i = 1; i < ledger.length; i++) {
  const prev = ledger[i-1];
  const curr = ledger[i];
  if (curr.previousHash !== prev.hash) {
    chainBroken = true;
    errors.push(`BREAK at block ${curr.index}: expected previousHash=${prev.hash?.slice(0,20)}... got ${curr.previousHash?.slice(0,20)}...`);
  }
}
if (!chainBroken) {
  console.log('RESULT: Chain INTACT - all', ledger.length, 'blocks link correctly');
} else {
  console.log('RESULT: Chain BROKEN!');
  errors.forEach(e => console.log('  ', e));
}
// Print first 3 and last 2 blocks
console.log('\nFirst 3 blocks:');
ledger.slice(0,3).forEach(b => console.log(`  Block ${b.index} | hash: ${b.hash?.slice(0,24)}... | prevHash: ${b.previousHash?.slice(0,24)||'(genesis)'}... | type: ${b.eventType||b.data?.eventType}`));
console.log('Last 2 blocks:');
ledger.slice(-2).forEach(b => console.log(`  Block ${b.index} | hash: ${b.hash?.slice(0,24)}... | prevHash: ${b.previousHash?.slice(0,24)}... | type: ${b.eventType||b.data?.eventType}`));
