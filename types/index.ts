export type UserRole = 'manufacturer' | 'retailer' | 'customer';

export interface User {
  id: string;
  fullName: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  shopName?: string;
  phone?: string;
  shopAddress?: string;
  createdAt: string;
}

export type ProductCategory =
  | 'Electronics'
  | 'Clothing'
  | 'Cosmetics'
  | 'Home appliances'
  | 'Accessories'
  | 'Other';

export interface Product {
  id: string;
  manufacturerId: string;
  manufacturerName: string;
  name: string;
  category: ProductCategory;
  sku: string;
  description: string;
  imageUrl?: string;
  batchId: string;
  manufacturingDate: string;
  warrantyMonths: number;
  quantity: number;
  createdAt: string;
}

export type UnitStatus = 'manufactured' | 'in_retail' | 'sold' | 'claimed';

export interface QRItem {
  id: string; // unit ID
  productId: string;
  serialNumber: string; // unique item serial, e.g. SN-BATCH-001
  unitCode: string; // human readable identifier
  qrToken: string; // cryptographically signed token string
  qrCodeDataUrl: string; // generated QR code image (base64 data URL)
  status: UnitStatus;
  currentOwnerId?: string;
  currentOwnerName?: string;
  createdAt: string;
  lastScannedAt?: string;
  scanCount: number;
}

export interface RetailTransaction {
  id: string;
  unitId: string;
  productId: string;
  retailerId: string;
  retailerName: string;
  shopName: string;
  shopAddress: string;
  purchaseDate: string;
  purchasePrice: number;
  sellingPrice: number;
  quantity: number;
  locationNotes?: string;
  createdAt: string;
}

export type TransferStatus = 'confirmed' | 'pending' | 'cancelled';

export interface OwnershipRecord {
  id: string;
  unitId: string;
  productId: string;
  fromCustomerId?: string;
  fromCustomerName?: string;
  toCustomerId: string;
  toCustomerName: string;
  status: TransferStatus;
  requestedAt: string;
  confirmedAt?: string;
  notes?: string;
}

export interface ScanLog {
  id: string;
  unitId?: string;
  token?: string;
  scannedAt: string;
  role: string;
  ipAddress?: string;
  userAgent?: string;
  location?: string;
  isSuspicious: boolean;
  suspicionReason?: string;
}

export interface BlockchainEvent {
  id: string;
  eventType: 'PRODUCT_REGISTERED' | 'QR_GENERATED' | 'RETAIL_UPDATE' | 'OWNERSHIP_CLAIMED' | 'OWNERSHIP_TRANSFERRED';
  unitId?: string;
  productId?: string;
  dataHash: string;
  previousHash: string;
  blockNumber: number;
  timestamp: string;
  simulated: boolean;
  txHash?: string;
  details?: Record<string, any>;
}

export interface PublicVerificationResult {
  status: 'authentic' | 'invalid' | 'unregistered' | 'suspicious';
  message: string;
  product?: {
    name: string;
    category: ProductCategory;
    sku: string;
    description: string;
    imageUrl?: string;
    batchId: string;
    manufacturingDate: string;
    warrantyMonths: number;
    manufacturerName: string;
    unitSerial: string;
    unitStatus: UnitStatus;
    isOwned: boolean;
  };
  retailer?: {
    shopName: string;
    shopAddress: string;
    purchaseDate: string;
    sellingPrice?: number;
    locationNotes?: string;
  };
  lifecycle: {
    manufacturedDate: string;
    manufacturerName: string;
    retailDate?: string;
    retailerName?: string;
    ownershipStatus: string;
    ownershipRegisteredDate?: string;
  };
  blockchain: {
    status: 'real' | 'simulated';
    latestHash: string;
    blockNumber: number;
    disclaimer: string;
  };
  suspicionDetails?: {
    warning: string;
    scanCount: number;
    lastScannedAt?: string;
  };
}
