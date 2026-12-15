import type { NextApiRequest, NextApiResponse } from 'next';
import { requireRole } from '@/lib/auth';
import { verifySignedToken } from '@/lib/crypto';
import { ProductRepository, QRItemRepository, RetailRepository } from '@/lib/db';
import { analyzeScanActivity, recordScanEvent } from '@/lib/fraudDetection';
import { getClientIp } from '@/lib/rateLimit';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const user = requireRole(req, res, ['retailer']);
  if (!user) return;

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { token, unitCode, location } = req.body;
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
        role: 'retailer',
        ipAddress: clientIp,
        userAgent,
        location,
        isSuspicious: true,
        suspicionReason: `Invalid cryptographic signature during retailer verification: ${verification.error}`,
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
      error: 'Product unit is not registered in the system.',
    });
  }

  const product = ProductRepository.findById(unit.productId);
  if (!product) {
    return res.status(404).json({
      valid: false,
      error: 'Manufacturer product record not found.',
    });
  }

  // Check fraud / suspicious activity
  const fraudCheck = analyzeScanActivity(unit, clientIp, location);
  recordScanEvent({
    unitId: unit.id,
    token: unit.qrToken,
    role: 'retailer',
    ipAddress: clientIp,
    userAgent,
    location,
    isSuspicious: fraudCheck.isSuspicious,
    suspicionReason: fraudCheck.reason,
  });

  const existingRetail = RetailRepository.findByUnitId(unit.id);

  return res.status(200).json({
    valid: true,
    unit: {
      id: unit.id,
      serialNumber: unit.serialNumber,
      unitCode: unit.unitCode,
      status: unit.status,
      scanCount: unit.scanCount + 1,
      lastScannedAt: new Date().toISOString(),
      qrToken: unit.qrToken,
    },
    product: {
      id: product.id,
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
    existingRetail: existingRetail || null,
    fraudWarning: fraudCheck.isSuspicious ? fraudCheck.reason : null,
  });
}
