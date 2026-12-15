import os
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether, HRFlowable
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch

pdf_path = r"d:\practice\sacnsafe\ScanSafe_Technical_Architecture_Document.pdf"

doc = SimpleDocTemplate(
    pdf_path,
    pagesize=A4,
    leftMargin=36,
    rightMargin=36,
    topMargin=36,
    bottomMargin=36
)

styles = getSampleStyleSheet()

# Color Palette
primary_color = colors.HexColor("#0F172A")      # Charcoal dark
brand_green = colors.HexColor("#166534")        # Deep forest green
brand_lime = colors.HexColor("#84CC16")         # Luminous green
accent_blue = colors.HexColor("#0284C7")        # Cyan/Blue
card_bg = colors.HexColor("#F8FAFC")            # Soft surface
border_color = colors.HexColor("#CBD5E1")       # Slate border
code_bg = colors.HexColor("#1E2022")            # Dark terminal code bg

title_style = ParagraphStyle(
    'TechTitle',
    parent=styles['Heading1'],
    fontName='Helvetica-Bold',
    fontSize=20,
    leading=24,
    textColor=primary_color,
    spaceAfter=4,
)

tagline_style = ParagraphStyle(
    'TechTagline',
    parent=styles['Normal'],
    fontName='Helvetica-Bold',
    fontSize=10,
    leading=14,
    textColor=brand_green,
    spaceAfter=10,
)

h1_style = ParagraphStyle(
    'TechH1',
    parent=styles['Heading2'],
    fontName='Helvetica-Bold',
    fontSize=13,
    leading=17,
    textColor=brand_green,
    spaceBefore=12,
    spaceAfter=5,
    keepWithNext=True,
)

h2_style = ParagraphStyle(
    'TechH2',
    parent=styles['Heading3'],
    fontName='Helvetica-Bold',
    fontSize=10.5,
    leading=14,
    textColor=accent_blue,
    spaceBefore=8,
    spaceAfter=4,
    keepWithNext=True,
)

body_style = ParagraphStyle(
    'TechBody',
    parent=styles['Normal'],
    fontName='Helvetica',
    fontSize=9,
    leading=13,
    textColor=primary_color,
    spaceAfter=5,
)

bullet_style = ParagraphStyle(
    'TechBullet',
    parent=body_style,
    leftIndent=12,
    firstLineIndent=-8,
    spaceAfter=3,
)

code_style = ParagraphStyle(
    'TechCode',
    parent=body_style,
    fontName='Courier',
    fontSize=8,
    leading=10.5,
    textColor=colors.HexColor("#0F172A"),
    spaceAfter=3,
)

table_text = ParagraphStyle(
    'TechTableText',
    parent=body_style,
    fontSize=8,
    leading=11,
    spaceAfter=0,
)

table_header = ParagraphStyle(
    'TechTableHeader',
    parent=body_style,
    fontName='Helvetica-Bold',
    fontSize=8.5,
    leading=11.5,
    textColor=primary_color,
    spaceAfter=0,
)

story = []

# Title & Meta Header
story.append(Paragraph("⚙️ SCANSAFE — Complete Technical Architecture Document", title_style))
story.append(Paragraph("Full-Stack Specification: System Architecture, API Contracts, Data Schemas, Crypto Logic & Runtime Environment", tagline_style))
story.append(HRFlowable(width="100%", thickness=2, color=brand_lime, spaceAfter=10))

# 1. System Runtime & Environment
story.append(Paragraph("1. System Runtime, Venue & Port Configuration", h1_style))

env_table_data = [
    [Paragraph("<b>Parameter</b>", table_header), Paragraph("<b>Specification & Value</b>", table_header), Paragraph("<b>Description & Purpose</b>", table_header)],
    [Paragraph("<b>Framework / Runtime</b>", table_text), Paragraph("Next.js 14.2.35 &bull; Node.js v24.22.0 &bull; React 18.2", table_text), Paragraph("Pages Router hybrid SSR, Static Pre-rendering & Serverless API Routes.", table_text)],
    [Paragraph("<b>Language / Compiler</b>", table_text), Paragraph("TypeScript 5.4.2 (strict mode: true)", table_text), Paragraph("End-to-end typed interfaces across client frontend and backend endpoints.", table_text)],
    [Paragraph("<b>Default Port Number</b>", table_text), Paragraph("<code>http://localhost:3000</code>", table_text), Paragraph("Next.js standard development server port (configured via <code>npm run dev</code>).", table_text)],
    [Paragraph("<b>JWT Secret Key</b>", table_text), Paragraph("<code>JWT_SECRET</code> (in <code>.env.local</code>)", table_text), Paragraph("Cryptographic key used to sign HS256 authentication cookies (7-day validity).", table_text)],
    [Paragraph("<b>QR HMAC Secret</b>", table_text), Paragraph("<code>QR_SIGNING_SECRET</code>", table_text), Paragraph("Symmetric secret used to generate & verify HMAC-SHA256 signatures for QR tokens.", table_text)],
    [Paragraph("<b>Optional Web3 RPC</b>", table_text), Paragraph("<code>BLOCKCHAIN_RPC_URL</code>, <code>PRIVATE_KEY</code>", table_text), Paragraph("Ethers.js provider url for live on-chain broadcast (falls back to local ledger).", table_text)],
]

