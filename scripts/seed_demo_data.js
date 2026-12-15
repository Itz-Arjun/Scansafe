/**
 * ScanSafe — Complete Demo Data Seeder
 * =====================================
 * Populates the application with 2 sets of sample data for all 3 roles:
 *   • 2 Manufacturers   (Set A: TechVault Electronics | Set B: NovaBrand Industries)
 *   • 2 Retailers       (Set A: QuickMart Electronics | Set B: TechZone Retail)
 *   • 4 Customers       (Set A: Riya Sharma, Arjun Mehta | Set B: Sofia Reyes, Marco Costa)
 *
 * Run:  node scripts/seed_demo_data.js
 * Reset first: node scripts/seed_demo_data.js --reset
 */

const fs   = require('fs');
const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');

const DATA_DIR   = path.join(__dirname, '..', 'data');
const BACKUP_DIR = path.join(__dirname, '..', 'data_backup_seed');

// ─── SIGNING ───────────────────────────────────────────────────────────────
const QR_SECRET = 'scansafe-secure-qr-signing-key-2026-sha256';

function signToken(payload) {
  const b64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig  = crypto.createHmac('sha256', QR_SECRET).update(b64).digest('hex');
  return `${b64}.${sig}`;
}

function sha256(data) {
  const str = typeof data === 'string' ? data : JSON.stringify(data);
  return crypto.createHash('sha256').update(str).digest('hex');
}

// ─── HELPERS ───────────────────────────────────────────────────────────────
let _counter = Date.now();
function uid(prefix) {
  return `${prefix}-${_counter++}-${Math.random().toString(36).slice(2, 6)}`;
}

function ensureDir(d) { if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true }); }

function read(file, def = []) {
  const p = path.join(DATA_DIR, file);
  if (!fs.existsSync(p)) return def;
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return def; }
}

function write(file, data) {
  ensureDir(DATA_DIR);
  const tmp = path.join(DATA_DIR, file + '.tmp');
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, path.join(DATA_DIR, file));
  console.log(`  ✓ ${file}  (${Array.isArray(data) ? data.length : '?'} records)`);
}

// ─── RESET FLAG ────────────────────────────────────────────────────────────
const reset = process.argv.includes('--reset');
if (reset) {
  console.log('\n⚠️  --reset flag detected. Wiping data/ directory…');
  [
    'users.json','products.json','qr_items.json',
    'ownership_records.json','retail_transactions.json',
    'scan_logs.json','blockchain_ledger.json',
  ].forEach(f => { const p = path.join(DATA_DIR, f); if (fs.existsSync(p)) fs.unlinkSync(p); });
  console.log('  Done. Starting fresh.\n');
}

// ─── BACKUP ────────────────────────────────────────────────────────────────
ensureDir(BACKUP_DIR);
['users.json','products.json','qr_items.json'].forEach(f => {
  const src = path.join(DATA_DIR, f);
  if (fs.existsSync(src)) fs.copyFileSync(src, path.join(BACKUP_DIR, f + '.bak'));
});

// ─── LOAD EXISTING DATA ────────────────────────────────────────────────────
const users           = read('users.json',            []);
const products        = read('products.json',         []);
const qrItems         = read('qr_items.json',         []);
const ownershipRecs   = read('ownership_records.json',[]);
const retailTxns      = read('retail_transactions.json',[]);
const scanLogs        = read('scan_logs.json',        []);
const ledger          = read('blockchain_ledger.json', []);

function existsEmail(email) { return users.some(u => u.email.toLowerCase() === email.toLowerCase()); }

// ─── BLOCKCHAIN HELPER ─────────────────────────────────────────────────────
function addBlock(eventType, details) {
  const prevHash  = ledger.length ? ledger[ledger.length - 1].dataHash
                                   : '0'.repeat(64);
  const blockNumber = ledger.length + 1;
  const dataHash  = sha256({ eventType, details, blockNumber });
  ledger.push({
    id: uid('blk'),
    eventType,
    productId: details.productId || '',
    dataHash,
    previousHash: prevHash,
    blockNumber,
    timestamp: new Date().toISOString(),
    simulated: true,
    details,
  });
}

// ══════════════════════════════════════════════════════════════════════════
//  SAMPLE DATA DEFINITION
// ══════════════════════════════════════════════════════════════════════════

const NOW = new Date().toISOString();

// ──────────────────── USERS ────────────────────────────────────────────────
const PASS_HASH = bcrypt.hashSync('Demo@1234', 10);   // shared demo password

