import type { NextApiRequest, NextApiResponse } from 'next';
import JSZip from 'jszip';
import { requireRole } from '@/lib/auth';
import { ProductRepository, QRItemRepository } from '@/lib/db';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const user = requireRole(req, res, ['manufacturer']);
  if (!user) return;

  const { productId } = req.query;
  if (!productId || typeof productId !== 'string') {
    return res.status(400).json({ error: 'Product ID is required.' });
  }

  const product = ProductRepository.findById(productId);
  if (!product || product.manufacturerId !== user.id) {
    return res.status(404).json({ error: 'Product not found or unauthorized.' });
  }

  const units = QRItemRepository.findByProductId(productId);
  if (!units || units.length === 0) {
    return res.status(404).json({ error: 'No QR units found for this product.' });
  }

  const zip = new JSZip();
  const folder = zip.folder(`QRCodes_${product.sku}_${product.batchId}`);

  // Add QR images to ZIP
  for (const unit of units) {
    // Data URL format: "data:image/png;base64,..."
    const base64Data = unit.qrCodeDataUrl.replace(/^data:image\/png;base64,/, '');
    folder?.file(`${unit.serialNumber}.png`, base64Data, { base64: true });
  }

  // Add a manifest text file with details and tokens
  const manifestContent = [
    `ScanSafe Product QR Manifest`,
    `=============================`,
    `Product: ${product.name}`,
    `SKU: ${product.sku}`,
    `Batch ID: ${product.batchId}`,
    `Manufacturer: ${product.manufacturerName}`,
    `Manufacturing Date: ${product.manufacturingDate}`,
    `Total Units: ${units.length}`,
    `Generated At: ${new Date().toISOString()}`,
    ``,
    `Units & Tokens:`,
    ...units.map(
      (u, idx) =>
        `[${idx + 1}] Serial: ${u.serialNumber} | UnitCode: ${u.unitCode}\nToken: ${u.qrToken}\n`
    ),
  ].join('\n');

  folder?.file('manifest.txt', manifestContent);

  const zipBuffer = await zip.generateAsync({ type: 'nodebuffer' });

  res.setHeader('Content-Type', 'application/zip');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="scansafe-${product.sku}-${product.batchId}-qrcodes.zip"`
  );
  return res.send(zipBuffer);
}
