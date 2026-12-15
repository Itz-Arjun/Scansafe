import { QRItem, ScanLog } from '@/types';
import { ScanLogRepository, QRItemRepository } from './db';

export interface FraudAnalysisResult {
  isSuspicious: boolean;
  severity: 'safe' | 'low' | 'medium' | 'high';
  reason?: string;
  totalScans: number;
  recentScansCount: number;
}

/**
 * Analyzes scanning history for duplicate or suspicious patterns.
 * Allows normal repeated scans (e.g. owner or retailer viewing the product),
 * but detects:
 * - Sudden bursts of rapid scanning (> 6 scans within 3 minutes)
 * - Scans from completely different locations/IPs within short intervals
 * - Scanning an un-retailed product by multiple distinct anonymous entities
 */
export function analyzeScanActivity(
  unit: QRItem,
  currentIp?: string,
  currentLocation?: string
): FraudAnalysisResult {
  const previousLogs = ScanLogRepository.findByUnitId(unit.id);
  const totalScans = (unit.scanCount || 0) + 1;

  const now = Date.now();
  const threeMinutesAgo = now - 3 * 60 * 1000;
  const recentLogs = previousLogs.filter(
    (log) => new Date(log.scannedAt).getTime() > threeMinutesAgo
  );

  // 1. High-frequency scan burst
  if (recentLogs.length >= 6) {
    return {
      isSuspicious: true,
      severity: 'high',
      reason: `Unusual scanning burst detected: ${recentLogs.length + 1} scans recorded in under 3 minutes. Potential automated scraping or counterfeit QR distribution.`,
      totalScans,
      recentScansCount: recentLogs.length + 1,
    };
  }

  // 2. Multi-location / Multi-IP rapid anomaly
  if (currentLocation && currentLocation.trim().length > 0) {
    const recentLocations = previousLogs
      .filter((log) => new Date(log.scannedAt).getTime() > now - 30 * 60 * 1000)
      .map((log) => log.location)
      .filter(Boolean) as string[];

    const distinctLocations = Array.from(new Set([...recentLocations, currentLocation]));
    if (distinctLocations.length >= 3) {
      return {
        isSuspicious: true,
        severity: 'high',
        reason: `Geographic conflict detected: Scanned from ${distinctLocations.length} disparate locations within 30 minutes (${distinctLocations.join(', ')}). Multiple physical copies suspected.`,
        totalScans,
        recentScansCount: recentLogs.length + 1,
      };
    }
  }

  // 3. Multi-IP rapid anomaly
  if (currentIp && currentIp !== '127.0.0.1' && currentIp !== '::1') {
    const recentIps = previousLogs
      .filter((log) => new Date(log.scannedAt).getTime() > now - 10 * 60 * 1000)
      .map((log) => log.ipAddress)
      .filter((ip) => ip && ip !== '127.0.0.1' && ip !== '::1') as string[];

    const distinctIps = Array.from(new Set([...recentIps, currentIp]));
    if (distinctIps.length >= 4) {
      return {
        isSuspicious: true,
        severity: 'medium',
        reason: `Multi-network conflict detected: Scanned across ${distinctIps.length} distinct IP addresses within 10 minutes.`,
        totalScans,
        recentScansCount: recentLogs.length + 1,
      };
    }
  }

  // 4. Excessive lifetime scans for an unsold or unverified unit
  if (unit.status === 'manufactured' && totalScans > 15) {
    return {
      isSuspicious: true,
      severity: 'medium',
      reason: `Unusual scanning volume (${totalScans} scans) for an item that has not yet entered retail distribution.`,
      totalScans,
      recentScansCount: recentLogs.length + 1,
    };
  }

  // Normal repeated scans (e.g. 2-5 scans by owner/retailer) are safe
  return {
    isSuspicious: false,
    severity: 'safe',
    totalScans,
    recentScansCount: recentLogs.length + 1,
  };
}

export function recordScanEvent(params: {
  unitId?: string;
  token?: string;
  role: string;
  ipAddress?: string;
  userAgent?: string;
  location?: string;
  isSuspicious: boolean;
  suspicionReason?: string;
}): ScanLog {
  const log: ScanLog = {
    id: `scan-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    unitId: params.unitId,
    token: params.token,
    scannedAt: new Date().toISOString(),
    role: params.role,
    ipAddress: params.ipAddress,
    userAgent: params.userAgent,
    location: params.location,
    isSuspicious: params.isSuspicious,
    suspicionReason: params.suspicionReason,
  };

  ScanLogRepository.create(log);
  if (params.unitId) {
    QRItemRepository.incrementScan(params.unitId);
  }

  return log;
}