const rawUsers = [
  // ── Set A ──
  {
    id: uid('usr'), role: 'manufacturer',
    fullName: 'TechVault Electronics',
    email: 'admin@techvault.com',
    companyName: 'TechVault Electronics Pvt. Ltd.',
    registrationNumber: 'MFG-TV-2024-001',
    address: '12 Innovation Park, Bengaluru 560001',
    phone: '+91-9876543210',
    passwordHash: PASS_HASH, createdAt: NOW,
  },
  {
    id: uid('usr'), role: 'retailer',
    fullName: 'QuickMart Electronics',
    email: 'store@quickmart.in',
    shopName: 'QuickMart Electronics',
    shopAddress: 'Shop 7, Linking Road, Mumbai 400050',
    phone: '+91-9123456789',
    passwordHash: PASS_HASH, createdAt: NOW,
  },
  {
    id: uid('usr'), role: 'customer',
    fullName: 'Riya Sharma',
    email: 'riya.sharma@gmail.com',
    phone: '+91-9000111222',
    passwordHash: PASS_HASH, createdAt: NOW,
  },
  {
    id: uid('usr'), role: 'customer',
    fullName: 'Arjun Mehta',
    email: 'arjun.mehta@gmail.com',
    phone: '+91-9000333444',
    passwordHash: PASS_HASH, createdAt: NOW,
  },

  // ── Set B ──
  {
    id: uid('usr'), role: 'manufacturer',
    fullName: 'NovaBrand Industries',
    email: 'ops@novabrand.com',
    companyName: 'NovaBrand Industries Ltd.',
    registrationNumber: 'MFG-NB-2024-002',
    address: '45 Trade Zone, Pune 411001',
    phone: '+91-9988776655',
    passwordHash: PASS_HASH, createdAt: NOW,
  },
  {
    id: uid('usr'), role: 'retailer',
    fullName: 'TechZone Retail',
    email: 'sales@techzoneretail.com',
    shopName: 'TechZone Retail Hub',
    shopAddress: 'Plot 22, Cyber City, Gurugram 122002',
    phone: '+91-9811223344',
    passwordHash: PASS_HASH, createdAt: NOW,
  },
  {
    id: uid('usr'), role: 'customer',
    fullName: 'Sofia Reyes',
    email: 'sofia.reyes@outlook.com',
    phone: '+91-9700500600',
    passwordHash: PASS_HASH, createdAt: NOW,
  },
  {
    id: uid('usr'), role: 'customer',
    fullName: 'Marco Costa',
    email: 'marco.costa@yahoo.com',
    phone: '+91-9700700800',
    passwordHash: PASS_HASH, createdAt: NOW,
  },
];

// Only add users whose email doesn't already exist
const newUsers = rawUsers.filter(u => !existsEmail(u.email));
users.push(...newUsers);
console.log(`\n👤 Users: ${newUsers.length} new added (${rawUsers.length - newUsers.length} already existed)`);

// Resolve IDs for reference
function getUser(email) { return users.find(u => u.email === email); }

const mfgA = getUser('admin@techvault.com');
const mfgB = getUser('ops@novabrand.com');
const retA = getUser('store@quickmart.in');
const retB = getUser('sales@techzoneretail.com');
const cusA1 = getUser('riya.sharma@gmail.com');
const cusA2 = getUser('arjun.mehta@gmail.com');
const cusB1 = getUser('sofia.reyes@outlook.com');
const cusB2 = getUser('marco.costa@yahoo.com');

// ──────────────────── PRODUCTS ─────────────────────────────────────────────
function existsProduct(sku, mfgId) { return products.some(p => p.sku === sku && p.manufacturerId === mfgId); }

