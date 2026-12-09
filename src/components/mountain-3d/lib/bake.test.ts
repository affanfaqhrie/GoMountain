import { describe, expect, it } from 'vitest';
import type { BakeMountain, BakeTrail } from './bake.ts';
import { bakeFingerprints } from './bake.ts';

const trail = (over: Partial<BakeTrail> = {}): BakeTrail => ({
  nama: 'Selo',
  pts: [
    [-7.4846697, 110.4601544],
    [-7.47, 110.455],
    [-7.4536086, 110.4407756],
  ],
  basecamp: [-7.4846697, 110.4601544],
  pos: [{ mdpl: 1800 }, { mdpl: 2100 }, { mdpl: 3142 }],
  ...over,
});

const mountain = (over: Partial<BakeMountain> = {}): BakeMountain => ({
  tinggi: 3145,
  puncak: [-7.4536086, 110.4407756],
  jalur: [trail()],
  ...over,
});

describe('bakeFingerprints', () => {
  it('sidik jari stabil, 8 heksa, dan hanya untuk jalur bergaris', () => {
    const m = mountain({ jalur: [trail(), trail({ nama: 'Tanpa Garis', pts: [] })] });
    const result = bakeFingerprints(m);
    expect(result.fp.Selo).toMatch(/^[0-9a-f]{8}$/);
    expect(result.fp.Selo).toBe(bakeFingerprints(mountain()).fp.Selo);
    expect(result.fp['Tanpa Garis']).toBeUndefined();
  });

  it('pusat kisi = tengah kotak pembatas puncak dan seluruh titik jalur', () => {
    const { center } = bakeFingerprints(mountain());
    expect(center[0]).toBeCloseTo((-7.4846697 + -7.4536086) / 2, 10);
    expect(center[1]).toBeCloseTo((110.4601544 + 110.4407756) / 2, 10);
  });

  it('berubah saat pos ditambah, diubah ketinggiannya, atau diurutkan ulang', () => {
    const base = bakeFingerprints(mountain()).fp.Selo;
    const tambah = bakeFingerprints(mountain({ jalur: [trail({ pos: [{ mdpl: 1800 }, { mdpl: 1900 }, { mdpl: 2100 }, { mdpl: 3142 }] })] })).fp.Selo;
    const ubah = bakeFingerprints(mountain({ jalur: [trail({ pos: [{ mdpl: 1800 }, { mdpl: 2150 }, { mdpl: 3142 }] })] })).fp.Selo;
    const urut = bakeFingerprints(mountain({ jalur: [trail({ pos: [{ mdpl: 1800 }, { mdpl: 3142 }, { mdpl: 2100 }] })] })).fp.Selo;
    expect(new Set([base, tambah, ubah, urut]).size).toBe(4);
  });

  it('berubah saat garis, basecamp, puncak, atau tinggi resmi berubah', () => {
    const base = bakeFingerprints(mountain()).fp.Selo;
    const garis = bakeFingerprints(mountain({ jalur: [trail({ pts: [[-7.4846697, 110.4601544], [-7.46, 110.45], [-7.4536086, 110.4407756]] })] })).fp.Selo;
    const basecamp = bakeFingerprints(mountain({ jalur: [trail({ basecamp: [-7.485, 110.461] })] })).fp.Selo;
    const puncak = bakeFingerprints(mountain({ puncak: [-7.454, 110.441] })).fp.Selo;
    const tinggi = bakeFingerprints(mountain({ tinggi: 3146 })).fp.Selo;
    expect(new Set([base, garis, basecamp, puncak, tinggi]).size).toBe(5);
  });

  it('tidak berubah saat nama/keterangan pos berubah atau jalur lain tanpa garis ditambahkan', () => {
    const base = bakeFingerprints(mountain()).fp.Selo;
    const jalurLain = bakeFingerprints(mountain({ jalur: [trail(), trail({ nama: 'Baru', pts: [] })] })).fp.Selo;
    expect(jalurLain).toBe(base);
    // Pos hanya menyumbang mdpl/lat/lng: mengganti objek dengan nilai sama tidak mengubah hasil.
    const salinan = bakeFingerprints(mountain({ jalur: [trail({ pos: [{ mdpl: 1800 }, { mdpl: 2100 }, { mdpl: 3142 }] })] })).fp.Selo;
    expect(salinan).toBe(base);
  });

  it('jalur baru bergaris menggeser pusat kisi sehingga sidik jari jalur lama ikut berubah', () => {
    const base = bakeFingerprints(mountain()).fp.Selo;
    const jauh = bakeFingerprints(
      mountain({ jalur: [trail(), trail({ nama: 'Jauh', basecamp: null, pos: [], pts: [[-7.6, 110.5], [-7.59, 110.49]] })] }),
    ).fp.Selo;
    expect(jauh).not.toBe(base);
  });
});
