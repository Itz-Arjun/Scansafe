import os
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether, HRFlowable
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch

pdf_path = r"d:\practice\sacnsafe\ScanSafe_Complete_Project_Guide.pdf"

doc = SimpleDocTemplate(
    pdf_path,
    pagesize=A4,
    leftMargin=36,
    rightMargin=36,
    topMargin=36,
    bottomMargin=36
)

styles = getSampleStyleSheet()

# Custom styles
primary_color = colors.HexColor("#166534")      # Deep forest green
brand_green = colors.HexColor("#84CC16")        # Vibrant olive green
sky_blue = colors.HexColor("#0284C7")           # Tech blue
dark_slate = colors.HexColor("#0F172A")         # Charcoal near-black
muted_text = colors.HexColor("#475569")         # Slate gray
card_bg = colors.HexColor("#F8FAFC")            # Soft gray surface
border_color = colors.HexColor("#CBD5E1")       # Subtle border

title_style = ParagraphStyle(
    'DocTitle',
    parent=styles['Heading1'],
    fontName='Helvetica-Bold',
    fontSize=22,
    leading=26,
    textColor=dark_slate,
    spaceAfter=4,
)

tagline_style = ParagraphStyle(
    'Tagline',
    parent=styles['Normal'],
    fontName='Helvetica-Bold',
    fontSize=11,
    leading=15,
    textColor=primary_color,
    spaceAfter=12,
)

h1_style = ParagraphStyle(
    'H1',
    parent=styles['Heading2'],
    fontName='Helvetica-Bold',
    fontSize=14,
    leading=18,
    textColor=primary_color,
    spaceBefore=14,
    spaceAfter=6,
    keepWithNext=True,
)

h2_style = ParagraphStyle(
    'H2',
    parent=styles['Heading3'],
    fontName='Helvetica-Bold',
    fontSize=11.5,
    leading=15,
    textColor=sky_blue,
    spaceBefore=10,
    spaceAfter=4,
    keepWithNext=True,
)

body_style = ParagraphStyle(
    'Body',
    parent=styles['Normal'],
    fontName='Helvetica',
    fontSize=9.5,
    leading=13.5,
    textColor=dark_slate,
    spaceAfter=6,
)

bullet_style = ParagraphStyle(
    'Bullet',
    parent=body_style,
    leftIndent=14,
    firstLineIndent=-10,
    spaceAfter=4,
)

table_text = ParagraphStyle(
    'TableText',
    parent=body_style,
    fontSize=8.5,
    leading=11.5,
    spaceAfter=0,
)

table_header = ParagraphStyle(
    'TableHeader',
    parent=body_style,
    fontName='Helvetica-Bold',
    fontSize=9,
    leading=12,
    textColor=dark_slate,
    spaceAfter=0,
)

story = []

# Title & Header
story.append(Paragraph("🛡️ SCANSAFE — Project Overview & User Guide", title_style))
story.append(Paragraph("QR-Based Product Authentication, Traceability and Ownership Management System", tagline_style))
story.append(HRFlowable(width="100%", thickness=2, color=brand_green, spaceAfter=12))

# Section 1
story.append(Paragraph("1. What Is ScanSafe? (In Simple Words)", h1_style))
story.append(Paragraph(
    "Imagine buying a high-end gadget, cosmetic, or medicine. How do you verify whether it is <b>100% genuine</b> "
    "or a counterfeit replica produced in an unauthorized factory? Traditional paper receipts and standard barcodes "
    "fail because barcodes are easily photocopied and shared across thousands of counterfeit packages.",
    body_style
))
story.append(Paragraph(
    "<b>ScanSafe</b> provides every individual manufactured unit with its own <b>unique, cryptographically signed QR code</b> "
    "— effectively acting as an unforgeable digital passport for physical goods. Scanning the QR code through any phone "
    "camera or file upload reveals who manufactured it, which authorized store stocked it, and who currently owns it.",
    body_style
))

# Section 2
story.append(Paragraph("2. Why Is It Useful? (The Real-World Impact)", h1_style))
story.append(Paragraph(
    "Counterfeit products cause over $500B in annual losses globally and endanger consumer health. ScanSafe bridges trust:",
    body_style
))
story.append(Paragraph("• <b>For Brands & Manufacturers:</b> Protects brand integrity, prevents revenue loss to counterfeiters, and flags unauthorized regional diversion.", bullet_style))
story.append(Paragraph("• <b>For Retail Stores:</b> Verifies inventory provenance directly from verified suppliers, building customer confidence as an authorized partner.", bullet_style))
story.append(Paragraph("• <b>For Everyday Buyers:</b> Provides instant authentication without downloading apps, secures digital warranty proof, and enables safe second-hand resale.", bullet_style))
story.append(Paragraph("• <b>Zero AI / ML Requirement:</b> Pure deterministic cryptographic integrity (HMAC-SHA256) and audit logging — 100% predictable, reliable, and mathematically verifiable.", bullet_style))