const rawProducts = [

  // ── Set A: TechVault Electronics ───────────────────────────────────────
  {
    id: uid('prod'),
    manufacturerId: mfgA.id,
    manufacturerName: mfgA.fullName,
    name: 'TechVault ProBud X1 Earbuds',
    category: 'Electronics',
    sku: 'TV-PROBUD-X1',
    description: 'Premium wireless earbuds with 30hr battery, ANC, and IPX5 water resistance.',
    batchId: 'BATCH-TV-2026-A',
    manufacturingDate: '2026-10-01',
    warrantyMonths: 12,
    quantity: 5,
  },
  {
    id: uid('prod'),
    manufacturerId: mfgA.id,
    manufacturerName: mfgA.fullName,
    name: 'TechVault SmartWatch S3',
    category: 'Electronics',
    sku: 'TV-WATCH-S3',
    description: 'AMOLED smart watch with health tracking, GPS, and 7-day battery life.',
    batchId: 'BATCH-TV-2026-B',
    manufacturingDate: '2026-10-15',
    warrantyMonths: 24,
    quantity: 3,
  },

  // ── Set B: NovaBrand Industries ────────────────────────────────────────
  {
    id: uid('prod'),
    manufacturerId: mfgB.id,
    manufacturerName: mfgB.fullName,
    name: 'NovaBrand AirPure 500 Purifier',
    category: 'Appliances',
    sku: 'NB-AIRPURE-500',
    description: 'HEPA H13 air purifier covering 500 sq ft, PM2.5 sensor, 3-stage filtration.',
    batchId: 'BATCH-NB-2026-A',
    manufacturingDate: '2026-09-20',
    warrantyMonths: 24,
    quantity: 4,
  },
  {
    id: uid('prod'),
    manufacturerId: mfgB.id,
    manufacturerName: mfgB.fullName,
    name: 'NovaBrand PowerDesk 65W Charger',
    category: 'Accessories',
    sku: 'NB-PWRDESK-65',
    description: 'GaN 65W 3-port desktop charger (2×USB-C + 1×USB-A), universal voltage.',
    batchId: 'BATCH-NB-2026-B',
    manufacturingDate: '2026-10-05',
    warrantyMonths: 12,
    quantity: 6,
  },
];

const newProducts = rawProducts.filter(p => !existsProduct(p.sku, p.manufacturerId));
newProducts.forEach(p => { p.createdAt = NOW; products.push(p); });
console.log(`📦 Products: ${newProducts.length} new added`);

// ──────────────────── QR ITEMS + BLOCKCHAIN ────────────────────────────────
let newQrCount = 0;

function makeQrItems(product, startStatus = 'manufactured') {
  const existing = qrItems.filter(q => q.productId === product.id);
  if (existing.length > 0) return existing; // already seeded

  const units = [];
  const ts = NOW;
  for (let i = 1; i <= product.quantity; i++) {
    const id = uid('unit');
    const serialNumber = `${product.sku}-${product.batchId}-${String(i).padStart(4,'0')}`;
    const unitCode = `SCANSAFE-${serialNumber}`;
    const payload = { unitId: id, productId: product.id, serialNumber, batchId: product.batchId, createdAt: ts };
    const qrToken = signToken(payload);
    units.push({
      id,
      productId: product.id,
      serialNumber,
      unitCode,
      qrToken,
      qrCodeDataUrl: `data:image/png;base64,PLACEHOLDER_${id}`,
      status: startStatus,
      createdAt: ts,
      scanCount: 0,
    });
  }

  qrItems.push(...units);
  newQrCount += units.length;

  addBlock('PRODUCT_REGISTERED', {
    productId: product.id,
    manufacturerId: product.manufacturerId,
    manufacturerName: product.manufacturerName,
    productName: product.name,
    sku: product.sku,
    batchId: product.batchId,
    quantity: product.quantity,
  });
  addBlock('QR_GENERATED', {
    productId: product.id,
    totalUnits: units.length,
    batchId: product.batchId,
    firstSerial: units[0].serialNumber,
    lastSerial: units[units.length - 1].serialNumber,
  });

  return units;
}

// ── Generate QR items for all new products
const unitsA1 = makeQrItems(newProducts.find(p => p.sku === 'TV-PROBUD-X1')  || products.find(p => p.sku === 'TV-PROBUD-X1'));
const unitsA2 = makeQrItems(newProducts.find(p => p.sku === 'TV-WATCH-S3')   || products.find(p => p.sku === 'TV-WATCH-S3'));
const unitsB1 = makeQrItems(newProducts.find(p => p.sku === 'NB-AIRPURE-500')|| products.find(p => p.sku === 'NB-AIRPURE-500'));
const unitsB2 = makeQrItems(newProducts.find(p => p.sku === 'NB-PWRDESK-65') || products.find(p => p.sku === 'NB-PWRDESK-65'));
console.log(`🔲 QR items: ${newQrCount} new generated`);

// ──────────────────── RETAIL TRANSACTIONS ─────────────────────────────────
function existsTxn(unitId) { return retailTxns.some(t => t.unitId === unitId); }

