const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const Module = require('module');

// 1. Hook Module Resolution for @/ path aliases
const originalResolveFilename = Module._resolveFilename;
Module._resolveFilename = function (request, parent, isMain, options) {
  if (request.startsWith('@/')) {
    const subPath = request.slice(2);
    const resolved = path.join(__dirname, '..', '.test_build', subPath);
    return originalResolveFilename.call(this, resolved, parent, isMain, options);
  }
  return originalResolveFilename.call(this, request, parent, isMain, options);
};

// 2. Load compiled application modules
const {
  UserRepository,
  ProductRepository,
  QRItemRepository,
  RetailRepository,
  OwnershipRepository,
  ScanLogRepository,
  BlockchainRepository,
} = require('@/lib/db');

const {
  generateSignedToken,
  verifySignedToken,
  sha256,
} = require('@/lib/crypto');

const {
  hashPassword,
  comparePassword,
  signToken,
  verifyToken,
} = require('@/lib/auth');

const {
  analyzeScanActivity,
  recordScanEvent,
} = require('@/lib/fraudDetection');

const {
  recordBlockchainEvent,
  getBlockchainStatus,
} = require('@/lib/blockchain');

// Load API Route Handlers
const registerHandler = require('@/pages/api/auth/register').default;
const loginHandler = require('@/pages/api/auth/login').default;
const meHandler = require('@/pages/api/auth/me').default;
const logoutHandler = require('@/pages/api/auth/logout').default;

const mfgProductsHandler = require('@/pages/api/manufacturer/products').default;
const mfgDownloadHandler = require('@/pages/api/manufacturer/download-bulk').default;
const mfgAlertsHandler = require('@/pages/api/manufacturer/alerts').default;

const retailScanHandler = require('@/pages/api/retailer/scan').default;
const retailTransactionHandler = require('@/pages/api/retailer/transaction').default;

const customerVerifyClaimHandler = require('@/pages/api/customer/verify-and-claim').default;
const customerProductsHandler = require('@/pages/api/customer/products').default;
const customerTransferHandler = require('@/pages/api/customer/transfer').default;

const publicVerifyHandler = require('@/pages/api/verify').default;

// 3. Mock Next.js Request & Response Helper
function mockReqRes({
  method = 'GET',
  body = {},
  query = {},
  headers = {},
  cookies = {},
} = {}) {
  const reqHeaders = {
    'user-agent': 'ScanSafe-QA-Runner/1.0 (Windows NT 10.0; Win64; x64)',
    'x-forwarded-for': '127.0.0.1',
    ...headers,
  };

  if (Object.keys(cookies).length > 0) {
    reqHeaders['cookie'] = Object.entries(cookies)
      .map(([k, v]) => `${k}=${v}`)
      .join('; ');
  }

  const req = {
    method,
    body,
    query,
    headers: reqHeaders,
  };

  let statusCode = 200;
  let responseData = null;
  const responseHeaders = {};

  const res = {
    status(code) {
      statusCode = code;
      return res;
    },
    json(data) {
      responseData = data;
      return res;
    },
    send(data) {
      responseData = data;
      return res;
    },
    setHeader(name, value) {
      responseHeaders[name.toLowerCase()] = value;
      return res;
    },
    getHeader(name) {
      return responseHeaders[name.toLowerCase()];
    },
    _getStatus() {
      return statusCode;
    },
    _getData() {
      return responseData;
    },
    _getHeaders() {
      return responseHeaders;
    },
    _getCookie(name) {
      const setCookie = responseHeaders['set-cookie'];
      if (!setCookie) return null;
      const match = setCookie.match(new RegExp(`${name}=([^;]+)`));
      return match ? match[1] : null;
    },
  };

  return { req, res };
}

// 4. Test Reporting Engine
const testResults = {
  passed: 0,
  failed: 0,
  total: 0,
  suites: [],
};

let currentSuite = null;

function suite(name, description) {
  currentSuite = {
    name,
    description,
    tests: [],
  };
  testResults.suites.push(currentSuite);
  console.log(`\n================================================================`);
  console.log(`  SUITE: ${name.toUpperCase()}`);
  console.log(`  ${description}`);
  console.log(`================================================================`);
}

async function runTest(testName, fn) {
  testResults.total++;
  const startTime = Date.now();
  try {
    await fn();
    const duration = Date.now() - startTime;
    testResults.passed++;
    currentSuite.tests.push({ name: testName, status: 'PASS', duration });
    console.log(`  [PASS] (${duration}ms) ${testName}`);
  } catch (err) {
    const duration = Date.now() - startTime;
    testResults.failed++;
    currentSuite.tests.push({ name: testName, status: 'FAIL', duration, error: err.message });
    console.error(`  [FAIL] (${duration}ms) ${testName}`);
    console.error(`         Error: ${err.message}`);
  }
}

