import type { NextApiRequest, NextApiResponse } from 'next';
import { requireRole } from '@/lib/auth';
import { ProductRepository, QRItemRepository, ScanLogRepository } from '@/lib/db';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const user = requireRole(req, res, ['manufacturer']);
  if (!user) return;

  const products = ProductRepository.findByManufacturer(user.id);
  const productIds = new Set(products.map((p) => p.id));

  const allUnits = QRItemRepository.getAll();
  const manufacturerUnits = allUnits.filter((u) => productIds.has(u.productId));
  const unitMap = new Map(manufacturerUnits.map((u) => [u.id, u]));

  const allSuspiciousLogs = ScanLogRepository.getSuspiciousLogs();
  const relevantAlerts = allSuspiciousLogs
    .filter((log) => log.unitId && unitMap.has(log.unitId))
    .map((log) => {
      const unit = unitMap.get(log.unitId!);
      const prod = products.find((p) => p.id === unit?.productId);
      return {
        ...log,
        productName: prod?.name || 'Unknown Product',
        productSku: prod?.sku || '',
        batchId: prod?.batchId || '',
        serialNumber: unit?.serialNumber || '',
      };
    })
    .sort((a, b) => new Date(b.scannedAt).getTime() - new Date(a.scannedAt).getTime());

  return res.status(200).json({ alerts: relevantAlerts });
}
