# ScanSafe — Demo Credentials & Sample Data Reference
> **All accounts use the same password: `Demo@1234`**
> Run `node scripts/seed_demo_data.js` to populate the database.
> Run `node scripts/seed_demo_data.js --reset` to wipe and re-seed from scratch.

---

## 🔐 Login Credentials

### 🏭 Manufacturers (2 accounts)

| Set | Company Name | Email | Password |
|-----|---|---|---|
| **Set A** | TechVault Electronics Pvt. Ltd. | `admin@techvault.com` | `Demo@1234` |
| **Set B** | NovaBrand Industries Ltd. | `ops@novabrand.com` | `Demo@1234` |

### 🏪 Retailers (2 accounts)

| Set | Shop Name | Email | Password |
|-----|---|---|---|
| **Set A** | QuickMart Electronics | `store@quickmart.in` | `Demo@1234` |
| **Set B** | TechZone Retail Hub | `sales@techzoneretail.com` | `Demo@1234` |

### 👤 Customers (4 accounts)

| Set | Name | Email | Password |
|-----|---|---|---|
| **Set A** | Riya Sharma | `riya.sharma@gmail.com` | `Demo@1234` |
| **Set A** | Arjun Mehta | `arjun.mehta@gmail.com` | ``1`` |
| **Set B** | Sofia Reyes | `sofia.reyes@outlook.com` | `Demo@1234` |
| **Set B** | Marco Costa | `marco.costa@yahoo.com` | `Demo@1234` |

---

## 📦 Products & QR Codes

### Set A — TechVault Electronics

| Product | SKU | Batch | Units | Category | Warranty |
|---|---|---|---|---|---|
| TechVault ProBud X1 Earbuds | `TV-PROBUD-X1` | BATCH-TV-2026-A | 5 | Electronics | 12 months |
| TechVault SmartWatch S3 | `TV-WATCH-S3` | BATCH-TV-2026-B | 3 | Electronics | 24 months |

**Serial Numbers (ProBud X1):**
- `TV-PROBUD-X1-BATCH-TV-2026-A-0001` ← owned by **Arjun Mehta** (transferred from Riya)
- `TV-PROBUD-X1-BATCH-TV-2026-A-0002` ← in retail at QuickMart
- `TV-PROBUD-X1-BATCH-TV-2026-A-0003` to `0005` ← manufactured / available

**Serial Numbers (SmartWatch S3):**
- `TV-WATCH-S3-BATCH-TV-2026-B-0001` ← owned by **Arjun Mehta**
- `TV-WATCH-S3-BATCH-TV-2026-B-0002` to `0003` ← manufactured / available

---

### Set B — NovaBrand Industries

| Product | SKU | Batch | Units | Category | Warranty |
|---|---|---|---|---|---|
| NovaBrand AirPure 500 Purifier | `NB-AIRPURE-500` | BATCH-NB-2026-A | 4 | Appliances | 24 months |
| NovaBrand PowerDesk 65W Charger | `NB-PWRDESK-65` | BATCH-NB-2026-B | 6 | Accessories | 12 months |

**Serial Numbers (AirPure 500):**
- `NB-AIRPURE-500-BATCH-NB-2026-A-0001` ← owned by **Sofia Reyes**
- `NB-AIRPURE-500-BATCH-NB-2026-A-0002` ← in retail at TechZone
- `NB-AIRPURE-500-BATCH-NB-2026-A-0003` to `0004` ← manufactured / available

**Serial Numbers (PowerDesk 65W):**
- `NB-PWRDESK-65-BATCH-NB-2026-B-0001` ← owned by **Marco Costa**
- `NB-PWRDESK-65-BATCH-NB-2026-B-0002` ← in retail at TechZone
- `NB-PWRDESK-65-BATCH-NB-2026-B-0003` to `0006` ← manufactured / available

---

## 🔄 Ownership Chain (Demo Story)