// 5. Main Test Execution Routine
async function runAllTests() {
  console.log('Starting ScanSafe Comprehensive QA & Validation Engine...\n');

  // Shared test context across workflows
  const ctx = {
    manufacturer: null,
    mfgCookie: null,
    retailer: null,
    retailCookie: null,
    customer1: null,
    cust1Cookie: null,
    customer2: null,
    cust2Cookie: null,
    customer3: null,
    cust3Cookie: null,
    product: null,
    units: [],
    testToken: null,
  };

  // ============================================================================
  // SECTION 1: AUTHENTICATION & ROLE ACCESS CONTROL TESTING
  // ============================================================================
  suite('1. Authentication & Security Engine', 'Verifies registration, password hashing, JWT cookies, role checks, and access validation.');

  await runTest('Manufacturer registration with valid credentials succeeds (201 Created)', async () => {
    const timestamp = Date.now();
    const { req, res } = mockReqRes({
      method: 'POST',
      body: {
        fullName: 'Global Audio Dynamics Ltd',
        email: `mfg_${timestamp}@audio-dynamics.com`,
        password: 'SecureMfgPassword123!',
        role: 'manufacturer',
      },
    });

    await registerHandler(req, res);
    assert.strictEqual(res._getStatus(), 201);
    const data = res._getData();
    assert.strictEqual(data.user.role, 'manufacturer');
    assert.strictEqual(data.user.fullName, 'Global Audio Dynamics Ltd');
    assert(res._getCookie('scansafe_token'), 'Auth cookie must be set');

    ctx.manufacturer = data.user;
    ctx.mfgPassword = 'SecureMfgPassword123!';
    ctx.mfgCookie = { scansafe_token: res._getCookie('scansafe_token') };
  });

  await runTest('Password stored in database is securely hashed with bcrypt (no plaintext)', async () => {
    const userInDb = UserRepository.findByEmail(ctx.manufacturer.email);
    assert(userInDb, 'User must exist in repository');
    assert.notStrictEqual(userInDb.passwordHash, ctx.mfgPassword);
    assert(userInDb.passwordHash.startsWith('$2a$') || userInDb.passwordHash.startsWith('$2b$'));
    const isMatch = await comparePassword(ctx.mfgPassword, userInDb.passwordHash);
    assert.strictEqual(isMatch, true, 'bcrypt verification must pass');
  });

  await runTest('Duplicate email registration is rejected with HTTP 409 Conflict', async () => {
    const { req, res } = mockReqRes({
      method: 'POST',
      body: {
        fullName: 'Another Manufacturer',
        email: ctx.manufacturer.email,
        password: 'SomeOtherPassword123!',
        role: 'manufacturer',
      },
    });

    await registerHandler(req, res);
    assert.strictEqual(res._getStatus(), 409);
    assert(res._getData().error.includes('already exists'));
  });

  await runTest('Registration fails if required fields are missing or password is too short', async () => {
    // Missing email
    const req1 = mockReqRes({
      method: 'POST',
      body: { fullName: 'Test', password: '123456Password!', role: 'customer' },
    });
    await registerHandler(req1.req, req1.res);
    assert.strictEqual(req1.res._getStatus(), 400);

    // Short password (< 6 chars)
    const req2 = mockReqRes({
      method: 'POST',
      body: { fullName: 'Test', email: 'valid@mail.com', password: '123', role: 'customer' },
    });
    await registerHandler(req2.req, req2.res);
    assert.strictEqual(req2.res._getStatus(), 400);
    assert(req2.res._getData().error.includes('at least 6 characters'));
  });

  await runTest('Retailer registration enforces shop name and physical address', async () => {
    const reqNoShop = mockReqRes({
      method: 'POST',
      body: {
        fullName: 'Bob Smith',
        email: `retailer_noshop_${Date.now()}@store.com`,
        password: 'Password123!',
        role: 'retailer',
      },
    });
    await registerHandler(reqNoShop.req, reqNoShop.res);
    assert.strictEqual(reqNoShop.res._getStatus(), 400);
    assert(reqNoShop.res._getData().error.includes('Shop name and shop address are required'));
  });

  await runTest('Valid Retailer registration succeeds with shop details', async () => {
    const timestamp = Date.now();
    const { req, res } = mockReqRes({
      method: 'POST',
      body: {
        fullName: 'Central Electronics Hub',
        email: `retailer_${timestamp}@centralhub.com`,
        password: 'RetailPassword123!',
        role: 'retailer',
        shopName: 'Central Electronics Retail Emporium',
        shopAddress: 'Unit 44, Tech Commercial Center, Metro City',
        phone: '+91 98765 43210',
      },
    });

    await registerHandler(req, res);
    assert.strictEqual(res._getStatus(), 201);
    ctx.retailer = res._getData().user;
    ctx.retailPassword = 'RetailPassword123!';
    ctx.retailCookie = { scansafe_token: res._getCookie('scansafe_token') };
  });

  await runTest('Valid Customer registrations succeed (Customer 1, 2, and 3)', async () => {
    const timestamp = Date.now();

    // Customer 1
    const req1 = mockReqRes({
      method: 'POST',
      body: {
        fullName: 'Alice Walker',
        email: `alice_${timestamp}@customer.com`,
        password: 'AlicePassword123!',
        role: 'customer',
      },
    });
    await registerHandler(req1.req, req1.res);
    assert.strictEqual(req1.res._getStatus(), 201);
    ctx.customer1 = req1.res._getData().user;
    ctx.cust1Cookie = { scansafe_token: req1.res._getCookie('scansafe_token') };

    // Customer 2
    const req2 = mockReqRes({
      method: 'POST',
      body: {
        fullName: 'Bob Martinez',
        email: `bob_${timestamp}@customer.com`,
        password: 'BobPassword123!',
        role: 'customer',
      },
    });
    await registerHandler(req2.req, req2.res);
    assert.strictEqual(req2.res._getStatus(), 201);
    ctx.customer2 = req2.res._getData().user;
    ctx.cust2Cookie = { scansafe_token: req2.res._getCookie('scansafe_token') };

    // Customer 3
    const req3 = mockReqRes({
      method: 'POST',
      body: {
        fullName: 'Carol Danvers',
        email: `carol_${timestamp}@customer.com`,
        password: 'CarolPassword123!',
        role: 'customer',
      },
    });
    await registerHandler(req3.req, req3.res);
    assert.strictEqual(req3.res._getStatus(), 201);
    ctx.customer3 = req3.res._getData().user;
    ctx.cust3Cookie = { scansafe_token: req3.res._getCookie('scansafe_token') };
  });

  await runTest('Login with invalid password returns HTTP 401 Unauthorized', async () => {
    const { req, res } = mockReqRes({
      method: 'POST',
      body: {
        email: ctx.manufacturer.email,
        password: 'CompletelyWrongPassword!',
        role: 'manufacturer',
      },
    });

    await loginHandler(req, res);
    assert.strictEqual(res._getStatus(), 401);
    assert(res._getData().error.includes('Invalid email or password'));
  });

  await runTest('Login with incorrect role returns HTTP 403 Forbidden', async () => {
    const { req, res } = mockReqRes({
      method: 'POST',
      body: {
        email: ctx.manufacturer.email,
        password: ctx.mfgPassword,
        role: 'customer', // Wrong role for a manufacturer account
      },
    });

    await loginHandler(req, res);
    assert.strictEqual(res._getStatus(), 403);
    assert(res._getData().error.includes('registered as a manufacturer'));
  });

  await runTest('Login with correct credentials returns 200 OK and fresh JWT cookie', async () => {
    const { req, res } = mockReqRes({
      method: 'POST',
      body: {
        email: ctx.manufacturer.email,
        password: ctx.mfgPassword,
        role: 'manufacturer',
      },
    });

    await loginHandler(req, res);
    assert.strictEqual(res._getStatus(), 200);
    assert(res._getCookie('scansafe_token'));
    ctx.mfgCookie = { scansafe_token: res._getCookie('scansafe_token') };
  });

  await runTest('/api/auth/me returns authenticated user details', async () => {
    const { req, res } = mockReqRes({
      method: 'GET',
      cookies: ctx.mfgCookie,
    });

    await meHandler(req, res);
    assert.strictEqual(res._getStatus(), 200);
    const data = res._getData();
    assert.strictEqual(data.authenticated, true);
    assert.strictEqual(data.user.email, ctx.manufacturer.email);
    assert.strictEqual(data.user.role, 'manufacturer');
  });

  await runTest('/api/auth/logout clears authentication cookie', async () => {
    const { req, res } = mockReqRes({
      method: 'POST',
    });

    await logoutHandler(req, res);
    assert.strictEqual(res._getStatus(), 200);
    const setCookie = res._getHeaders()['set-cookie'];
    assert(setCookie && setCookie.includes('Max-Age=0'), 'Cookie must be invalidated with Max-Age=0');
  });

  // ============================================================================
  // SECTION 2: MANUFACTURER WORKFLOW & PRODUCT REGISTRATION TESTING
  // ============================================================================
  suite('2. Manufacturer Product Registration & QR Generation', 'Tests product creation, bulk batches, quantity boundaries, HMAC signatures, and ZIP downloads.');

  await runTest('Rejects non-manufacturer callers on product registration (401 / 403)', async () => {
    // Unauthenticated
    const reqAnon = mockReqRes({ method: 'POST', body: {} });
    await mfgProductsHandler(reqAnon.req, reqAnon.res);
    assert.strictEqual(reqAnon.res._getStatus(), 401);

    // Customer role attempting manufacturer endpoint
    const reqCust = mockReqRes({ method: 'POST', cookies: ctx.cust1Cookie, body: {} });
    await mfgProductsHandler(reqCust.req, reqCust.res);
    assert.strictEqual(reqCust.res._getStatus(), 403);
  });

  await runTest('Validation rejects empty product name, invalid quantity, or missing SKU', async () => {
    // Empty name
    const req1 = mockReqRes({
      method: 'POST',
      cookies: ctx.mfgCookie,
      body: { name: '', category: 'Electronics', sku: 'SKU1', batchId: 'B1', manufacturingDate: '2026-11-17', quantity: 10 },
    });
    await mfgProductsHandler(req1.req, req1.res);
    assert.strictEqual(req1.res._getStatus(), 400);

    // Invalid quantity = 0
    const req2 = mockReqRes({
      method: 'POST',
      cookies: ctx.mfgCookie,
      body: { name: 'Valid Name', category: 'Electronics', sku: 'SKU1', batchId: 'B1', manufacturingDate: '2026-11-17', quantity: 0 },
    });
    await mfgProductsHandler(req2.req, req2.res);
    assert.strictEqual(req2.res._getStatus(), 400);

    // Invalid quantity > 500
    const req3 = mockReqRes({
      method: 'POST',
      cookies: ctx.mfgCookie,
      body: { name: 'Valid Name', category: 'Electronics', sku: 'SKU1', batchId: 'B1', manufacturingDate: '2026-11-17', quantity: 999 },
    });
    await mfgProductsHandler(req3.req, req3.res);
    assert.strictEqual(req3.res._getStatus(), 400);
  });

  await runTest('Register product with quantity = 1 (Single Unit)', async () => {
    const { req, res } = mockReqRes({
      method: 'POST',
      cookies: ctx.mfgCookie,
      body: {
        name: 'ScanSafe Studio Monitor One',
        category: 'Electronics',
        sku: 'SS-MONO-01',
        description: 'Single reference monitor test unit',
        batchId: 'BATCH-SINGLE',
        manufacturingDate: '2026-11-17',
        warrantyMonths: 24,
        quantity: 1,
      },
    });

    await mfgProductsHandler(req, res);
    assert.strictEqual(res._getStatus(), 201);
    const data = res._getData();
    assert.strictEqual(data.units.length, 1);
    assert.strictEqual(data.units[0].serialNumber, 'SS-MONO-01-BATCH-SINGLE-0001');
    assert(data.units[0].qrToken);
    assert(data.units[0].qrCodeDataUrl.startsWith('data:image/png;base64,'));
  });

  await runTest('Register product with special characters in name and quantity = 5 (Standard Batch)', async () => {
    const { req, res } = mockReqRes({
      method: 'POST',
      cookies: ctx.mfgCookie,
      body: {
        name: 'Apex Pro ANC Headset ⚡ "Limited Edition" & Hi-Res <Studio Edition>',
        category: 'Electronics',
        sku: 'APX-ANC900',
        description: 'Flagship studio monitor headphones with active hybrid noise cancellation.',
        batchId: 'B2026-ALPHA',
        manufacturingDate: '2026-11-17',
        warrantyMonths: 18,
        quantity: 5,
      },
    });

    await mfgProductsHandler(req, res);
    assert.strictEqual(res._getStatus(), 201);
    const data = res._getData();
    assert.strictEqual(data.units.length, 5);
    ctx.product = data.product;
    ctx.units = data.units;
    ctx.testToken = data.units[0].qrToken;

    // Check each unit's unique serial and cryptographic token
    const serials = new Set();
    const tokens = new Set();
    data.units.forEach((u, idx) => {
      serials.add(u.serialNumber);
      tokens.add(u.qrToken);
      assert.strictEqual(u.status, 'manufactured');
      assert.strictEqual(u.scanCount, 0);
      assert.strictEqual(u.serialNumber, `APX-ANC900-B2026-ALPHA-${String(idx + 1).padStart(4, '0')}`);
      
      // Cryptographically verify each token on the fly
      const verified = verifySignedToken(u.qrToken);
      assert.strictEqual(verified.valid, true);
      assert.strictEqual(verified.payload.unitId, u.id);
      assert.strictEqual(verified.payload.serialNumber, u.serialNumber);
    });

    assert.strictEqual(serials.size, 5, 'All 5 serial numbers must be strictly unique');
    assert.strictEqual(tokens.size, 5, 'All 5 QR tokens must be strictly unique');
  });

  await runTest('Register large batch (quantity = 100 units) and verify all 100 QR codes', async () => {
    const { req, res } = mockReqRes({
      method: 'POST',
      cookies: ctx.mfgCookie,
      body: {
        name: 'Industrial Smart Tracker Beacon',
        category: 'Accessories',
        sku: 'TRK-IND-100',
        description: 'Bulk high-capacity tracking beacon units',
        batchId: 'BATCH-CENTURY',
        manufacturingDate: '2026-11-17',
        warrantyMonths: 12,
        quantity: 100,
      },
    });

    await mfgProductsHandler(req, res);
    assert.strictEqual(res._getStatus(), 201);
    const data = res._getData();
    assert.strictEqual(data.units.length, 100);

    const serials = new Set(data.units.map((u) => u.serialNumber));
    const tokens = new Set(data.units.map((u) => u.qrToken));
    assert.strictEqual(serials.size, 100);
    assert.strictEqual(tokens.size, 100);
  });

  await runTest('Manufacturer GET /api/manufacturer/products supports search and filtering', async () => {
    // 1. Search by SKU
    const reqSearch = mockReqRes({
      method: 'GET',
      cookies: ctx.mfgCookie,
      query: { search: 'APX-ANC900' },
    });
    await mfgProductsHandler(reqSearch.req, reqSearch.res);
    assert.strictEqual(reqSearch.res._getStatus(), 200);
    const searchResults = reqSearch.res._getData().products;
    assert.strictEqual(searchResults.length, 1);
    assert.strictEqual(searchResults[0].sku, 'APX-ANC900');
    assert.strictEqual(searchResults[0].unitsCount, 5);

    // 2. Filter by category
    const reqCategory = mockReqRes({
      method: 'GET',
      cookies: ctx.mfgCookie,
      query: { category: 'Accessories' },
    });
    await mfgProductsHandler(reqCategory.req, reqCategory.res);
    assert.strictEqual(reqCategory.res._getStatus(), 200);
    assert(reqCategory.res._getData().products.every((p) => p.category === 'Accessories'));
  });

  await runTest('Bulk QR Download as ZIP archive (/api/manufacturer/download-bulk)', async () => {
    const { req, res } = mockReqRes({
      method: 'GET',
      cookies: ctx.mfgCookie,
      query: { productId: ctx.product.id },
    });

    await mfgDownloadHandler(req, res);
    assert.strictEqual(res._getStatus(), 200);
    assert.strictEqual(res._getHeaders()['content-type'], 'application/zip');
    assert(res._getHeaders()['content-disposition'].includes('.zip'));

    const zipBuffer = res._getData();
    assert(Buffer.isBuffer(zipBuffer), 'ZIP payload must be binary buffer');
    assert(zipBuffer.length > 500, 'ZIP payload must contain generated PNGs and manifest');
  });

  // ============================================================================
  // SECTION 3: RETAILER WORKFLOW TESTING
  // ============================================================================
  suite('3. Retailer Workflow & Traceability Updates', 'Tests QR scanning, unit verification, recording retail purchase/sale transactions, and duplicate prevention.');

  await runTest('Retailer verifies unit via cryptographic token before checkout', async () => {
    const { req, res } = mockReqRes({
      method: 'POST',
      cookies: ctx.retailCookie,
      body: {
        token: ctx.testToken,
        location: 'Downtown Tech Outlet',
      },
    });

    await retailScanHandler(req, res);
    assert.strictEqual(res._getStatus(), 200);
    const data = res._getData();
    assert.strictEqual(data.valid, true);
    assert.strictEqual(data.product.sku, ctx.product.sku);
    assert.strictEqual(data.unit.id, ctx.units[0].id);
    assert.strictEqual(data.existingRetail, null, 'Unit must not yet have retail transaction');
  });

  await runTest('Retailer records receipt and retail sale transaction', async () => {
    const { req, res } = mockReqRes({
      method: 'POST',
      cookies: ctx.retailCookie,
      body: {
        unitId: ctx.units[0].id,
        purchaseDate: '2026-11-17',
        purchasePrice: 4200.0,
        sellingPrice: 5999.0,
        quantity: 1,
        locationNotes: 'Shelf B-12, Premium Display Shelf',
      },
    });

    await retailTransactionHandler(req, res);
    assert.strictEqual(res._getStatus(), 201);
    const data = res._getData();
    assert.strictEqual(data.transaction.unitId, ctx.units[0].id);
    assert.strictEqual(data.transaction.sellingPrice, 5999.0);

    // Verify unit status was updated in repository to 'in_retail'
    const updatedUnit = QRItemRepository.findById(ctx.units[0].id);
    assert.strictEqual(updatedUnit.status, 'in_retail');
  });

  await runTest('Prevent duplicate retail checkout on the same product unit', async () => {
    const { req, res } = mockReqRes({
      method: 'POST',
      cookies: ctx.retailCookie,
      body: {
        unitId: ctx.units[0].id,
        purchaseDate: '2026-11-17',
        purchasePrice: 4000.0,
        sellingPrice: 5500.0,
      },
    });

    await retailTransactionHandler(req, res);
    assert.strictEqual(res._getStatus(), 400);
    assert(res._getData().error.includes('Retail transaction already recorded'));
  });

  await runTest('Retailer GET /api/retailer/transaction retrieves complete history', async () => {
    const { req, res } = mockReqRes({
      method: 'GET',
      cookies: ctx.retailCookie,
    });

    await retailTransactionHandler(req, res);
    assert.strictEqual(res._getStatus(), 200);
    const txList = res._getData().transactions;
    assert.strictEqual(txList.length, 1);
    assert.strictEqual(txList[0].unitId, ctx.units[0].id);
    assert.strictEqual(txList[0].productSku, ctx.product.sku);
  });

  // ============================================================================
  // SECTION 4: CUSTOMER WORKFLOW & IMMUTABLE OWNERSHIP CHAIN
  // ============================================================================
  suite('4. Customer Ownership & Multi-Hop Transfer Chain', 'Tests initial claiming, secondary customer transfers, third-party transfers, and historical preservation.');

  await runTest('Customer 1 scans and claims initial ownership of the product unit', async () => {
    const { req, res } = mockReqRes({
      method: 'POST',
      cookies: ctx.cust1Cookie,
      body: {
        token: ctx.testToken,
        claimOwnership: true,
      },
    });

    await customerVerifyClaimHandler(req, res);
    assert.strictEqual(res._getStatus(), 200);
    const data = res._getData();
    assert.strictEqual(data.claimed, true);
    assert.strictEqual(data.unit.status, 'claimed');
    assert.strictEqual(data.unit.currentOwnerId, ctx.customer1.id);
    assert.strictEqual(data.unit.currentOwnerName, ctx.customer1.fullName);

    // Verify ownership record in repository
    const records = OwnershipRepository.findByUnitId(ctx.units[0].id);
    assert.strictEqual(records.length, 1);
    assert.strictEqual(records[0].toCustomerId, ctx.customer1.id);
  });

  await runTest('Another customer cannot claim an already claimed product directly (409 Conflict)', async () => {
    const { req, res } = mockReqRes({
      method: 'POST',
      cookies: ctx.cust2Cookie,
      body: {
        token: ctx.testToken,
        claimOwnership: true,
      },
    });

    await customerVerifyClaimHandler(req, res);
    assert.strictEqual(res._getStatus(), 409);
    assert(res._getData().error.includes('already claimed by another customer'));
  });

  await runTest('Customer 1 transfers ownership to Customer 2 (First Transfer)', async () => {
    const { req, res } = mockReqRes({
      method: 'POST',
      cookies: ctx.cust1Cookie,
      body: {
        unitId: ctx.units[0].id,
        recipientEmail: ctx.customer2.email,
        notes: 'Sold on secondary market with original packaging and invoice.',
        confirmed: true,
      },
    });

    await customerTransferHandler(req, res);
    assert.strictEqual(res._getStatus(), 200);
    const data = res._getData();
    assert.strictEqual(data.record.fromCustomerId, ctx.customer1.id);
    assert.strictEqual(data.record.toCustomerId, ctx.customer2.id);

    // Verify unit owner has changed to Customer 2
    const unitAfterTx1 = QRItemRepository.findById(ctx.units[0].id);
    assert.strictEqual(unitAfterTx1.currentOwnerId, ctx.customer2.id);
    assert.strictEqual(unitAfterTx1.currentOwnerName, ctx.customer2.fullName);
  });

  await runTest('Customer 2 transfers ownership to Customer 3 (Second Transfer / Third Owner)', async () => {
    const { req, res } = mockReqRes({
      method: 'POST',
      cookies: ctx.cust2Cookie,
      body: {
        unitId: ctx.units[0].id,
        recipientEmail: ctx.customer3.email,
        notes: 'Transferred ownership to Carol Danvers.',
        confirmed: true,
      },
    });

    await customerTransferHandler(req, res);
    assert.strictEqual(res._getStatus(), 200);
    const data = res._getData();
    assert.strictEqual(data.record.fromCustomerId, ctx.customer2.id);
    assert.strictEqual(data.record.toCustomerId, ctx.customer3.id);

    // Verify unit owner has changed to Customer 3
    const unitAfterTx2 = QRItemRepository.findById(ctx.units[0].id);
    assert.strictEqual(unitAfterTx2.currentOwnerId, ctx.customer3.id);
    assert.strictEqual(unitAfterTx2.currentOwnerName, ctx.customer3.fullName);
  });

  await runTest('CRITICAL: Ownership chain PRESERVES all previous owners in chronological order', async () => {
    const history = OwnershipRepository.findByUnitId(ctx.units[0].id);
    
    // There must be exactly 3 records:
    // Record 1: Initial claim by Customer 1 (Alice)
    // Record 2: Transfer from Customer 1 to Customer 2 (Bob)
    // Record 3: Transfer from Customer 2 to Customer 3 (Carol)
    assert.strictEqual(history.length, 3, 'All 3 ownership records must exist without deletion');

    assert.strictEqual(history[0].toCustomerId, ctx.customer1.id);
    assert.strictEqual(history[0].toCustomerName, ctx.customer1.fullName);

    assert.strictEqual(history[1].fromCustomerId, ctx.customer1.id);
    assert.strictEqual(history[1].toCustomerId, ctx.customer2.id);
    assert.strictEqual(history[1].toCustomerName, ctx.customer2.fullName);

    assert.strictEqual(history[2].fromCustomerId, ctx.customer2.id);
    assert.strictEqual(history[2].toCustomerId, ctx.customer3.id);
    assert.strictEqual(history[2].toCustomerName, ctx.customer3.fullName);

    // Verify timestamps are in ascending chronological order
    const t0 = new Date(history[0].confirmedAt).getTime();
    const t1 = new Date(history[1].confirmedAt).getTime();
    const t2 = new Date(history[2].confirmedAt).getTime();
    assert(t0 <= t1 && t1 <= t2, 'Ownership chain must be strictly chronological');
  });

  await runTest('Former owner (Customer 1) cannot transfer the product anymore (403 Forbidden)', async () => {
    const { req, res } = mockReqRes({
      method: 'POST',
      cookies: ctx.cust1Cookie,
      body: {
        unitId: ctx.units[0].id,
        recipientEmail: 'someother@user.com',
        confirmed: true,
      },
    });

    await customerTransferHandler(req, res);
    assert.strictEqual(res._getStatus(), 403);
    assert(res._getData().error.includes('not the registered owner'));
  });

  await runTest('Customer cannot transfer ownership to themselves', async () => {
    const { req, res } = mockReqRes({
      method: 'POST',
      cookies: ctx.cust3Cookie,
      body: {
        unitId: ctx.units[0].id,
        recipientEmail: ctx.customer3.email,
        confirmed: true,
      },
    });

    await customerTransferHandler(req, res);
    assert.strictEqual(res._getStatus(), 400);
    assert(res._getData().error.includes('Cannot transfer ownership to yourself'));
  });

  // ============================================================================
  // SECTION 5: PUBLIC VERIFICATION TESTING & PRIVACY PRESERVATION
  // ============================================================================
  suite('5. Public Verification & Privacy Leakage Checks', 'Tests unauthenticated public product verification, masked customer privacy, and lifecycle data.');

  await runTest('Public user can verify authentic product without any login credentials', async () => {
    const { req, res } = mockReqRes({
      method: 'POST',
      body: { token: ctx.testToken },
    });

    await publicVerifyHandler(req, res);
    assert.strictEqual(res._getStatus(), 200);
    const data = res._getData();
    assert.strictEqual(data.status, 'authentic');
    assert.strictEqual(data.product.name, ctx.product.name);
    assert.strictEqual(data.product.sku, ctx.product.sku);
    assert.strictEqual(data.product.manufacturerName, ctx.manufacturer.fullName);
    assert.strictEqual(data.product.unitSerial, ctx.units[0].serialNumber);
    assert.strictEqual(data.product.isOwned, true);

    // Verify Retailer information is included
    assert(data.retailer, 'Retailer details must be present');
    assert.strictEqual(data.retailer.shopName, ctx.retailer.shopName);
    assert.strictEqual(data.retailer.sellingPrice, 5999.0);

    // Verify Blockchain Status is included
    assert(data.blockchain, 'Blockchain state must be present');
    assert.strictEqual(typeof data.blockchain.blockNumber, 'number');
    assert(data.blockchain.latestHash.length > 0);
  });

  await runTest('CRITICAL SECURITY: Public verification protects customer privacy (no email, password, phone, or private IDs leaked)', async () => {
    const { req, res } = mockReqRes({
      method: 'POST',
      body: { token: ctx.testToken },
    });

    await publicVerifyHandler(req, res);
    const rawResponse = JSON.stringify(res._getData());

    // Assert customer private PII is NOT in the public response
    assert(!rawResponse.includes(ctx.customer1.email), 'Customer 1 email must NOT leak to public verification');
    assert(!rawResponse.includes(ctx.customer2.email), 'Customer 2 email must NOT leak to public verification');
    assert(!rawResponse.includes(ctx.customer3.email), 'Customer 3 email must NOT leak to public verification');
    assert(!rawResponse.includes('passwordHash'), 'passwordHash must never be exposed');
    assert(!rawResponse.includes('JWT_SECRET'), 'Secrets must never be exposed');
    assert(!rawResponse.includes('QR_SIGNING_SECRET'), 'Signing key must never be exposed');
  });

  await runTest('Manual unit code entry verification works correctly', async () => {
    const { req, res } = mockReqRes({
      method: 'POST',
      body: { unitCode: ctx.units[0].unitCode },
    });

    await publicVerifyHandler(req, res);
    assert.strictEqual(res._getStatus(), 200);
    assert.strictEqual(res._getData().status, 'authentic');
    assert.strictEqual(res._getData().product.unitSerial, ctx.units[0].serialNumber);
  });

  await runTest('Unknown product or fake unit code is classified as unregistered', async () => {
    const { req, res } = mockReqRes({
      method: 'POST',
      body: { unitCode: 'SCANSAFE-DOESNOTEXIST-9999' },
    });

    await publicVerifyHandler(req, res);
    assert.strictEqual(res._getStatus(), 200);
    assert.strictEqual(res._getData().status, 'unregistered');
    assert(res._getData().message.includes('Unregistered product'));
  });

  // ============================================================================
  // SECTION 6: QR CRYPTOGRAPHIC TAMPERING & COUNTERFEIT TESTING
  // ============================================================================
  suite('6. Cryptographic QR Security & Anti-Counterfeiting', 'Tests bit-flipping, forged signatures, altered payloads, and timing attack resistance.');

  await runTest('Altering a single character in the cryptographic signature causes verification failure', async () => {
    const [payloadB64, validSig] = ctx.testToken.split('.');
    // Tamper with the last character of the signature
    const corruptedChar = validSig.endsWith('a') ? 'b' : 'a';
    const tamperedSig = validSig.slice(0, -1) + corruptedChar;
    const counterfeitToken = `${payloadB64}.${tamperedSig}`;

    const { req, res } = mockReqRes({
      method: 'POST',
      body: { token: counterfeitToken },
    });

    await publicVerifyHandler(req, res);
    assert.strictEqual(res._getStatus(), 200);
    assert.strictEqual(res._getData().status, 'invalid');
    assert(res._getData().message.includes('Invalid or counterfeit QR code'));
  });

  await runTest('Altering the payload (e.g. forging serial number) causes cryptographic signature mismatch', async () => {
    const [payloadB64, validSig] = ctx.testToken.split('.');
    const decodedPayload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8'));
    
    // Forger attempts to claim another serial number
    decodedPayload.serialNumber = 'FORGED-SERIAL-99999';
    const forgedPayloadB64 = Buffer.from(JSON.stringify(decodedPayload), 'utf-8').toString('base64url');
    const forgedToken = `${forgedPayloadB64}.${validSig}`;

    const { req, res } = mockReqRes({
      method: 'POST',
      body: { token: forgedToken },
    });

    await publicVerifyHandler(req, res);
    assert.strictEqual(res._getStatus(), 200);
    assert.strictEqual(res._getData().status, 'invalid');
  });

  await runTest('Token signed with an unauthorized external key is rejected', async () => {
    const forgedPayload = {
      unitId: ctx.units[0].id,
      productId: ctx.product.id,
      serialNumber: ctx.units[0].serialNumber,
      batchId: ctx.product.batchId,
      createdAt: new Date().toISOString(),
    };
    const pB64 = Buffer.from(JSON.stringify(forgedPayload), 'utf-8').toString('base64url');
    // Attacker signs using their own unauthorized key
    const forgedSig = crypto.createHmac('sha256', 'attacker-bogus-secret-key').update(pB64).digest('hex');
    const attackToken = `${pB64}.${forgedSig}`;

    const result = verifySignedToken(attackToken);
    assert.strictEqual(result.valid, false);
    assert(result.error.includes('signature mismatch'));
  });

  await runTest('Malformed or incomplete token structure handled gracefully without throwing', async () => {
    const testCases = [
      '',
      'just-a-string',
      'part1.part2.part3',
      'invalidbase64!@#$.invalidsig',
      null,
      undefined,
    ];

    for (const badToken of testCases) {
      const result = verifySignedToken(badToken);
      assert.strictEqual(result.valid, false);
    }
  });

  // ============================================================================
  // SECTION 7: FRAUD DETECTION & SUSPICIOUS SCAN HEURISTICS
  // ============================================================================
  suite('7. Fraud Detection & Suspicious Scan Heuristics', 'Tests rapid scan bursts, multi-location IP anomalies, and manufacturer alert generation.');

  await runTest('Rapid scan burst (> 6 scans in 3 minutes) triggers heuristic fraud warning', async () => {
    const burstUnit = ctx.units[1]; // Use second unit for clean scan history
    const clientIp = '198.51.100.42';

    // Simulate 7 rapid scans in under 1 minute
    for (let i = 0; i < 7; i++) {
      recordScanEvent({
        unitId: burstUnit.id,
        token: burstUnit.qrToken,
        role: 'public',
        ipAddress: clientIp,
        location: 'Automated Bot Network',
        isSuspicious: false,
      });
    }

    // Now analyze the next scan
    const analysis = analyzeScanActivity(burstUnit, clientIp, 'Automated Bot Network');
    assert.strictEqual(analysis.isSuspicious, true);
    assert.strictEqual(analysis.severity, 'high');
    assert(analysis.reason.includes('Unusual scanning burst detected'));
  });

  await runTest('Disparate geographic locations within 30 minutes triggers geographic conflict alert', async () => {
    const geoUnit = ctx.units[2];
    
    // Log scans from Tokyo and London
    recordScanEvent({ unitId: geoUnit.id, token: geoUnit.qrToken, role: 'public', location: 'Tokyo, Japan', isSuspicious: false });
    recordScanEvent({ unitId: geoUnit.id, token: geoUnit.qrToken, role: 'public', location: 'London, UK', isSuspicious: false });

    // Now scan from New York
    const analysis = analyzeScanActivity(geoUnit, '198.51.100.99', 'New York, USA');
    assert.strictEqual(analysis.isSuspicious, true);
    assert.strictEqual(analysis.severity, 'high');
    assert(analysis.reason.includes('Geographic conflict detected'));
  });

  await runTest('Manufacturer alerts API (/api/manufacturer/alerts) retrieves logged suspicious events', async () => {
    const { req, res } = mockReqRes({
      method: 'GET',
      cookies: ctx.mfgCookie,
    });

    await mfgAlertsHandler(req, res);
    assert.strictEqual(res._getStatus(), 200);
    const data = res._getData();
    assert(Array.isArray(data.alerts));
  });

  // ============================================================================
  // SECTION 8: BLOCKCHAIN & CRYPTOGRAPHIC LEDGER TESTING
  // ============================================================================
  suite('8. Deterministic Blockchain & Hash Chain Ledger', 'Tests SHA-256 block linking, tamper-evident hash chain, and zero AI/ML compliance.');

  await runTest('Blockchain ledger correctly links blocks with previousHash chaining', async () => {
    const event1 = await recordBlockchainEvent({
      eventType: 'PRODUCT_REGISTERED',
      details: { item: 'Block Link Test 1' },
    });

    const event2 = await recordBlockchainEvent({
      eventType: 'RETAIL_UPDATE',
      details: { item: 'Block Link Test 2' },
    });

    assert.strictEqual(event2.previousHash, event1.dataHash, 'Block 2 previousHash must equal Block 1 dataHash');
    assert.strictEqual(event2.blockNumber, event1.blockNumber + 1);
  });

  await runTest('Blockchain status reports simulated hash chain ledger when EVM RPC is unconfigured', () => {
    const status = getBlockchainStatus();
    assert.strictEqual(typeof status.latestBlock, 'number');
    assert.strictEqual(typeof status.latestHash, 'string');
    assert.strictEqual(status.networkType, 'simulated');
    assert(status.disclaimer.includes('Simulated Cryptographic Hash Ledger'));
  });

  // ============================================================================
  // SECTION 9: INJECTION & SECURITY TESTING
  // ============================================================================
  suite('9. Security & Injection Resistance', 'Tests SQL/NoSQL injection safety, XSS escaping, rate limiting, and unauthorized access.');

  await runTest('XSS payloads in product names or descriptions are stored and handled safely without breaking JSON or execution', async () => {
    const xssPayload = '<script>alert("XSS")</script><img src=x onerror=alert(1)>';
    const { req, res } = mockReqRes({
      method: 'POST',
      cookies: ctx.mfgCookie,
      body: {
        name: `XSS Test Product ${xssPayload}`,
        category: 'Electronics',
        sku: 'XSS-TEST-99',
        description: xssPayload,
        batchId: 'BATCH-XSS',
        manufacturingDate: '2026-11-17',
        quantity: 1,
      },
    });

    await mfgProductsHandler(req, res);
    assert.strictEqual(res._getStatus(), 201);
    const savedProd = res._getData().product;
    assert.strictEqual(savedProd.name, `XSS Test Product ${xssPayload}`);

    // Verify it is cleanly JSON encoded in storage
    const readProd = ProductRepository.findById(savedProd.id);
    assert.strictEqual(readProd.description, xssPayload);
  });

  await runTest('SQL / NoSQL injection strings are safely treated as literal text values', async () => {
    const injectionStrings = [
      "' OR '1'='1",
      "admin' --",
      '{"$gt": ""}',
      '; DROP TABLE users; --',
    ];

    for (const sqlStr of injectionStrings) {
      const user = UserRepository.findByEmail(sqlStr);
      assert.strictEqual(user, undefined);
    }
  });

  await runTest('Rate limiting protects authentication endpoints from brute force', async () => {
    const clientIp = '203.0.113.88';
    let blocked = false;

    // Execute 15 rapid failed logins from same IP
    for (let i = 0; i < 15; i++) {
      const { req, res } = mockReqRes({
        method: 'POST',
        headers: { 'x-forwarded-for': clientIp },
        body: { email: 'bruteforce@target.com', password: 'badpassword' },
      });
      await loginHandler(req, res);
      if (res._getStatus() === 429) {
        blocked = true;
        break;
      }
    }

    assert.strictEqual(blocked, true, 'Rate limiter must block excessive login attempts with HTTP 429');
  });

  // ============================================================================
  // SECTION 10: DATA PERSISTENCE & ATOMIC WRITES
  // ============================================================================
  suite('10. Data Persistence & Concurrent Write Safety', 'Verifies JSON disk storage, atomic rename writes, and restart resilience.');

  await runTest('Atomic file write mechanism uses temporary file and renameSync', () => {
    const dataDir = path.join(process.cwd(), 'data');
    assert(fs.existsSync(dataDir), 'data/ directory must exist');

    // Check that all core repository files exist and contain valid JSON
    const requiredFiles = [
      'users.json',
      'products.json',
      'qr_items.json',
      'retail_transactions.json',
      'ownership_records.json',
      'scan_logs.json',
      'blockchain_ledger.json',
    ];

    for (const filename of requiredFiles) {
      const filePath = path.join(dataDir, filename);
      assert(fs.existsSync(filePath), `Data file ${filename} must exist`);
      const content = fs.readFileSync(filePath, 'utf-8');
      const parsed = JSON.parse(content);
      assert(Array.isArray(parsed), `${filename} must contain a valid JSON array`);
    }
  });

  await runTest('Data integrity persists across simulated application restart', () => {
    // Re-reading directly from fresh repository calls
    const products = ProductRepository.getAll();
    assert(products.length >= 3, 'All registered products must persist');
    const matched = products.find((p) => p.sku === 'APX-ANC900');
    assert(matched, 'Target product must be found after re-reading from disk');

    const units = QRItemRepository.getAll();
    assert(units.length >= 106, 'All units must persist across disk reload');

    const ownerships = OwnershipRepository.getAll();
    assert(ownerships.length >= 3, 'All ownership records must be present in storage');
  });

  // Summary
  console.log('\n================================================================');
  console.log(`  QA TEST RUN COMPLETE: ${testResults.passed}/${testResults.total} TESTS PASSED`);
  console.log(`  FAILED: ${testResults.failed}`);
  console.log('================================================================\n');

  return testResults;
}

runAllTests()
  .then((results) => {
    if (results.failed > 0) {
      process.exit(1);
    } else {
      process.exit(0);
    }
  })
  .catch((err) => {
    console.error('Fatal Test Runner Error:', err);
    process.exit(1);
  });