# Section 3
story.append(Paragraph("3. The 4-Stage Product Lifecycle Journey", h1_style))

flow_data = [
    [
        Paragraph("<b>Stage 1: Factory</b>", table_header),
        Paragraph("The <b>Manufacturer</b> registers product specifications (Batch, SKU, Quantity, Warranty). The system auto-generates unique, signed QR codes for each unit. Codes are downloaded for physical packaging.", table_text)
    ],
    [
        Paragraph("<b>Stage 2: Retail</b>", table_header),
        Paragraph("When the shipment arrives, the <b>Retailer</b> scans the units via camera or file upload. The retailer records their shop name, location, received date, and selling price. Unit status transitions to <i>'In Retail'</i>.", table_text)
    ],
    [
        Paragraph("<b>Stage 3: Customer</b>", table_header),
        Paragraph("The <b>Customer</b> verifies the QR code before purchasing. Upon checkout, they register the item in their <i>'Customer Ownership Vault'</i>, activating official warranty coverage.", table_text)
    ],
    [
        Paragraph("<b>Stage 4: Resale / Gift</b>", table_header),
        Paragraph("If the customer later sells or gifts the item, they execute a secure <b>Ownership Transfer</b> to the new buyer's account. The blockchain-style ledger permanently records the custody chain.", table_text)
    ]
]

t_flow = Table(flow_data, colWidths=[1.3*inch, 5.9*inch])
t_flow.setStyle(TableStyle([
    ('BACKGROUND', (0,0), (-1,-1), card_bg),
    ('GRID', (0,0), (-1,-1), 0.5, border_color),
    ('VALIGN', (0,0), (-1,-1), 'TOP'),
    ('TOPPADDING', (0,0), (-1,-1), 6),
    ('BOTTOMPADDING', (0,0), (-1,-1), 6),
    ('LEFTPADDING', (0,0), (-1,-1), 8),
    ('RIGHTPADDING', (0,0), (-1,-1), 8),
]))
story.append(t_flow)
story.append(Spacer(1, 10))

# Section 4: User Roles & Interactions
story.append(PageBreak())
story.append(Paragraph("4. How Each User Role Interacts With ScanSafe", h1_style))
story.append(Paragraph("The system features a single common sign-in portal with dedicated workflows for 3 distinct roles:", body_style))

roles_data = [
    [
        Paragraph("<b>Role</b>", table_header),
        Paragraph("<b>Dashboard Features</b>", table_header),
        Paragraph("<b>Daily Non-Technical Use</b>", table_header)
    ],
    [
        Paragraph("<b>🏭 Manufacturer</b><br/><font color='#166534'>admin@techvault.com</font>", table_text),
        Paragraph("• Register products & specify batches.<br/>• Auto-generate unique QR codes.<br/>• Bulk download high-res PNG / ZIP.<br/>• Real-time scan telemetry & fraud alerts.", table_text),
        Paragraph("Factory quality team prints QR stickers and affixes them onto physical product boxes before shipping.", table_text)
    ],
    [
        Paragraph("<b>🏪 Retailer</b><br/><font color='#0369A1'>store@quickmart.in</font>", table_text),
        Paragraph("• Camera + File Explorer QR Scanner.<br/>• Verify authentic incoming deliveries.<br/>• Log retail stock date, shop address & selling price.<br/>• Historical Retail Distribution Ledger.", table_text),
        Paragraph("Store manager scans incoming inventory boxes upon delivery to mark them ready for shelf sale.", table_text)
    ],
    [
        Paragraph("<b>👤 Customer</b><br/><font color='#92400E'>riya.sharma@gmail.com</font>", table_text),
        Paragraph("• <i>Ownership Vault</i> with active warranty.<br/>• One-click product ownership registration.<br/>• Secure ownership transfer to another customer.<br/>• Immutable chain of custody history.", table_text),
        Paragraph("Buyer proves genuine ownership, tracks warranty validity, and safely transfers ownership when reselling.", table_text)
    ],
    [
        Paragraph("<b>🌐 Public Viewer</b><br/><i>No login required</i>", table_text),
        Paragraph("• Homepage 'Verify Product' scanner.<br/>• Full product provenance & timeline.<br/>• <i>Privacy Protection:</i> Masks customer personal identity from public searches.", table_text),
        Paragraph("Any shopper in a store can scan a box with their phone to confirm it's genuine before paying.", table_text)
    ]
]

t_roles = Table(roles_data, colWidths=[1.5*inch, 3.2*inch, 2.5*inch])
t_roles.setStyle(TableStyle([
    ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#E2E8F0")),
    ('GRID', (0,0), (-1,-1), 0.5, border_color),
    ('VALIGN', (0,0), (-1,-1), 'TOP'),
    ('TOPPADDING', (0,0), (-1,-1), 6),
    ('BOTTOMPADDING', (0,0), (-1,-1), 6),
    ('LEFTPADDING', (0,0), (-1,-1), 6),
    ('RIGHTPADDING', (0,0), (-1,-1), 6),
]))
story.append(t_roles)
story.append(Spacer(1, 12))

