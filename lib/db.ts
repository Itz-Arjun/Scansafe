import fs from 'fs';
import path from 'path';
import {
  User,
  Product,
  QRItem,
  RetailTransaction,
  OwnershipRecord,
  ScanLog,
  BlockchainEvent,
} from '@/types';

const DATA_DIR = path.join(process.cwd(), 'data');

function ensureDataDirectory() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readJsonFile<T>(filename: string, defaultValue: T): T {
  ensureDataDirectory();
  const filePath = path.join(DATA_DIR, filename);
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify(defaultValue, null, 2), 'utf-8');
    return defaultValue;
  }
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(raw) as T;
  } catch (err) {
    console.error(`Error reading ${filename}, resetting to default:`, err);
    return defaultValue;
  }
}

function writeJsonFile<T>(filename: string, data: T): void {
  ensureDataDirectory();
  const filePath = path.join(DATA_DIR, filename);
  const tempPath = path.join(DATA_DIR, `${filename}.tmp`);
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tempPath, filePath);
}

// ----------------- USER REPOSITORY -----------------
export const UserRepository = {
  getAll(): User[] {
    return readJsonFile<User[]>('users.json', []);
  },
  findById(id: string): User | undefined {
    return this.getAll().find((u) => u.id === id);
  },
  findByEmail(email: string): User | undefined {
    return this.getAll().find((u) => u.email.toLowerCase() === email.toLowerCase());
  },
  create(user: User): User {
    const users = this.getAll();
    users.push(user);
    writeJsonFile('users.json', users);
    return user;
  },
  update(id: string, updates: Partial<User>): User | undefined {
    const users = this.getAll();
    const index = users.findIndex((u) => u.id === id);
    if (index === -1) return undefined;
    users[index] = { ...users[index], ...updates };
    writeJsonFile('users.json', users);
    return users[index];
  },
};

// ----------------- PRODUCT REPOSITORY -----------------
export const ProductRepository = {
  getAll(): Product[] {
    return readJsonFile<Product[]>('products.json', []);
  },
  findById(id: string): Product | undefined {
    return this.getAll().find((p) => p.id === id);
  },
  findByManufacturer(manufacturerId: string): Product[] {
    return this.getAll().filter((p) => p.manufacturerId === manufacturerId);
  },
  create(product: Product): Product {
    const products = this.getAll();
    products.push(product);
    writeJsonFile('products.json', products);
    return product;
  },
};

// ----------------- QR ITEM REPOSITORY -----------------
export const QRItemRepository = {
  getAll(): QRItem[] {
    return readJsonFile<QRItem[]>('qr_items.json', []);
  },
  findById(id: string): QRItem | undefined {
    return this.getAll().find((item) => item.id === id);
  },
  findByToken(token: string): QRItem | undefined {
    return this.getAll().find((item) => item.qrToken === token);
  },
  findByProductId(productId: string): QRItem[] {
    return this.getAll().filter((item) => item.productId === productId);
  },
  findByOwner(ownerId: string): QRItem[] {
    return this.getAll().filter((item) => item.currentOwnerId === ownerId);
  },
  createMany(items: QRItem[]): QRItem[] {
    const all = this.getAll();
    all.push(...items);
    writeJsonFile('qr_items.json', all);
    return items;
  },
  update(id: string, updates: Partial<QRItem>): QRItem | undefined {
    const all = this.getAll();
    const index = all.findIndex((i) => i.id === id);
    if (index === -1) return undefined;
    all[index] = { ...all[index], ...updates };
    writeJsonFile('qr_items.json', all);
    return all[index];
  },
  incrementScan(id: string): QRItem | undefined {
    const all = this.getAll();
    const index = all.findIndex((i) => i.id === id);
    if (index === -1) return undefined;
    all[index].scanCount = (all[index].scanCount || 0) + 1;
    all[index].lastScannedAt = new Date().toISOString();
    writeJsonFile('qr_items.json', all);
    return all[index];
  },
};

// ----------------- RETAIL TRANSACTIONS -----------------
export const RetailRepository = {
  getAll(): RetailTransaction[] {
    return readJsonFile<RetailTransaction[]>('retail_transactions.json', []);
  },
  findByUnitId(unitId: string): RetailTransaction | undefined {
    return this.getAll().find((t) => t.unitId === unitId);
  },
  findByRetailer(retailerId: string): RetailTransaction[] {
    return this.getAll().filter((t) => t.retailerId === retailerId);
  },
  create(tx: RetailTransaction): RetailTransaction {
    const all = this.getAll();
    all.push(tx);
    writeJsonFile('retail_transactions.json', all);
    return tx;
  },
};

// ----------------- OWNERSHIP RECORDS -----------------
export const OwnershipRepository = {
  getAll(): OwnershipRecord[] {
    return readJsonFile<OwnershipRecord[]>('ownership_records.json', []);
  },
  findByUnitId(unitId: string): OwnershipRecord[] {
    return this.getAll().filter((r) => r.unitId === unitId);
  },
  findByCustomer(customerId: string): OwnershipRecord[] {
    return this.getAll().filter(
      (r) => r.toCustomerId === customerId || r.fromCustomerId === customerId
    );
  },
  findPendingForCustomer(customerId: string): OwnershipRecord[] {
    return this.getAll().filter(
      (r) => r.toCustomerId === customerId && r.status === 'pending'
    );
  },
  create(record: OwnershipRecord): OwnershipRecord {
    const all = this.getAll();
    all.push(record);
    writeJsonFile('ownership_records.json', all);
    return record;
  },
  update(id: string, updates: Partial<OwnershipRecord>): OwnershipRecord | undefined {
    const all = this.getAll();
    const index = all.findIndex((r) => r.id === id);
    if (index === -1) return undefined;
    all[index] = { ...all[index], ...updates };
    writeJsonFile('ownership_records.json', all);
    return all[index];
  },
};

// ----------------- SCAN LOGS & DUPLICATE DETECTION -----------------
export const ScanLogRepository = {
  getAll(): ScanLog[] {
    return readJsonFile<ScanLog[]>('scan_logs.json', []);
  },
  findByUnitId(unitId: string): ScanLog[] {
    return this.getAll().filter((log) => log.unitId === unitId);
  },
  getSuspiciousLogs(): ScanLog[] {
    return this.getAll().filter((log) => log.isSuspicious);
  },
  create(log: ScanLog): ScanLog {
    const all = this.getAll();
    all.push(log);
    writeJsonFile('scan_logs.json', all);
    return log;
  },
};

// ----------------- BLOCKCHAIN LEDGER -----------------
export const BlockchainRepository = {
  getAll(): BlockchainEvent[] {
    return readJsonFile<BlockchainEvent[]>('blockchain_ledger.json', []);
  },
  findByUnitId(unitId: string): BlockchainEvent[] {
    return this.getAll().filter((e) => e.unitId === unitId);
  },
  getLatest(): BlockchainEvent | undefined {
    const all = this.getAll();
    return all.length > 0 ? all[all.length - 1] : undefined;
  },
  append(event: BlockchainEvent): BlockchainEvent {
    const all = this.getAll();
    all.push(event);
    writeJsonFile('blockchain_ledger.json', all);
    return event;
  },
};