```
SET A STORY:
  Riya Sharma buys ProBud X1 Unit #1 from QuickMart → claims ownership
  Riya gifts it to Arjun Mehta for his birthday → ownership transferred
  Arjun also buys SmartWatch S3 Unit #1 → claims ownership
  
  ProBud X1 #1 ownership history: (none) → Riya Sharma → Arjun Mehta

SET B STORY:
  Sofia Reyes buys AirPure 500 Unit #1 from TechZone → claims ownership
  Marco Costa buys PowerDesk 65W Unit #1 from TechZone → claims ownership
  
  Both products are still with original buyers (no transfer yet)
```

---

## 🛒 Retail Transactions

| Retailer | Product | Unit Serial | Buy Price | Sell Price |
|---|---|---|---|---|
| QuickMart Electronics | ProBud X1 | `...A-0001` | ₹2,800 | ₹3,499 |
| QuickMart Electronics | ProBud X1 | `...A-0002` | ₹2,800 | ₹3,499 |
| QuickMart Electronics | SmartWatch S3 | `...B-0001` | ₹7,500 | ₹9,499 |
| TechZone Retail Hub | AirPure 500 | `...A-0001` | ₹5,500 | ₹6,999 |
| TechZone Retail Hub | AirPure 500 | `...A-0002` | ₹5,500 | ₹6,999 |
| TechZone Retail Hub | PowerDesk 65W | `...B-0001` | ₹1,800 | ₹2,299 |
| TechZone Retail Hub | PowerDesk 65W | `...B-0002` | ₹1,800 | ₹2,299 |

---

## ⛓️ Blockchain Ledger Events

After seeding you will have **34 blockchain blocks** (14 from previous QA + 20 from seed):

| Event Type | Description |
|---|---|
| `PRODUCT_REGISTERED` | 4 new products registered (2 per manufacturer) |
| `QR_GENERATED` | 4 QR batches generated (5+3+4+6 units) |
| `RETAIL_UPDATE` | 7 retail transactions recorded |
| `OWNERSHIP_REGISTERED` | 4 initial customer claims |
| `OWNERSHIP_TRANSFERRED` | 1 transfer (Riya → Arjun for ProBud X1) |

---

## 🗂️ Data File Summary (after seeding)

| File | Records | Description |
|---|---|---|
| `data/users.json` | 14 | 6 original + 8 new demo users |
| `data/products.json` | 8 | 4 original + 4 new demo products |
| `data/qr_items.json` | 125 | 107 original + 18 new QR units |
| `data/ownership_records.json` | 8 | 3 original + 5 new ownership events |
| `data/retail_transactions.json` | 8 | 1 original + 7 new transactions |
| `data/scan_logs.json` | 22 | 17 original + 5 new scan events |
| `data/blockchain_ledger.json` | 34 | 14 original + 20 new events |

---

## 🚀 Quick Start for Demo Day

```bash
# 1. Fresh seed (first time or after reset)
node scripts/seed_demo_data.js

# 2. Start the application
npm run dev

# 3. Open browser
http://localhost:3000
```

### Demo Flow Suggestions

**Flow 1 — Manufacturer Demo**
1. Login as `admin@techvault.com` / `Demo@1234`
2. View products: ProBud X1 (5 units) and SmartWatch S3 (3 units)
3. Register a new product — QR codes auto-generate
4. Download QR codes for printing

**Flow 2 — Retailer Demo**
1. Login as `store@quickmart.in` / `Demo@1234`
2. View existing retail transactions (3 already recorded)
3. Scan a QR code (use "in_retail" unit) and record a new transaction

**Flow 3 — Customer Demo**
1. Login as `riya.sharma@gmail.com` / `Demo@1234`
2. Scan ProBud X1 QR and verify authenticity
3. View ownership history (Riya → Arjun transfer already recorded)

**Flow 4 — Public Verification (No Login)**
1. Click "Verify Product" on homepage
2. Paste any `qrToken` from `data/qr_items.json`
3. See: Product details, manufacturer info, supply chain timeline

---

> **Script location:** `scripts/seed_demo_data.js`  
> **Credentials file:** `DEMO_CREDENTIALS.md` (this file)