function makeRetailTxn(unit, retailer, purchasePrice, sellingPrice) {
  if (existsTxn(unit.id)) return null;

  const txn = {
    id: uid('rtx'),
    unitId: unit.id,
    productId: unit.productId,
    retailerId: retailer.id,
    retailerName: retailer.fullName,
    shopName: retailer.shopName,
    shopAddress: retailer.shopAddress,
    purchaseDate: '2026-11-01',
    purchasePrice,
    sellingPrice,
    quantity: 1,
    locationNotes: `Demo retail sale by ${retailer.shopName}`,
    createdAt: NOW,
  };
  retailTxns.push(txn);

  // Update unit status
  const idx = qrItems.findIndex(q => q.id === unit.id);
  if (idx !== -1) qrItems[idx].status = 'in_retail';

  addBlock('RETAIL_UPDATE', {
    unitId: unit.id,
    productId: unit.productId,
    retailerId: retailer.id,
    retailerName: retailer.fullName,
    shopName: retailer.shopName,
    purchaseDate: '2026-11-01',
    sellingPrice,
  });

  return txn;
}

// ── Retail Set A: QuickMart sells 2 ProBud + 1 SmartWatch
const rtxA1 = makeRetailTxn(unitsA1[0], retA, 2800, 3499);
const rtxA2 = makeRetailTxn(unitsA1[1], retA, 2800, 3499);
const rtxA3 = makeRetailTxn(unitsA2[0], retA, 7500, 9499);

// ── Retail Set B: TechZone sells 2 AirPure + 2 PowerDesk
const rtxB1 = makeRetailTxn(unitsB1[0], retB, 5500, 6999);
const rtxB2 = makeRetailTxn(unitsB1[1], retB, 5500, 6999);
const rtxB3 = makeRetailTxn(unitsB2[0], retB, 1800, 2299);
const rtxB4 = makeRetailTxn(unitsB2[1], retB, 1800, 2299);

console.log(`🛒 Retail transactions: ${[rtxA1,rtxA2,rtxA3,rtxB1,rtxB2,rtxB3,rtxB4].filter(Boolean).length} new`);

// ──────────────────── OWNERSHIP (CUSTOMER CLAIMS) ─────────────────────────
function existsOwnership(unitId, customerId) {
  return ownershipRecs.some(o => o.unitId === unitId && o.toCustomerId === customerId);
}

function claimOwnership(unit, customer, fromCustomer = null, notes = 'Initial ownership registration by customer') {
  if (!fromCustomer && ownershipRecs.some(o => o.unitId === unit.id)) return null; // already claimed initially
  if (fromCustomer && existsOwnership(unit.id, customer.id)) return null;

  const rec = {
    id: uid('own'),
    unitId: unit.id,
    productId: unit.productId,
    ...(fromCustomer ? { fromCustomerId: fromCustomer.id, fromCustomerName: fromCustomer.fullName } : {}),
    toCustomerId: customer.id,
    toCustomerName: customer.fullName,
    status: 'confirmed',
    requestedAt: NOW,
    confirmedAt: NOW,
    notes,
  };
  ownershipRecs.push(rec);

  // Update unit
  const idx = qrItems.findIndex(q => q.id === unit.id);
  if (idx !== -1) {
    qrItems[idx].currentOwnerId   = customer.id;
    qrItems[idx].currentOwnerName = customer.fullName;
    qrItems[idx].status = 'claimed';
  }

  addBlock('OWNERSHIP_REGISTERED', {
    unitId: unit.id,
    productId: unit.productId,
    customerId: customer.id,
    customerName: customer.fullName,
    serialNumber: unit.serialNumber,
  });

  return rec;
}

function transferOwnership(unit, fromCustomer, toCustomer, notes) {
  const prevOwnIdx = qrItems.findIndex(q => q.id === unit.id);
  if (prevOwnIdx !== -1 && qrItems[prevOwnIdx].currentOwnerId !== fromCustomer.id) {
    console.log(`  ⚠ Skipping transfer: ${fromCustomer.fullName} is not current owner of ${unit.serialNumber}`);
    return null;
  }

  const rec = {
    id: uid('own'),
    unitId: unit.id,
    productId: unit.productId,
    fromCustomerId: fromCustomer.id,
    fromCustomerName: fromCustomer.fullName,
    toCustomerId: toCustomer.id,
    toCustomerName: toCustomer.fullName,
    status: 'confirmed',
    requestedAt: NOW,
    confirmedAt: NOW,
    notes: notes || `Transferred from ${fromCustomer.fullName} to ${toCustomer.fullName}`,
  };
  ownershipRecs.push(rec);

  if (prevOwnIdx !== -1) {
    qrItems[prevOwnIdx].currentOwnerId   = toCustomer.id;
    qrItems[prevOwnIdx].currentOwnerName = toCustomer.fullName;
    qrItems[prevOwnIdx].status = 'claimed';
  }

  addBlock('OWNERSHIP_TRANSFERRED', {
    unitId: unit.id,
    productId: unit.productId,
    fromOwnerId: fromCustomer.id,
    fromOwnerName: fromCustomer.fullName,
    toOwnerId: toCustomer.id,
    toOwnerName: toCustomer.fullName,
    serialNumber: unit.serialNumber,
  });

  return rec;
}

