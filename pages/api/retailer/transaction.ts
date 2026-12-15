import type { NextApiRequest, NextApiResponse } from 'next';
import { requireRole } from '@/lib/auth';
import { ProductRepository, QRItemRepository, RetailRepository } from '@/lib/db';
import { recordBlockchainEvent } from '@/lib/blockchain';
import { RetailTransaction } from '@/types';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const user = requireRole(req, res, ['retailer']);
  if (!user) return;

  if (req.method === 'GET') {
    const transactions = RetailRepository.findByRetailer(user.id);
    const allProducts = ProductRepository.getAll();
    const allUnits = QRItemRepository.getAll();

    const enriched = transactions.map((tx) => {
      const unit = allUnits.find((u) => u.id === tx.unitId);
      const prod = allProducts.find((p) => p.id === tx.productId);
      return {
        ...tx,
        productName: prod?.name || 'Unknown Product',
        productSku: prod?.sku || '',
        serialNumber: unit?.serialNumber || '',
        category: prod?.category || '',
      };
    });

    return res.status(200).json({ transactions: enriched });
  }

  if (req.method === 'POST') {
    const {
      unitId,
      purchaseDate,
      purchasePrice,
      sellingPrice,
      quantity,
      locationNotes,
      shopName,
      shopAddress,
    } = req.body;

    if (!unitId || !purchaseDate || purchasePrice === undefined || sellingPrice === undefined) {
      return res.status(400).json({
        error: 'Unit ID, Purchase Date, Purchase Price, and Selling Price are required.',
      });
    }

    const unit = QRItemRepository.findById(unitId);
    if (!unit) {
      return res.status(404).json({ error: 'Product unit not found.' });
    }

    const product = ProductRepository.findById(unit.productId);
    if (!product) {
      return res.status(404).json({ error: 'Associated product record not found.' });
    }

    // Check if retailer already registered this unit
    const existing = RetailRepository.findByUnitId(unitId);
    if (existing) {
      return res.status(400).json({
        error: 'Retail transaction already recorded for this product unit.',
      });
    }

    const transaction: RetailTransaction = {
      id: `rtx-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      unitId,
      productId: unit.productId,
      retailerId: user.id,
      retailerName: user.fullName,
      shopName: (shopName || user.shopName || 'Retail Outlet').trim(),
      shopAddress: (shopAddress || user.shopAddress || '').trim(),
      purchaseDate,
      purchasePrice: parseFloat(purchasePrice) || 0,
      sellingPrice: parseFloat(sellingPrice) || 0,
      quantity: parseInt(quantity, 10) || 1,
      locationNotes: locationNotes ? locationNotes.trim() : undefined,
      createdAt: new Date().toISOString(),
    };

    RetailRepository.create(transaction);

    // Update unit status to 'in_retail'
    QRItemRepository.update(unit.id, {
      status: 'in_retail',
    });

    // Record on Blockchain Ledger
    await recordBlockchainEvent({
      eventType: 'RETAIL_UPDATE',
      unitId: unit.id,
      productId: unit.productId,
      details: {
        retailerId: user.id,
        retailerName: user.fullName,
        shopName: transaction.shopName,
        shopAddress: transaction.shopAddress,
        purchaseDate: transaction.purchaseDate,
        sellingPrice: transaction.sellingPrice,
      },
    });

    return res.status(201).json({
      message: 'Retail transaction recorded successfully.',
      transaction,
    });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
