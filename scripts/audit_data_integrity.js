const fs = require('fs');

const users = JSON.parse(fs.readFileSync('data/users.json', 'utf8'));
const products = JSON.parse(fs.readFileSync('data/products.json', 'utf8'));
const qrItems = JSON.parse(fs.readFileSync('data/qr_items.json', 'utf8'));
const retail = JSON.parse(fs.readFileSync('data/retail_transactions.json', 'utf8'));
const ownership = JSON.parse(fs.readFileSync('data/ownership_records.json', 'utf8'));
const blockchain = JSON.parse(fs.readFileSync('data/blockchain_ledger.json', 'utf8'));
const scanLogs = JSON.parse(fs.readFileSync('data/scan_logs.json', 'utf8'));

console.log('=== DATA INTEGRITY AUDIT ===');
console.log('Users:', users.length);
console.log('Products:', products.length);
console.log('QR Units:', qrItems.length);
console.log('Retail Txns:', retail.length);
console.log('Ownership Records:', ownership.length);
console.log('Blockchain Blocks:', blockchain.length);
console.log('Scan Logs:', scanLogs.length);

let errors = [];

// 1. Check Product -> Manufacturer relationship
const userIds = new Set(users.map(u => u.id));
products.forEach(p => {
  if (!userIds.has(p.manufacturerId)) {
    errors.push('Product ' + p.id + ' has invalid manufacturerId: ' + p.manufacturerId);
  }
});

// 2. Check QRItem -> Product relationship
const productIds = new Set(products.map(p => p.id));
qrItems.forEach(q => {
  if (!productIds.has(q.productId)) {
    errors.push('QRItem ' + q.id + ' points to non-existent productId: ' + q.productId);
  }
  if (q.currentOwnerId && !userIds.has(q.currentOwnerId)) {
    errors.push('QRItem ' + q.id + ' has invalid currentOwnerId: ' + q.currentOwnerId);
  }
});

// 3. Check Retail -> Unit & Product & Retailer
const qrIds = new Set(qrItems.map(q => q.id));
retail.forEach(r => {
  if (!qrIds.has(r.unitId)) {
    errors.push('Retail Tx ' + r.id + ' points to non-existent unitId: ' + r.unitId);
  }
  if (!productIds.has(r.productId)) {
    errors.push('Retail Tx ' + r.id + ' points to non-existent productId: ' + r.productId);
  }
  if (!userIds.has(r.retailerId)) {
    errors.push('Retail Tx ' + r.id + ' has invalid retailerId: ' + r.retailerId);
  }
});

// 4. Check Ownership -> Unit & Customer
ownership.forEach(o => {
  if (!qrIds.has(o.unitId)) {
    errors.push('Ownership ' + o.id + ' points to non-existent unitId: ' + o.unitId);
  }
  if (o.fromCustomerId && !userIds.has(o.fromCustomerId)) {
    errors.push('Ownership ' + o.id + ' has invalid fromCustomerId: ' + o.fromCustomerId);
  }
  if (!userIds.has(o.toCustomerId)) {
    errors.push('Ownership ' + o.id + ' has invalid toCustomerId: ' + o.toCustomerId);
  }
});

// 5. Check Password storage
const unhashedUsers = users.filter(u => !(u.passwordHash || '').startsWith('$2'));
if (unhashedUsers.length > 0) {
  errors.push('Found ' + unhashedUsers.length + ' users without bcrypt password hashes!');
}

// 6. Check Duplicate Emails
const emails = users.map(u => u.email.toLowerCase());
const duplicateEmails = emails.filter((item, index) => emails.indexOf(item) !== index);
if (duplicateEmails.length > 0) {
  errors.push('Duplicate emails detected: ' + duplicateEmails.join(', '));
}

console.log('\n=== AUDIT RESULTS ===');
if (errors.length === 0) {
  console.log('STATUS: ZERO DATA CORRUPTION OR ORPHANED REFERENCES DETECTED. (100% CLEAN)');
} else {
  console.log('ERRORS FOUND (' + errors.length + '):');
  errors.forEach(e => console.log(' - ' + e));
}
