// Label tingkat kesulitan diterjemahkan lewat kamus (key `tingkat.*`); nilai `value`
// dipakai untuk state filter & URL (`?tingkat=mudah`) supaya tautan lama tetap hidup.
// Pencocokan dengan data (`j.tingkat` = "Mudah"/"Sedang"/"Sulit") dilakukan case-insensitive.
export const TINGKAT = [
  { value: 'semua', key: 'tingkat.semua' },
  { value: 'mudah', key: 'tingkat.mudah' },
  { value: 'sedang', key: 'tingkat.sedang' },
  { value: 'sulit', key: 'tingkat.sulit' },
];

// Nilai `?tingkat=` di URL → nilai filter. Apapun yang tak dikenal dianggap "semua".
export const tingkatFromParam = (value) => TINGKAT.find((t) => t.value === value?.toLowerCase())?.value ?? 'semua';

// Uang selalu Rupiah; format angka mengikuti bahasa aktif (id-ID / en-US).
export const rupiah = (v, locale = 'id-ID') => (typeof v === 'number' ? 'Rp' + v.toLocaleString(locale) : v);

// Ringkasan jalur di kartu: butuh `t` karena kalimatnya ikut diterjemahkan.
export const metaJalur = (g, t) => {
  const resmi = g.jalur.filter((j) => j.status === 'resmi').length;
  return resmi ? t('meta.trailsResmi', { n: g.jalur.length, resmi }) : t('meta.trailsNoResmi', { n: g.jalur.length });
};