# Section 5: Real-Life End-to-End Walkthrough
story.append(Paragraph("5. Step-by-Step Walkthrough Example", h1_style))
story.append(Paragraph(
    "<b>Step 1 — Factory Registration:</b> <i>TechVault Electronics</i> logs in as Manufacturer and registers "
    "5 units of <b>TechVault ProBud X1 Earbuds</b> (Batch: BATCH-TV-2026-A). The system creates unique serials "
    "from <code>0001</code> to <code>0005</code> and prints the QR stickers.",
    body_style
))
story.append(Paragraph(
    "<b>Step 2 — Retail Check-In:</b> <i>QuickMart Electronics</i> logs in as Retailer. The store receives "
    "Unit <code>0001</code>, scans the QR code, enters Purchase Date <code>2026-11-01</code> and Selling Price <code>₹3,499</code>. "
    "The ledger updates this item to 'In Retail'.",
    body_style
))
story.append(Paragraph(
    "<b>Step 3 — Purchase & Claim:</b> <i>Riya Sharma</i> logs in as Customer. She buys Unit <code>0001</code>, "
    "scans the QR code, and clicks <b>'Register Ownership Now'</b>. The item appears in her Vault with 12 months warranty.",
    body_style
))
story.append(Paragraph(
    "<b>Step 4 — Transfer to Friend:</b> Two weeks later, Riya gifts the earbuds to <i>Arjun Mehta</i>. "
    "In her dashboard, she clicks <b>'Transfer Ownership'</b> and enters <code>arjun.mehta@gmail.com</code>. "
    "The product now safely moves to Arjun's account, and the permanent audit history logs: <i>Riya Sharma ➔ Arjun Mehta</i>.",
    body_style
))

# Section 6: Key Security Features
story.append(Spacer(1, 8))
story.append(Paragraph("6. Key Non-Technical Safeguards", h1_style))
story.append(Paragraph("• <b>Cryptographic Anti-Counterfeit Seal:</b> If someone modifies a copied QR code, the mathematical signature breaks and the scanner flashes <i>Counterfeit Rejected</i>.", bullet_style))
story.append(Paragraph("• <b>Heuristic Anti-Cloning Detection:</b> If a scammer prints 100 photocopies of a genuine code, rapid scans across multiple cities trigger an immediate <i>Suspicious Scan Warning</i>.", bullet_style))
story.append(Paragraph("• <b>Dual-Mode Scanner:</b> Users can scan using their device webcam/phone camera OR upload saved screenshot/image files directly from their file explorer.", bullet_style))
story.append(Paragraph("• <b>Immutable Blockchain Ledger:</b> 34+ historical events are chained block-by-block. No user can alter or erase past transaction records.", bullet_style))

# Section 7: Demo Credentials Table
story.append(Spacer(1, 10))
story.append(Paragraph("7. Ready-to-Use Demo Credentials (Password: Demo@1234)", h1_style))

creds_data = [
    [Paragraph("<b>Role</b>", table_header), Paragraph("<b>Email Address</b>", table_header), Paragraph("<b>Demo Account Name</b>", table_header)],
    [Paragraph("Manufacturer", table_text), Paragraph("admin@techvault.com", table_text), Paragraph("TechVault Electronics Pvt. Ltd.", table_text)],
    [Paragraph("Manufacturer", table_text), Paragraph("ops@novabrand.com", table_text), Paragraph("NovaBrand Industries Ltd.", table_text)],
    [Paragraph("Retailer", table_text), Paragraph("store@quickmart.in", table_text), Paragraph("QuickMart Electronics (Mumbai)", table_text)],
    [Paragraph("Retailer", table_text), Paragraph("sales@techzoneretail.com", table_text), Paragraph("TechZone Retail Hub (Gurugram)", table_text)],
    [Paragraph("Customer", table_text), Paragraph("riya.sharma@gmail.com", table_text), Paragraph("Riya Sharma (Set A Customer)", table_text)],
    [Paragraph("Customer", table_text), Paragraph("arjun.mehta@gmail.com", table_text), Paragraph("Arjun Mehta (Set A Customer)", table_text)],
]

t_creds = Table(creds_data, colWidths=[1.4*inch, 2.7*inch, 3.1*inch])
t_creds.setStyle(TableStyle([
    ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#DCFCE7")),
    ('GRID', (0,0), (-1,-1), 0.5, border_color),
    ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
    ('TOPPADDING', (0,0), (-1,-1), 5),
    ('BOTTOMPADDING', (0,0), (-1,-1), 5),
    ('LEFTPADDING', (0,0), (-1,-1), 6),
    ('RIGHTPADDING', (0,0), (-1,-1), 6),
]))
story.append(t_creds)

doc.build(story)
print("PDF generation complete: " + pdf_path)
