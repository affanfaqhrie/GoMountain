// Menerjemahkan bagian teks dari data.json sesuai kamus bahasa aktif.
// Bahasa Indonesia adalah sumber kebenaran (data.json), jadi untuk 'id'
// data dipakai apa adanya; bahasa lain menghasilkan salinan bertepan.
// Field bernama diri (nama gunung, kabupaten, nama jalur/pos, koordinat) tidak diterjemahkan.

const mapValue = (value, vocab) => (value != null && vocab?.[value]) || value;

export function localizeGunung(gunung, lang, dict) {
  if (lang === 'id') return gunung;
  const { content, vocab } = dict;
  if (!content || !vocab) return gunung;

  return gunung.map((g) => {
    const o = content[g.slug] ?? {};
    const htm = o.htm ?? {};
    return {
      ...g,
      tagline: o.tagline ?? g.tagline,
      deskripsi: o.deskripsi ?? g.deskripsi,
      status: mapValue(g.status, vocab.status),
      musim: mapValue(g.musim, vocab.musim),
      htm: {
        ...g.htm,
        domestik: htm.domestik ?? g.htm.domestik,
        mancanegara: htm.mancanegara ?? g.htm.mancanegara,
        catatan: htm.catatan ?? g.htm.catatan,
      },
      jalur: g.jalur.map((j) => ({
        ...j,
        // `tingkat` dibiarkan bernilai data (dipakai untuk filter & URL); labelnya diterjemahkan di tampilan
        lokasi: mapValue(j.lokasi, vocab.lokasi),
        durasi: mapValue(j.durasi, vocab.durasi),
        catatan: mapValue(j.catatan, vocab.jalurCatatan),
        pos: j.pos.map((p) => ({ ...p, ket: mapValue(p.ket, vocab.posKet) })),
      })),
    };
  });
}

export function localizeStatusInfo(statusInfo, lang, dict) {
  if (lang === 'id') return statusInfo;
  const translated = dict.vocab?.statusInfo;
  if (!translated) return statusInfo;

  return Object.fromEntries(
    Object.entries(statusInfo).map(([k, v]) => [
      k,
      { ...v, label: translated[k]?.label ?? v.label, ket: translated[k]?.ket ?? v.ket },
    ]),
  );
}