t_env = Table(env_table_data, colWidths=[1.6*inch, 2.7*inch, 2.9*inch])
t_env.setStyle(TableStyle([
    ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#E2E8F0")),
    ('GRID', (0,0), (-1,-1), 0.5, border_color),
    ('VALIGN', (0,0), (-1,-1), 'TOP'),
    ('TOPPADDING', (0,0), (-1,-1), 4),
    ('BOTTOMPADDING', (0,0), (-1,-1), 4),
    ('LEFTPADDING', (0,0), (-1,-1), 6),
    ('RIGHTPADDING', (0,0), (-1,-1), 6),
]))
story.append(t_env)
story.append(Spacer(1, 8))

# 2. Directory Structure & Architecture
story.append(Paragraph("2. Project Directory Structure Followed", h1_style))
story.append(Paragraph(
    "ScanSafe implements a clean separation of concerns following standard Next.js enterprise architecture:",
    body_style
))

dir_data = [
    [Paragraph("<b>Directory / File</b>", table_header), Paragraph("<b>Layer & Technical Role</b>", table_header)],
    [Paragraph("<code>pages/*.tsx</code>", table_text), Paragraph("<b>View Controller / Routing:</b> <code>index.tsx</code> (Landing), <code>login.tsx</code> (Auth), <code>verify.tsx</code> (Public QR verification), <code>_app.tsx</code> (Global shell & themes).", table_text)],
    [Paragraph("<code>pages/manufacturer/</code><br/><code>pages/retailer/</code><br/><code>pages/customer/</code>", table_text), Paragraph("<b>Protected Role Dashboards:</b> Role-guarded views for factory admins, retail store operators, and end customer vaults.", table_text)],
    [Paragraph("<code>pages/api/**/*.ts</code>", table_text), Paragraph("<b>REST Backend Endpoints:</b> NextApiRequest/NextApiResponse handlers implementing auth, crud, verification, and transfers.", table_text)],
    [Paragraph("<code>lib/db.ts</code>", table_text), Paragraph("<b>Data Access Layer (Repository Pattern):</b> Storage-agnostic repository interfaces with atomic <code>.tmp</code>-to-rename writes.", table_text)],
    [Paragraph("<code>lib/auth.ts</code>", table_text), Paragraph("<b>Security & Session Management:</b> Bcrypt password hashing (salt: 10), JWT cookie serialization/parsing, and <code>requireRole()</code> guard.", table_text)],
    [Paragraph("<code>lib/crypto.ts</code>", table_text), Paragraph("<b>Cryptographic Engine:</b> HMAC-SHA256 signature generator, base64url payload decoder, and timing-safe equality verifier.", table_text)],
    [Paragraph("<code>lib/blockchain.ts</code>", table_text), Paragraph("<b>Immutable Audit Ledger:</b> Computes SHA-256 block hash chains linking previous blocks with <code>previousHash</code> pointers.", table_text)],
    [Paragraph("<code>lib/fraudDetection.ts</code>", table_text), Paragraph("<b>Anomaly Heuristic Engine:</b> Sliding window rate-limiter, multi-IP anomaly check, and geographic scan burst detection.", table_text)],
    [Paragraph("<code>components/*.tsx</code>", table_text), Paragraph("<b>Shared JSX/UI Components:</b> <code>Layout</code>, <code>Navbar</code>, <code>LifecycleTimeline</code>, and dual-mode <code>QRScannerModal</code>.", table_text)],
    [Paragraph("<code>types/index.ts</code>", table_text), Paragraph("<b>Type Contracts:</b> Core domain models (User, Product, QRItem, RetailTransaction, OwnershipRecord, BlockchainEvent).", table_text)],
    [Paragraph("<code>data/*.json</code>", table_text), Paragraph("<b>Persistence Store:</b> Flat JSON files with atomic writes simulating transactional document storage (ready for PostgreSQL migration).", table_text)],
]

