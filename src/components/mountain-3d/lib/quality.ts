// Tingkat kualitas render berdasarkan kemampuan perangkat: menentukan DPR, bayangan, dan antialias.
export type QualityTier = 'low' | 'high';

export interface QualityEnv {
  deviceMemory?: number;
  hardwareConcurrency?: number;
  /** Pointer sentuh (ponsel/tablet). */
  coarsePointer?: boolean;
}

function readNavigator(): QualityEnv {
  if (typeof navigator === 'undefined') return {};
  const nav = navigator as Navigator & { deviceMemory?: number };
  return { deviceMemory: nav.deviceMemory, hardwareConcurrency: nav.hardwareConcurrency };
}

export function pickQualityTier(env: QualityEnv = readNavigator()): QualityTier {
  const { deviceMemory, hardwareConcurrency, coarsePointer } = env;
  if (typeof deviceMemory === 'number' && deviceMemory > 0 && deviceMemory <= 4) return 'low';
  if (typeof hardwareConcurrency === 'number' && hardwareConcurrency > 0 && hardwareConcurrency <= 4) return 'low';
  if (coarsePointer) return 'low';
  return 'high';
}
