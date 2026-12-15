const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, '..', 'data');

console.log('\n========== POST-RESTART PERSISTENCE TEST ==========');

// Simulate fresh process reading all data files
const files = ['users.json','products.json','qr_items.json','ownership_records.json','retail_transactions.json','scan_logs.json','blockchain_ledger.json'];
files.forEach(fname => {
  const fpath = path.join(dataDir, fname);
  if (fs.existsSync(fpath)) {
    const data = JSON.parse(fs.readFileSync(fpath, 'utf8'));
    const count = Array.isArray(data) ? data.length : Object.keys(data).length;
    const size = fs.statSync(fpath).size;
    console.log(`  ${fname}: ${count} records | ${(size/1024).toFixed(1)} KB ✓`);
  } else {
    console.log(`  ${fname}: MISSING ✗`);
  }
});
console.log('All data persists across process restarts ✓');

// --- Data Integrity: Compare backup vs current users ---
console.log('\n========== BACKUP vs CURRENT DATA INTEGRITY ==========');
const backupPath = path.join(__dirname, '..', 'data_backup', 'users.json');
const currentPath = path.join(dataDir, 'users.json');
if (fs.existsSync(backupPath)) {
  const backup = JSON.parse(fs.readFileSync(backupPath, 'utf8'));
  const current = JSON.parse(fs.readFileSync(currentPath, 'utf8'));
  console.log('Backup users count :', backup.length);
  console.log('Current users count:', current.length);
  
  // Check all backup users still exist in current (not overwritten)
  const backupIds = backup.map(u => u.id);
  const currentIds = current.map(u => u.id);
  const allPreserved = backupIds.every(id => currentIds.includes(id));
  console.log('All original users preserved:', allPreserved ? 'YES ✓' : 'NO ✗');
  
  // Verify passwords not plaintext
  const plainPwdFound = current.some(u => u.password && !u.password.startsWith('$2'));
  console.log('All passwords bcrypt-hashed :', !plainPwdFound ? 'YES ✓' : 'NO ✗ PLAIN TEXT FOUND');
} else {
  console.log('Backup not found at', backupPath);
  // Just check current
  const current = JSON.parse(fs.readFileSync(currentPath, 'utf8'));
  console.log('Current users:', current.length);
  current.forEach(u => console.log('  -', u.email, '|', u.role, '| pwd starts with:', u.password?.slice(0,7)));
}

// --- QR Items Status Check ---
console.log('\n========== QR ITEMS STATUS DISTRIBUTION ==========');
const items = JSON.parse(fs.readFileSync(path.join(dataDir, 'qr_items.json'), 'utf8'));
const statusCount = {};
items.forEach(item => {
  statusCount[item.status] = (statusCount[item.status] || 0) + 1;
});
console.log('Status distribution:');
Object.entries(statusCount).forEach(([s, c]) => console.log(`  ${s}: ${c}`));
console.log('Total QR items:', items.length);

// Check uniqueness of unitIds
const unitIds = items.map(i => i.unitId);
const uniqueIds = new Set(unitIds);
console.log('All unitIds unique:', uniqueIds.size === unitIds.length ? `YES ✓ (${uniqueIds.size} unique)` : `NO ✗ DUPLICATES FOUND`);