t_dir = Table(dir_data, colWidths=[2.2*inch, 5.0*inch])
t_dir.setStyle(TableStyle([
    ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#F1F5F9")),
    ('GRID', (0,0), (-1,-1), 0.5, border_color),
    ('VALIGN', (0,0), (-1,-1), 'TOP'),
    ('TOPPADDING', (0,0), (-1,-1), 4),
    ('BOTTOMPADDING', (0,0), (-1,-1), 4),
    ('LEFTPADDING', (0,0), (-1,-1), 6),
    ('RIGHTPADDING', (0,0), (-1,-1), 6),
]))
story.append(t_dir)

# 3. Cryptographic Token Logic
story.append(PageBreak())
story.append(Paragraph("3. Core Cryptographic Engine & QR Generation Logic", h1_style))
story.append(Paragraph(
    "ScanSafe implements deterministic, zero-AI cryptographic authentication. Each physical item gets a unique token formatted as:",
    body_style
))
story.append(Paragraph("<code>QR_TOKEN = base64url(Payload_JSON) + '.' + HMAC_SHA256(Payload_Base64, Secret_Key)</code>", code_style))

story.append(Paragraph("<b>Payload Schema & Cryptographic Signing:</b>", h2_style))
story.append(Paragraph(
    "1. <b>Payload Content:</b> Includes <code>unitId</code>, <code>productId</code>, <code>serialNumber</code>, <code>batchId</code>, and <code>createdAt</code>.<br/>"
    "2. <b>HMAC Generation:</b> Signed using <code>crypto.createHmac('sha256', secret).update(payloadB64).digest('hex')</code>.<br/>"
    "3. <b>Timing-Attack Protection:</b> Verification uses <code>crypto.timingSafeEqual()</code> on byte buffers to prevent side-channel timing attacks.<br/>"
    "4. <b>QR Visual Generation:</b> Library <code>qrcode</code> converts the signed token string into high-resolution Base64 PNG data URLs (Error Correction Level: 'H', Margin: 2, 320px).",
    body_style
))

# 4. API Endpoints Catalog
story.append(Spacer(1, 4))
story.append(Paragraph("4. Backend API Route Catalog", h1_style))
story.append(Paragraph("ScanSafe exposes 12 dynamic Next.js API endpoints protected by JWT session cookies:", body_style))

api_data = [
    [Paragraph("<b>HTTP Method & Path</b>", table_header), Paragraph("<b>Auth Role Required</b>", table_header), Paragraph("<b>Payload / Query</b>", table_header), Paragraph("<b>Response & Action</b>", table_header)],
    [Paragraph("<code>POST /api/auth/register</code>", table_text), Paragraph("Public", table_text), Paragraph("fullName, email, password, role, shopName...", table_text), Paragraph("Hashes password via bcrypt(10), creates user, sets httpOnly cookie.", table_text)],
    [Paragraph("<code>POST /api/auth/login</code>", table_text), Paragraph("Public", table_text), Paragraph("email, password, role", table_text), Paragraph("Validates bcrypt hash, signs JWT payload, sets <code>scansafe_token</code>.", table_text)],
    [Paragraph("<code>GET /api/auth/me</code>", table_text), Paragraph("Authenticated", table_text), Paragraph("Reads cookie", table_text), Paragraph("Returns current session user object or 401 unauthenticated.", table_text)],
    [Paragraph("<code>POST /api/auth/logout</code>", table_text), Paragraph("Authenticated", table_text), Paragraph("—", table_text), Paragraph("Clears <code>scansafe_token</code> cookie with maxAge=0.", table_text)],
    [Paragraph("<code>GET /api/manufacturer/products</code>", table_text), Paragraph("manufacturer", table_text), Paragraph("search, category, batch", table_text), Paragraph("Returns manufacturer's registered products with child unit arrays.", table_text)],
    [Paragraph("<code>POST /api/manufacturer/products</code>", table_text), Paragraph("manufacturer", table_text), Paragraph("name, category, sku, batchId, qty, warranty", table_text), Paragraph("Generates 1-500 QR units, signs tokens, appends blockchain blocks.", table_text)],
    [Paragraph("<code>GET /api/manufacturer/download-bulk</code>", table_text), Paragraph("manufacturer", table_text), Paragraph("productId", table_text), Paragraph("Builds and streams an in-memory ZIP archive of QR PNG images.", table_text)],
    [Paragraph("<code>POST /api/retailer/scan</code>", table_text), Paragraph("retailer", table_text), Paragraph("token OR unitCode, location", table_text), Paragraph("Validates HMAC, checks unit status, logs scan telemetry, returns product.", table_text)],
    [Paragraph("<code>POST /api/retailer/transaction</code>", table_text), Paragraph("retailer", table_text), Paragraph("unitId, purchaseDate, purchasePrice, sellPrice", table_text), Paragraph("Changes unit to 'in_retail', stores transaction, posts blockchain block.", table_text)],
    [Paragraph("<code>GET /api/customer/products</code>", table_text), Paragraph("customer", table_text), Paragraph("—", table_text), Paragraph("Returns owned products with active warranty expiry & transfer history.", table_text)],
    [Paragraph("<code>POST /api/customer/verify-and-claim</code>", table_text), Paragraph("customer", table_text), Paragraph("token, claimOwnership: true", table_text), Paragraph("Validates HMAC, registers customer as owner, writes immutable claim.", table_text)],
    [Paragraph("<code>POST /api/customer/transfer</code>", table_text), Paragraph("customer", table_text), Paragraph("unitId, recipientEmail, notes, confirmed", table_text), Paragraph("Validates current owner, shifts ownership, logs <code>OWNERSHIP_TRANSFERRED</code>.", table_text)],
    [Paragraph("<code>POST /api/verify</code>", table_text), Paragraph("Public (Guest)", table_text), Paragraph("token OR unitCode, location", table_text), Paragraph("Public verification returning product specs, retail & masked owner.", table_text)],
]

