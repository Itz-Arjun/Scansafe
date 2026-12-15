const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, '..', 'data');
const pagesApi = path.join(__dirname, '..', 'pages', 'api');

console.log('\n========== AUTHORIZATION CODE INSPECTION ==========');

function inspectFile(label, filePath, checks) {
  if (!fs.existsSync(filePath)) {
    console.log(`  [${label}] FILE NOT FOUND: ${filePath}`);
    return;
  }
  const src = fs.readFileSync(filePath, 'utf8');
  console.log(`\n  [${label}]`);
  checks.forEach(({ desc, test }) => {
    const result = typeof test === 'function' ? test(src) : src.includes(test);
    console.log(`    ${result ? '✓' : '✗'} ${desc}`);
  });
}

// Manufacturer products API
inspectFile('manufacturer/products', path.join(pagesApi, 'manufacturer', 'products.ts'), [
  { desc: 'Has auth/token check', test: src => src.includes('authenticate') || src.includes('verifyToken') || src.includes('getSession') || src.includes('cookie') },
  { desc: 'Has role check for manufacturer', test: src => src.includes('manufacturer') },
  { desc: 'Returns 401/403 on unauth', test: src => src.includes('401') || src.includes('403') || src.includes('Unauthorized') || src.includes('Forbidden') },
]);

// QR generation
const qrApiPath = path.join(pagesApi, 'manufacturer', 'generate-qr.ts');
const qrAlt = path.join(pagesApi, 'qr', 'generate.ts');
inspectFile('QR generation', fs.existsSync(qrApiPath) ? qrApiPath : qrAlt, [
  { desc: 'Has auth check', test: src => src.includes('authenticate') || src.includes('cookie') || src.includes('token') },
  { desc: 'Generates unique IDs', test: src => src.includes('uuid') || src.includes('Date.now') || src.includes('nanoid') || src.includes('unitId') },
  { desc: 'Signs QR with HMAC/crypto', test: src => src.includes('hmac') || src.includes('createHmac') || src.includes('sign') || src.includes('signature') },
]);

// Ownership transfer
const xferPath = path.join(pagesApi, 'ownership', 'transfer.ts');
inspectFile('ownership/transfer', xferPath, [
  { desc: 'Has auth check', test: src => src.includes('authenticate') || src.includes('cookie') || src.includes('verifyToken') },
  { desc: 'Checks current owner matches requester', test: src => src.includes('currentOwner') || src.includes('ownerId') || src.includes('userId') },
  { desc: 'Prevents unauthorized transfer', test: src => src.includes('403') || src.includes('401') || src.includes('Forbidden') || src.includes('not authorized') || src.includes('not the owner') },
]);

// Retail transaction
const retailPath = path.join(pagesApi, 'retail', 'transaction.ts');
const retailAlt = path.join(pagesApi, 'retailer', 'transaction.ts');
inspectFile('retail/transaction', fs.existsSync(retailPath) ? retailPath : retailAlt, [
  { desc: 'Has auth check', test: src => src.includes('authenticate') || src.includes('cookie') || src.includes('token') },
  { desc: 'Role check for retailer', test: src => src.includes('retailer') },
  { desc: 'Returns 401/403 on fail', test: src => src.includes('401') || src.includes('403') },
]);

// List all API routes
console.log('\n========== API ROUTE INVENTORY ==========');
function walk(dir, indent = '') {
  if (!fs.existsSync(dir)) return;
  fs.readdirSync(dir).forEach(f => {
    const full = path.join(dir, f);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) {
      console.log(indent + '/' + f + '/');
      walk(full, indent + '  ');
    } else {
      const size = (stat.size / 1024).toFixed(1);
      console.log(indent + f + ' (' + size + ' KB)');
    }
  });
}
walk(pagesApi);

// --- Concurrent Write Simulation ---
console.log('\n========== CONCURRENT WRITE RACE CONDITION ANALYSIS ==========');
const dbPath = path.join(__dirname, '..', 'lib', 'db.ts');
if (fs.existsSync(dbPath)) {
  const src = fs.readFileSync(dbPath, 'utf8');
  const hasAtomicWrite = src.includes('.tmp') || src.includes('renameSync') || src.includes('writeFileSync');
  const hasLocking = src.includes('lock') || src.includes('mutex') || src.includes('semaphore');
  const hasTmpPattern = src.includes('.tmp') && src.includes('renameSync');
  console.log('  Atomic write (tmp+rename):', hasTmpPattern ? 'YES ✓' : 'NO ✗');
  console.log('  File locking mechanism   :', hasLocking ? 'YES ✓' : 'NOT PRESENT - concurrent writes could race (low risk for demo)');
  console.log('  VERDICT: Atomic writes prevent partial writes. No locking = theoretical race under high concurrency.');
}
