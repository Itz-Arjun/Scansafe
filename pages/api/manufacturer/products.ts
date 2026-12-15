import type { NextApiRequest, NextApiResponse } from 'next';
import QRCode from 'qrcode';
import { requireRole } from '@/lib/auth';
import { ProductRepository, QRItemRepository } from '@/lib/db';
import { generateSignedToken } from '@/lib/crypto';
import { recordBlockchainEvent } from '@/lib/blockchain';
import { Product, ProductCategory, QRItem } from '@/types';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const user = requireRole(req, res, ['manufacturer']);
  if (!user) return;

  if (req.method === 'GET') {
    const { search, category, batch } = req.query;
    let products = ProductRepository.findByManufacturer(user.id);

    if (search && typeof search === 'string') {
      const q = search.toLowerCase();
      products = products.filter(
        (p) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)
      );
    }

    if (category && typeof category === 'string' && category !== 'ALL') {
      products = products.filter((p) => p.category === category);
    }

    if (batch && typeof batch === 'string' && batch.trim()) {
      products = products.filter((p) => p.batchId.toLowerCase().includes(batch.toLowerCase()));
    }

    // Attach units for each product
    const allUnits = QRItemRepository.getAll();
    const enrichedProducts = products.map((prod) => {
      const units = allUnits.filter((u) => u.productId === prod.id);
      return {
        ...prod,
        units,
        unitsCount: units.length,
      };
    });

    return res.status(200).json({ products: enrichedProducts });
  }

  if (req.method === 'POST') {
    const {
      name,
      category,
      sku,
      description,
      imageUrl,
      batchId,
      manufacturingDate,
      warrantyMonths,
      quantity,
    } = req.body;

    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ error: 'Product name is required.' });
    }

    if (!category || !sku || !batchId || !manufacturingDate) {
      return res.status(400).json({ error: 'Category, SKU, Batch ID, and Manufacturing Date are required.' });
    }

    const qty = parseInt(quantity, 10);
    if (isNaN(qty) || qty < 1 || qty > 500) {
      return res.status(400).json({ error: 'Manufactured quantity must be between 1 and 500 units per batch.' });
    }

    const productId = `prod-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const product: Product = {
      id: productId,
      manufacturerId: user.id,
      manufacturerName: user.fullName,
      name: name.trim(),
      category: category as ProductCategory,
      sku: sku.trim().toUpperCase(),
      description: description ? description.trim() : '',
      imageUrl: imageUrl || undefined,
      batchId: batchId.trim().toUpperCase(),
      manufacturingDate,
      warrantyMonths: Number(warrantyMonths) || 12,
      quantity: qty,
      createdAt: new Date().toISOString(),
    };

    ProductRepository.create(product);

    // Generate unique QR codes for each unit
    const units: QRItem[] = [];
    const timestamp = new Date().toISOString();

    for (let i = 1; i <= qty; i++) {
      const unitId = `unit-${Date.now()}-${i}-${Math.random().toString(36).substring(2, 6)}`;
      const serialNumber = `${product.sku}-${product.batchId}-${String(i).padStart(4, '0')}`;
      const unitCode = `SCANSAFE-${serialNumber}`;

      const qrToken = generateSignedToken({
        unitId,
        productId,
        serialNumber,
        batchId: product.batchId,
        createdAt: timestamp,
      });

      // Generate visual QR code as high-resolution base64 PNG
      // Embeds the cryptographic token
      const qrCodeDataUrl = await QRCode.toDataURL(qrToken, {
        errorCorrectionLevel: 'H',
        margin: 2,
        width: 320,
        color: {
          dark: '#000000',
          light: '#ffffff',
        },
      });

      units.push({
        id: unitId,
        productId,
        serialNumber,
        unitCode,
        qrToken,
        qrCodeDataUrl,
        status: 'manufactured',
        createdAt: timestamp,
        scanCount: 0,
      });
    }

    QRItemRepository.createMany(units);

    // Record on Blockchain Ledger
    await recordBlockchainEvent({
      eventType: 'PRODUCT_REGISTERED',
      productId: product.id,
      details: {
        manufacturerId: user.id,
        manufacturerName: user.fullName,
        productName: product.name,
        sku: product.sku,
        batchId: product.batchId,
        quantity: product.quantity,
      },
    });

    await recordBlockchainEvent({
      eventType: 'QR_GENERATED',
      productId: product.id,
      details: {
        totalUnits: units.length,
        batchId: product.batchId,
        firstSerial: units[0]?.serialNumber,
        lastSerial: units[units.length - 1]?.serialNumber,
      },
    });

    return res.status(201).json({
      message: `Product registered and ${units.length} unique QR codes generated successfully.`,
      product,
      units,
    });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
