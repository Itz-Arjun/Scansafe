import type { NextApiRequest, NextApiResponse } from 'next';
import { requireRole } from '@/lib/auth';
import {
  ProductRepository,
  QRItemRepository,
  RetailRepository,
  OwnershipRepository,
} from '@/lib/db';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const user = requireRole(req, res, ['customer']);
  if (!user) return;

  const ownedUnits = QRItemRepository.findByOwner(user.id);
  const allProducts = ProductRepository.getAll();
  const allRetail = RetailRepository.getAll();
  const allOwnership = OwnershipRepository.getAll();

  const productsWithDetails = ownedUnits.map((unit) => {
    const product = allProducts.find((p) => p.id === unit.productId);
    const retail = allRetail.find((r) => r.unitId === unit.id);
    const history = allOwnership
      .filter((o) => o.unitId === unit.id)
      .sort((a, b) => new Date(a.requestedAt).getTime() - new Date(b.requestedAt).getTime());

    // Calculate warranty expiry date
    let warrantyExpiresAt: string | null = null;
    if (product?.manufacturingDate && product?.warrantyMonths) {
      const mDate = new Date(product.manufacturingDate);
      mDate.setMonth(mDate.getMonth() + product.warrantyMonths);
      warrantyExpiresAt = mDate.toISOString().split('T')[0];
    }

    return {
      unit,
      product,
      retail: retail || null,
      history,
      warrantyExpiresAt,
    };
  });

  return res.status(200).json({ ownedProducts: productsWithDetails });
}
