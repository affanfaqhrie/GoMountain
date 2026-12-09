import { describe, expect, it } from 'vitest';
import { pickQualityTier } from './quality.ts';

describe('pickQualityTier', () => {
  it('perangkat dengan RAM kecil → rendah', () => {
    expect(pickQualityTier({ deviceMemory: 4, hardwareConcurrency: 8 })).toBe('low');
    expect(pickQualityTier({ deviceMemory: 2 })).toBe('low');
  });

  it('perangkat dengan inti CPU sedikit → rendah', () => {
    expect(pickQualityTier({ hardwareConcurrency: 4, deviceMemory: 8 })).toBe('low');
    expect(pickQualityTier({ hardwareConcurrency: 2 })).toBe('low');
  });

  it('mesin dengan RAM dan CPU memadai → tinggi', () => {
    expect(pickQualityTier({ deviceMemory: 8, hardwareConcurrency: 8 })).toBe('high');
    expect(pickQualityTier({})).toBe('high');
  });

  it('membaca navigator saat env tidak diberikan', () => {
    const original = globalThis.navigator;
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: { deviceMemory: 2, hardwareConcurrency: 4 },
    });
    try {
      expect(pickQualityTier()).toBe('low');
    } finally {
      Object.defineProperty(globalThis, 'navigator', { configurable: true, value: original });
    }
  });
});