t_api = Table(api_data, colWidths=[1.7*inch, 1.0*inch, 1.9*inch, 2.6*inch])
t_api.setStyle(TableStyle([
    ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#E2E8F0")),
    ('GRID', (0,0), (-1,-1), 0.5, border_color),
    ('VALIGN', (0,0), (-1,-1), 'TOP'),
    ('TOPPADDING', (0,0), (-1,-1), 3),
    ('BOTTOMPADDING', (0,0), (-1,-1), 3),
    ('LEFTPADDING', (0,0), (-1,-1), 4),
    ('RIGHTPADDING', (0,0), (-1,-1), 4),
]))
story.append(t_api)

# 5. Database & Data Model
story.append(PageBreak())
story.append(Paragraph("5. Data Model & Persistence Architecture", h1_style))
story.append(Paragraph(
    "All entities are persisted as JSON document collections in <code>d:\\practice\\sacnsafe\\data\\</code> with atomic write semantics "
    "(writes to <code>[filename].tmp</code> and executes atomic OS rename <code>renameSync</code> to prevent partial write corruption):",
    body_style
))

db_schema = [
    [Paragraph("<b>File Entity</b>", table_header), Paragraph("<b>Key Schema Fields</b>", table_header), Paragraph("<b>Integrity Rules</b>", table_header)],
    [Paragraph("<code>users.json</code>", table_text), Paragraph("id, fullName, email, passwordHash, role, shopName, shopAddress, createdAt", table_text), Paragraph("Email unique index (case-insensitive). Passwords bcrypt hashed (cost 10).", table_text)],
    [Paragraph("<code>products.json</code>", table_text), Paragraph("id, manufacturerId, name, category, sku, batchId, manufacturingDate, warrantyMonths, quantity", table_text), Paragraph("Product catalog master records created by manufacturers.", table_text)],
    [Paragraph("<code>qr_items.json</code>", table_text), Paragraph("id, productId, serialNumber, unitCode, qrToken, qrCodeDataUrl, status, currentOwnerId, scanCount", table_text), Paragraph("Status transitions: manufactured ➔ in_retail ➔ claimed. 1-to-1 with physical units.", table_text)],
    [Paragraph("<code>retail_transactions.json</code>", table_text), Paragraph("id, unitId, productId, retailerId, shopName, purchaseDate, purchasePrice, sellingPrice, locationNotes", table_text), Paragraph("Guards against duplicate retail entries for the same unitId.", table_text)],
    [Paragraph("<code>ownership_records.json</code>", table_text), Paragraph("id, unitId, productId, fromCustomerId, toCustomerId, toCustomerName, status, requestedAt, confirmedAt", table_text), Paragraph("Append-only audit chain. Historical records are never modified or purged.", table_text)],
    [Paragraph("<code>blockchain_ledger.json</code>", table_text), Paragraph("id, eventType, productId, dataHash, previousHash, blockNumber, timestamp, simulated, details", table_text), Paragraph("Cryptographic hash chain: block[N].previousHash === block[N-1].dataHash.", table_text)],
    [Paragraph("<code>scan_logs.json</code>", table_text), Paragraph("id, unitId, token, scannedAt, role, ipAddress, userAgent, location, isSuspicious, suspicionReason", table_text), Paragraph("Auditing telemetry fed into heuristic fraud analysis engine.", table_text)],
]

