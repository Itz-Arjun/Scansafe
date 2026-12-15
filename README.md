# ScanSafe – QR-Based Product Authentication, Traceability and Ownership Management System

ScanSafe is a professional web application designed to eliminate counterfeit products through cryptographically signed QR code product authentication and complete end-to-end supply-chain traceability.

---

## 🛡️ Key System Highlights

- **Cryptographic Anti-Counterfeiting**: Every physical product registered by a manufacturer receives an individual QR code with an HMAC-SHA256 digital signature. Cloned or tampered QR codes are immediately flagged as invalid.
- **Supply-Chain Traceability**: Chronologically tracks each unit through three stages:
  1. **Manufacturing Stage**: Manufacturer details, custom product name, category, SKU, batch ID, manufacturing date, warranty duration, and individual unit serials.
  2. **Retail Distribution Stage**: Retailer shop name, shop address, purchase date, purchase price, selling price, and stock location. Retailers cannot alter manufacturer data or generate manufacturer QR codes.
  3. **Customer Ownership Stage**: Ownership registration, current owner, previous owners, and secure customer-to-customer ownership transfers. Historical ledger is permanently preserved.
- **Public Product Verification**: Instant browser-based camera QR scanning and manual token verification without requiring login or an app.
- **Customer Privacy Guarantee**: Public verification strictly protects customer privacy. Customer email addresses, phone numbers, and internal IDs are never exposed on public scans.
- **Duplicate & Suspicious Scan Heuristics**: Distinguishes between normal customer/retailer scans and fraudulent activity (e.g., rapid burst scans or impossible geographic location conflicts).
- **Blockchain Transparency**: Supports optional EVM/Ethereum integration via ethers.js. When no live RPC is configured, explicitly identifies the ledger as a simulated cryptographic SHA-256 chain.
- **Zero AI / ML**: Uses deterministic cryptographic hashing and verifiable server-side rules.

---

## 🛠️ Technology Stack

- **Frontend**: Next.js 14 (Pages Router compatible with Next.js 13), React 18, TypeScript.
- **Backend**: Next.js API Routes, Node.js.
- **Styling**: Modular CSS with Dark & Light theme switching, following black, grey, and yellow branding.
- **Authentication**: JWT sessions in HttpOnly cookies, bcrypt password hashing, sliding-window rate limiting.
- **QR Code Engine**: `qrcode` (high-resolution base64 PNG rendering) and `html5-qrcode` (browser webcam & device camera scanning).
- **Export & Archiving**: `jszip` (bulk QR code ZIP packaging).
- **Security & Signatures**: Node.js `crypto` (HMAC-SHA256 constant-time signature verification, SHA-256 block hashing).
- **Data Storage**: File-based atomic JSON storage layer (`data/*.json`), designed with repository interfaces for seamless PostgreSQL migration.
- **Blockchain**: `ethers.js` integration with transparent live/simulated state disclosure.

---

## 📂 Project Architecture

```
scansafe/
├── components/
│   ├── Layout.tsx               # Main page layout with theme toggle & footer
│   ├── LifecycleTimeline.tsx    # Chronological 3-stage lifecycle visualizer
│   ├── Navbar.tsx               # Sticky brand header & role-based shortcuts
│   └── QRScannerModal.tsx       # Live camera viewfinder & scan decoder
├── data/                        # Persistent atomic JSON database
│   ├── users.json
│   ├── products.json
│   ├── qr_items.json
│   ├── retail_transactions.json
│   ├── ownership_records.json
│   ├── scan_logs.json
│   └── blockchain_ledger.json
├── lib/
│   ├── auth.ts                  # bcrypt hashing, JWT tokens, HttpOnly cookie helpers
│   ├── blockchain.ts            # ethers.js integration & cryptographic hash ledger
│   ├── crypto.ts                # HMAC-SHA256 QR signing & verification algorithms
│   ├── db.ts                    # Repository pattern data access layer
│   ├── fraudDetection.ts        # Duplicate & suspicious scan pattern heuristics
│   └── rateLimit.ts             # In-memory sliding window rate limiter
├── pages/
│   ├── api/
│   │   ├── auth/                # register, login, logout, me
│   │   ├── manufacturer/        # products, alerts, download-bulk
│   │   ├── retailer/            # scan, transaction
│   │   ├── customer/            # verify-and-claim, products, transfer
│   │   └── verify.ts            # Public verification API (No login required)
│   ├── _app.tsx                 # App wrapper & global CSS
│   ├── index.tsx                # Homepage (Brand, tagline, Public Verify, Login)
│   ├── login.tsx                # Common Login & Register for 3 roles
│   ├── verify.tsx               # Public Product Verification page
│   ├── manufacturer/index.tsx   # Manufacturer Dashboard
│   ├── retailer/index.tsx       # Retailer Dashboard
│   └── customer/index.tsx       # Customer Dashboard & Vault
├── scripts/
│   └── verify_system.js         # Automated security & cryptographic test suite
├── styles/
│   └── globals.css              # Dark/Light theme CSS variables, cards, buttons
├── types/
│   └── index.ts                 # TypeScript interfaces and domain models
├── package.json
└── tsconfig.json
```

---

## 🚀 Getting Started

### 1. Installation

Ensure Node.js 18+ is installed.

```bash
npm install
```

### 2. Environment Variables

Create `.env.local` (or copy from `.env.example`):

```env
JWT_SECRET=scansafe_jwt_super_secret_local_dev_key_2026
QR_SIGNING_SECRET=scansafe_qr_hmac_sha256_local_dev_key_2026

# Optional Real Blockchain Configuration:
# BLOCKCHAIN_RPC_URL=https://mainnet.infura.io/v3/your-api-key
# BLOCKCHAIN_CONTRACT_ADDRESS=0x...
# BLOCKCHAIN_PRIVATE_KEY=0x...
```

### 3. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Build for Production

```bash
npm run build
npm start
```

### 5. Run Verification Test Suite

```bash
node scripts/verify_system.js
```

---

## 🔄 Complete Expected Workflow

```mermaid
flowchart TD
    A["1. Manufacturer Registers Product"] --> B["2. ScanSafe Generates N Unique HMAC-Signed QR Codes"]
    B --> C["3. Bulk ZIP Download or Print QRs"]
    C --> D["4. Retailer Scans QR & Records Stocking Info"]
    D --> E["5. Customer Verifies QR via Camera/Public Verify"]
    E --> F["6. Customer Registers Product Ownership"]
    F --> G["7. Customer Transfers Ownership (Preserving Ledger)"]
    G --> H["8. Duplicate Scans Flagged by Suspicion Heuristics"]
```

1. **Manufacturer**:
   - Registers product with custom name (unrestricted text input), category, SKU, batch ID, manufacturing date, warranty months, and quantity $N$.
   - System generates $N$ unique units, each with a unique serial number and cryptographic HMAC-SHA256 signature.
   - Manufacturer views QRs or downloads all QRs as a ZIP archive containing individual PNG files.
2. **Retailer**:
   - Scans manufacturer QR code.
   - Inspects immutable manufacturer details.
   - Records retail purchase date, purchase price, selling price, and store location notes.
3. **Public User / Buyer**:
   - Navigates to `/verify` without logging in.
   - Scans with camera or pastes token string.
   - Instantly sees whether product is Authentic, Invalid (tampered), Unregistered, or Suspicious.
   - Customer personal contact info is strictly masked for privacy.
4. **Customer**:
   - Logs in under Customer role.
   - Scans QR and clicks "Register Ownership Now" to activate warranty in their Vault.
   - Can securely transfer ownership to another customer email with full ledger tracking.