// ── Set A: Riya claims ProBud #1, Arjun claims SmartWatch #1
// ── Then Riya transfers ProBud to Arjun
claimOwnership(unitsA1[0], cusA1);                     // Riya ← ProBud #1
claimOwnership(unitsA2[0], cusA2);                     // Arjun ← SmartWatch #1
transferOwnership(unitsA1[0], cusA1, cusA2,            // Riya → Arjun (ProBud)
  'Gifted to Arjun Mehta for birthday');

// ── Set B: Sofia claims AirPure #1, Marco claims PowerDesk #1
claimOwnership(unitsB1[0], cusB1);                     // Sofia ← AirPure #1
claimOwnership(unitsB2[0], cusB2);                     // Marco ← PowerDesk #1

console.log(`🏷  Ownership records: ${ownershipRecs.length} total`);

// ──────────────────── SCAN LOGS ────────────────────────────────────────────
function addScanLog(unit, scanner, result = 'authentic') {
  scanLogs.push({
    id: uid('scan'),
    unitId: unit.id,
    productId: unit.productId,
    scannedBy: scanner,
    result,
    ipAddress: '127.0.0.1',
    userAgent: 'Demo-Seeder/1.0',
    location: 'Demo Location',
    timestamp: NOW,
  });
  const idx = qrItems.findIndex(q => q.id === unit.id);
  if (idx !== -1) qrItems[idx].scanCount = (qrItems[idx].scanCount || 0) + 1;
}

// Simulate public scan verifications
addScanLog(unitsA1[0], 'public');
addScanLog(unitsA1[1], 'public');
addScanLog(unitsA2[0], cusA2.id);
addScanLog(unitsB1[0], cusB1.id);
addScanLog(unitsB2[0], cusB2.id);
console.log(`📡 Scan logs: ${scanLogs.length} total`);

// ══════════════════════════════════════════════════════════════════════════
//  WRITE ALL FILES
// ══════════════════════════════════════════════════════════════════════════
console.log('\n💾 Writing data files…');
write('users.json',              users);
write('products.json',           products);
write('qr_items.json',           qrItems);
write('ownership_records.json',  ownershipRecs);
write('retail_transactions.json',retailTxns);
write('scan_logs.json',          scanLogs);
write('blockchain_ledger.json',  ledger);

// ══════════════════════════════════════════════════════════════════════════
//  PRINT CREDENTIALS SUMMARY
// ══════════════════════════════════════════════════════════════════════════
console.log(`
╔══════════════════════════════════════════════════════════════════╗
║           SCANSAFE — DEMO LOGIN CREDENTIALS                      ║
║           All passwords: Demo@1234                               ║
╠══════════════════════════════════════════════════════════════════╣
║  ROLE           EMAIL                       SET                  ║
╠══════════════════════════════════════════════════════════════════╣
║  Manufacturer   admin@techvault.com          Set A               ║
║  Manufacturer   ops@novabrand.com            Set B               ║
║  Retailer       store@quickmart.in           Set A               ║
║  Retailer       sales@techzoneretail.com     Set B               ║
║  Customer       riya.sharma@gmail.com        Set A               ║
║  Customer       arjun.mehta@gmail.com        Set A               ║
║  Customer       sofia.reyes@outlook.com      Set B               ║
║  Customer       marco.costa@yahoo.com        Set B               ║
╚══════════════════════════════════════════════════════════════════╝

Blockchain events recorded : ${ledger.length}
QR items total             : ${qrItems.length}
Ownership chain (Set A)    : Riya → Arjun (ProBud X1 gifted)
Ownership chain (Set B)    : Sofia owns AirPure | Marco owns PowerDesk

✅  Seed complete! Start the app:  npm run dev
`);