t_db = Table(db_schema, colWidths=[1.6*inch, 3.4*inch, 2.2*inch])
t_db.setStyle(TableStyle([
    ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#F1F5F9")),
    ('GRID', (0,0), (-1,-1), 0.5, border_color),
    ('VALIGN', (0,0), (-1,-1), 'TOP'),
    ('TOPPADDING', (0,0), (-1,-1), 4),
    ('BOTTOMPADDING', (0,0), (-1,-1), 4),
    ('LEFTPADDING', (0,0), (-1,-1), 5),
    ('RIGHTPADDING', (0,0), (-1,-1), 5),
]))
story.append(t_db)
story.append(Spacer(1, 8))

# 6. Frontend Components & Dual Scanner
story.append(Paragraph("6. Frontend React/JSX Component Architecture", h1_style))
story.append(Paragraph(
    "The client interface is built with React 18, Next.js Pages router, and Lucide Icons with zero external CSS frameworks for strict custom CSS variable theming (Light: Cream/Olive #FDFBF7 & #3F6212; Dark: Graphite/Tech #1E2022 & #84CC16):",
    body_style
))
story.append(Paragraph("• <b>Dual-Mode QR Scanner (<code>components/QRScannerModal.tsx</code>):</b> Implements both live video feed via <code>Html5Qrcode(scannerId).start()</code> and file explorer image decoding via <code>tempScanner.scanFile(file, true)</code> supporting PNG, JPG, and WEBP formats.", bullet_style))
story.append(Paragraph("• <b>Supply Chain Traceability Timeline (<code>components/LifecycleTimeline.tsx</code>):</b> Visual state progression showing Stage 1 (Manufacturing), Stage 2 (Retail Distribution & Stock Date), and Stage 3 (Customer Ownership & Transfer chain).", bullet_style))
story.append(Paragraph("• <b>Unified Layout Shell (<code>components/Layout.tsx</code> & <code>Navbar.tsx</code>):</b> Manages session state, cookie-based auto redirection, and system-wide Light/Dark theme switching using <code>document.documentElement.setAttribute('data-theme')</code>.", bullet_style))

# 7. Fraud Detection Engine
story.append(Spacer(1, 4))
story.append(Paragraph("7. Heuristic Anomaly & Fraud Detection Engine (<code>lib/fraudDetection.ts</code>)", h1_style))
story.append(Paragraph(
    "While cryptographic HMAC prevents token tampering, copied QR codes (photocopy replay attacks) are countered using temporal-spatial heuristic detection:",
    body_style
))
story.append(Paragraph("1. <b>Rapid Burst Anomaly:</b> Triggers HIGH severity if a unit experiences &gt; 6 scans within 3 minutes (flags automated scraping or widespread photocopy distribution).", bullet_style))
story.append(Paragraph("2. <b>Geographic Anomaly:</b> Triggers HIGH severity if scans occur across 3 or more distinct cities/locations within 30 minutes.", bullet_style))
story.append(Paragraph("3. <b>Multi-Network IP Anomaly:</b> Triggers MEDIUM severity if scans originate from &ge; 4 distinct external IP addresses within 10 minutes.", bullet_style))

# 8. Blockchain Implementation
story.append(Spacer(1, 4))
story.append(Paragraph("8. Blockchain & Ledger Verification Mechanism (<code>lib/blockchain.ts</code>)", h1_style))
story.append(Paragraph(
    "Every state change (<code>PRODUCT_REGISTERED</code>, <code>QR_GENERATED</code>, <code>RETAIL_UPDATE</code>, <code>OWNERSHIP_CLAIMED</code>, <code>OWNERSHIP_TRANSFERRED</code>) "
    "appends a block. The genesis block sets <code>previousHash = '0'*64</code>. Subsequent blocks hash the previous block's dataHash combined with block metadata. "
    "Tampering with any block breaks hash equality for all subsequent blocks, making the entire chain self-verifiable.",
    body_style
))

doc.build(story)
print("Technical PDF generation complete: " + pdf_path)
