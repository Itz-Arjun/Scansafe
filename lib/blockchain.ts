import { ethers } from 'ethers';
import { BlockchainRepository } from './db';
import { BlockchainEvent } from '@/types';
import { sha256 } from './crypto';

// Optional real blockchain configuration
const RPC_URL = process.env.BLOCKCHAIN_RPC_URL;
const PRIVATE_KEY = process.env.BLOCKCHAIN_PRIVATE_KEY;
const CONTRACT_ADDRESS = process.env.BLOCKCHAIN_CONTRACT_ADDRESS;

export const isRealBlockchainConfigured = Boolean(RPC_URL && PRIVATE_KEY && CONTRACT_ADDRESS);

export interface RecordEventInput {
  eventType: BlockchainEvent['eventType'];
  unitId?: string;
  productId?: string;
  details?: Record<string, any>;
}

/**
 * Record a lifecycle event to the blockchain ledger.
 * If real RPC/wallet is configured, posts on-chain via ethers.js.
 * If not configured, records to local cryptographic hash chain explicitly marked as simulated.
 */
export async function recordBlockchainEvent(input: RecordEventInput): Promise<BlockchainEvent> {
  const latest = BlockchainRepository.getLatest();
  const previousHash = latest ? latest.dataHash : '0'.repeat(64);
  const blockNumber = (latest ? latest.blockNumber : 0) + 1;
  const timestamp = new Date().toISOString();

  const dataToHash = {
    blockNumber,
    previousHash,
    eventType: input.eventType,
    unitId: input.unitId || '',
    productId: input.productId || '',
    details: input.details || {},
    timestamp,
  };

  const dataHash = sha256(dataToHash);

  let txHash: string | undefined = undefined;
  let simulated = true;

  if (isRealBlockchainConfigured && RPC_URL && PRIVATE_KEY && CONTRACT_ADDRESS) {
    try {
      const provider = new ethers.JsonRpcProvider(RPC_URL);
      const wallet = new ethers.Wallet(PRIVATE_KEY, provider);
      // Optional real contract call or simple transaction with data payload
      const tx = await wallet.sendTransaction({
        to: CONTRACT_ADDRESS,
        data: ethers.hexlify(ethers.toUtf8Bytes(dataHash)),
      });
      const receipt = await tx.wait();
      txHash = receipt?.hash || tx.hash;
      simulated = false;
    } catch (err: any) {
      console.warn('Real blockchain broadcast failed, falling back to simulated ledger:', err.message);
      simulated = true;
    }
  }

  const event: BlockchainEvent = {
    id: `blk-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
    eventType: input.eventType,
    unitId: input.unitId,
    productId: input.productId,
    dataHash,
    previousHash,
    blockNumber,
    timestamp,
    simulated,
    txHash,
    details: input.details,
  };

  BlockchainRepository.append(event);
  return event;
}

export function getBlockchainStatus(): {
  isConfigured: boolean;
  networkType: 'real' | 'simulated';
  latestBlock: number;
  latestHash: string;
  disclaimer: string;
} {
  const latest = BlockchainRepository.getLatest();
  return {
    isConfigured: isRealBlockchainConfigured,
    networkType: isRealBlockchainConfigured ? 'real' : 'simulated',
    latestBlock: latest ? latest.blockNumber : 0,
    latestHash: latest ? latest.dataHash : '0'.repeat(64),
    disclaimer: isRealBlockchainConfigured
      ? 'Live Ethereum / EVM Network Integration'
      : 'Simulated Cryptographic Hash Ledger (Local secure cryptographic chain - no live EVM RPC configured)',
  };
}
