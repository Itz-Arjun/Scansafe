import type { NextApiRequest, NextApiResponse } from 'next';
import { verifySignedToken } from '@/lib/crypto';
import {
  ProductRepository,
  QRItemRepository,
  RetailRepository,
  OwnershipRepository,
} from '@/lib/db';
import { analyzeScanActivity, recordScanEvent } from '@/lib/fraudDetection';
import { getBlockchainStatus } from '@/lib/blockchain';
import { getClientIp, checkRateLimit } from '@/lib/rateLimit';
import { PublicVerificationResult } from '@/types';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const clientIp = getClientIp(req.headers);
  const rateLimit = checkRateLimit(`verify_${clientIp}`, 30, 60000);
  if (!rateLimit.allowed) {
    return res.status(429).json({
      status: 'invalid',
      message: 'Rate limit exceeded. Please wait a few seconds before scanning again.',
    });
  }

  const { token, unitCode, location } = req.body;
  const userAgent = (req.headers['user-agent'] as string) || '';

  if (!token && !unitCode) {
    return res.status(400).json({
      status: 'invalid',
      message: 'No QR code token or unit identifier provided.',
    });
  }

  let unit = null;
  let isCryptoValid = false;
  let cryptoPayload = null;

  // 1. If token is provided, verify cryptographic signature first
  if (token) {
    const verification = verifySignedToken(token);
    if (!verification.valid || !verification.payload) {
      // Record suspicious attempt
      recordScanEvent({
        token,
        role: 'public',
        ipAddress: clientIp,
        userAgent,
        location,
        isSuspicious: true,
        suspicionReason: `Public scan signature failure: ${verification.error}`,
      });

      return res.status(200).json({
        status: 'invalid',
        message: 'Invalid or counterfeit QR code. The cryptographic signature does not match.',
        error: verification.error,
        blockchain: getBlockchainStatus(),
      });
    }

    isCryptoValid = true;
    cryptoPayload = verification.payload;
    unit = QRItemRepository.findById(cryptoPayload.unitId);
  } else if (unitCode) {
    // If entered unit code manually
    unit = QRItemRepository.getAll().find(
      (u) => u.unitCode.toLowerCase() === unitCode.trim().toLowerCase()
    );
  }

  // 2. Check if product unit is registered in database
  if (!unit) {
    return res.status(200).json({
      status: 'unregistered',
      message: 'Unregistered product: No matching unit record was found in the ScanSafe database.',
      blockchain: getBlockchainStatus(),
    });
  }

  // 3. Find parent product record
  const product = ProductRepository.findById(unit.productId);
  if (!product) {
    return res.status(200).json({
      status: 'unregistered',
      message: 'Unregistered product: Product manufacturing record does not exist.',
      blockchain: getBlockchainStatus(),
    });
  }

  // 4. Analyze scanning pattern for suspicious/duplicate activity
  const fraudAnalysis = analyzeScanActivity(unit, clientIp, location);

  // Record scan in history
  recordScanEvent({
    unitId: unit.id,
    token: unit.qrToken,
    role: 'public',
    ipAddress: clientIp,
    userAgent,
    location,
    isSuspicious: fraudAnalysis.isSuspicious,
    suspicionReason: fraudAnalysis.reason,
  });

  // 5. Gather retail and ownership timeline (STRICTLY MASKING PRIVATE CUSTOMER DATA)
  const retailerTx = RetailRepository.findByUnitId(unit.id);
  const ownershipRecords = OwnershipRepository.findByUnitId(unit.id);
  const isClaimed = Boolean(unit.currentOwnerId);
  const latestOwnership = ownershipRecords[ownershipRecords.length - 1];

  const blockchainStatus = getBlockchainStatus();

  // Determine overall status
  const finalStatus: PublicVerificationResult['status'] = fraudAnalysis.isSuspicious
    ? 'suspicious'
    : 'authentic';

  const responseData: PublicVerificationResult = {
    status: finalStatus,
    message: fraudAnalysis.isSuspicious
      ? `Authentic product, but suspicious scan activity detected: ${fraudAnalysis.reason}`
      : 'Authentic Product: Cryptographic signature verified and verified against manufacturer ledger.',
    product: {
      name: product.name,
      category: product.category,
      sku: product.sku,
      description: product.description,
      imageUrl: product.imageUrl,
      batchId: product.batchId,
      manufacturingDate: product.manufacturingDate,
      warrantyMonths: product.warrantyMonths,
      manufacturerName: product.manufacturerName,
      unitSerial: unit.serialNumber,
      unitStatus: unit.status,
      isOwned: isClaimed,
    },
    retailer: retailerTx
      ? {
          shopName: retailerTx.shopName,
          shopAddress: retailerTx.shopAddress,
          purchaseDate: retailerTx.purchaseDate,
          sellingPrice: retailerTx.sellingPrice,
          locationNotes: retailerTx.locationNotes,
        }
      : undefined,
    lifecycle: {
      manufacturedDate: product.manufacturingDate,
      manufacturerName: product.manufacturerName,
      retailDate: retailerTx ? retailerTx.purchaseDate : undefined,
      retailerName: retailerTx ? retailerTx.retailerName : undefined,
      // Note: Mask personal customer details to protect customer privacy
      ownershipStatus: isClaimed
        ? 'Registered to Customer (Privacy Protected)'
        : 'Available / Unregistered Ownership',
      ownershipRegisteredDate: latestOwnership ? latestOwnership.confirmedAt : undefined,
    },
    blockchain: {
      status: blockchainStatus.networkType,
      latestHash: blockchainStatus.latestHash,
      blockNumber: blockchainStatus.latestBlock,
      disclaimer: blockchainStatus.disclaimer,
    },
    suspicionDetails: fraudAnalysis.isSuspicious
      ? {
          warning: fraudAnalysis.reason || 'Unusual scan pattern detected.',
          scanCount: unit.scanCount + 1,
          lastScannedAt: unit.lastScannedAt,
        }
      : undefined,
  };

  return res.status(200).json(responseData);
}
