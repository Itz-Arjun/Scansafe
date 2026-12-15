import type { NextApiRequest, NextApiResponse } from 'next';
import { requireRole } from '@/lib/auth';
import { verifySignedToken } from '@/lib/crypto';
import {
  ProductRepository,
  QRItemRepository,
  RetailRepository,
  OwnershipRepository,
} from '@/lib/db';
import { analyzeScanActivity, recordScanEvent } from '@/lib/fraudDetection';
import { recordBlockchainEvent } from '@/lib/blockchain';
import { getClientIp } from '@/lib/rateLimit';
import { OwnershipRecord } from '@/types';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const user = requireRole(req, res, ['customer']);
  if (!user) return;

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { token, unitCode, claimOwnership, location } = req.body;
  const clientIp = getClientIp(req.headers);
  const userAgent = (req.headers['user-agent'] as string) || '';

  if (!token && !unitCode) {
    return res.status(400).json({ error: 'QR Token or Unit Code is required.' });
  }

  let unit = null;
  let verification = null;

  if (token) {
    verification = verifySignedToken(token);
    if (!verification.valid || !verification.payload) {
      recordScanEvent({
        token,
        role: 'customer',
        ipAddress: clientIp,
        userAgent,
        location,
        isSuspicious: true,
        suspicionReason: `Customer scan signature failure: ${verification.error}`,
      });
      return res.status(400).json({
        valid: false,
        error: 'Invalid or counterfeit QR token signature.',
      });
    }

    unit = QRItemRepository.findById(verification.payload.unitId);
  } else if (unitCode) {
    unit = QRItemRepository.getAll().find((u) => u.unitCode === unitCode.trim());
  }

  if (!unit) {
    return res.status(404).json({
      valid: false,
      error: 'Product unit not found in system.',
    });
  }

  const product = ProductRepository.findById(unit.productId);
  if (!product) {
    return res.status(404).json({
      valid: false,
      error: 'Manufacturer product record not found.',
    });
  }

  // Scan activity check
  const fraudCheck = analyzeScanActivity(unit, clientIp, location);
  recordScanEvent({
    unitId: unit.id,
    token: unit.qrToken,
    role: 'customer',
    ipAddress: clientIp,
    userAgent,
    location,
    isSuspicious: fraudCheck.isSuspicious,
    suspicionReason: fraudCheck.reason,
  });

  const retailerTx = RetailRepository.findByUnitId(unit.id);
  const ownershipHistory = OwnershipRepository.findByUnitId(unit.id);

  // If user requested to claim ownership
  if (claimOwnership) {
    if (unit.currentOwnerId) {
      if (unit.currentOwnerId === user.id) {
        return res.status(200).json({
          message: 'You already own this product.',
          alreadyOwned: true,
          unit,
          product,
        });
      }

      return res.status(409).json({
        error:
          'This product is already claimed by another customer. To transfer ownership, the current owner must initiate an ownership transfer.',
      });
    }

    // Register initial ownership
    const timestamp = new Date().toISOString();
    QRItemRepository.update(unit.id, {
      status: 'claimed',
      currentOwnerId: user.id,
      currentOwnerName: user.fullName,
    });

    const record: OwnershipRecord = {
      id: `own-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      unitId: unit.id,
      productId: unit.productId,
      toCustomerId: user.id,
      toCustomerName: user.fullName,
      status: 'confirmed',
      requestedAt: timestamp,
      confirmedAt: timestamp,
      notes: 'Initial ownership registration by customer',
    };

    OwnershipRepository.create(record);

    await recordBlockchainEvent({
      eventType: 'OWNERSHIP_CLAIMED',
      unitId: unit.id,
      productId: unit.productId,
      details: {
        ownerId: user.id,
        ownerName: user.fullName,
        serialNumber: unit.serialNumber,
        timestamp,
      },
    });

    return res.status(200).json({
      message: 'Product ownership successfully registered to your account!',
      claimed: true,
      unit: {
        ...unit,
        status: 'claimed',
        currentOwnerId: user.id,
        currentOwnerName: user.fullName,
      },
      product,
    });
  }

  // Standard verification query
  return res.status(200).json({
    valid: true,
    unit: {
      id: unit.id,
      serialNumber: unit.serialNumber,
      unitCode: unit.unitCode,
      status: unit.status,
      currentOwnerId: unit.currentOwnerId,
      currentOwnerName: unit.currentOwnerName,
      isOwnedByCaller: unit.currentOwnerId === user.id,
      scanCount: unit.scanCount + 1,
      qrToken: unit.qrToken,
    },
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
    },
    retailer: retailerTx
      ? {
          shopName: retailerTx.shopName,
          shopAddress: retailerTx.shopAddress,
          purchaseDate: retailerTx.purchaseDate,
          sellingPrice: retailerTx.sellingPrice,
        }
      : null,
    ownershipHistory,
    fraudWarning: fraudCheck.isSuspicious ? fraudCheck.reason : null,
  });
}
