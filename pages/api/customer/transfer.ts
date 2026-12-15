import type { NextApiRequest, NextApiResponse } from 'next';
import { requireRole } from '@/lib/auth';
import {
  UserRepository,
  QRItemRepository,
  ProductRepository,
  OwnershipRepository,
} from '@/lib/db';
import { recordBlockchainEvent } from '@/lib/blockchain';
import { OwnershipRecord } from '@/types';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const user = requireRole(req, res, ['customer']);
  if (!user) return;

  if (req.method === 'GET') {
    // Return all transfer records involving this customer
    const records = OwnershipRepository.findByCustomer(user.id);
    return res.status(200).json({ transfers: records });
  }

  if (req.method === 'POST') {
    const { unitId, recipientEmail, notes, confirmed } = req.body;

    if (!unitId || !recipientEmail) {
      return res.status(400).json({ error: 'Product Unit ID and Recipient Email are required.' });
    }

    if (!confirmed) {
      return res.status(400).json({
        error: 'Confirmation is required to authorize product ownership transfer.',
      });
    }

    // 1. Verify current ownership
    const unit = QRItemRepository.findById(unitId);
    if (!unit) {
      return res.status(404).json({ error: 'Product unit not found.' });
    }

    if (unit.currentOwnerId !== user.id) {
      return res.status(403).json({
        error: 'Unauthorized: You are not the registered owner of this product.',
      });
    }

    // 2. Identify the new customer's account
    const targetEmail = recipientEmail.trim().toLowerCase();
    if (targetEmail === user.email.toLowerCase()) {
      return res.status(400).json({ error: 'Cannot transfer ownership to yourself.' });
    }

    const recipient = UserRepository.findByEmail(targetEmail);
    if (!recipient) {
      return res.status(404).json({
        error: `Customer account with email '${recipientEmail}' was not found. Please ask the recipient to register on ScanSafe first.`,
      });
    }

    if (recipient.role !== 'customer') {
      return res.status(400).json({
        error: 'Ownership can only be transferred to registered customer accounts.',
      });
    }

    const timestamp = new Date().toISOString();

    // 3. Update unit owner
    QRItemRepository.update(unit.id, {
      currentOwnerId: recipient.id,
      currentOwnerName: recipient.fullName,
      status: 'claimed',
    });

    // 4. Create new historical ownership record (never deleting past records)
    const transferRecord: OwnershipRecord = {
      id: `own-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      unitId: unit.id,
      productId: unit.productId,
      fromCustomerId: user.id,
      fromCustomerName: user.fullName,
      toCustomerId: recipient.id,
      toCustomerName: recipient.fullName,
      status: 'confirmed',
      requestedAt: timestamp,
      confirmedAt: timestamp,
      notes: notes ? notes.trim() : 'Ownership transferred between customers',
    };

    OwnershipRepository.create(transferRecord);

    // 5. Record on Blockchain Ledger
    await recordBlockchainEvent({
      eventType: 'OWNERSHIP_TRANSFERRED',
      unitId: unit.id,
      productId: unit.productId,
      details: {
        fromOwnerId: user.id,
        fromOwnerName: user.fullName,
        toOwnerId: recipient.id,
        toOwnerName: recipient.fullName,
        serialNumber: unit.serialNumber,
        timestamp,
      },
    });

    return res.status(200).json({
      message: `Ownership successfully transferred to ${recipient.fullName} (${recipient.email}).`,
      record: transferRecord,
    });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
