import { useState } from 'react';
import { useI18n } from '../i18n/I18nContext.jsx';

// Foto di folder public/. Gunung tanpa foto (atau gagal dimuat) memakai ilustrasi SVG di bawah.
const PHOTOS = {
  merbabu: '/merbabu.jpg',
  prau: '/prau.jpg',
  sindoro: '/sindoro.jpg',
  sumbing: '/sumbing.jpg',
  slamet: '/slamet.jpg',
  andong: '/andong.jpg',
};

export default function Peak({ g }) {
  const { t } = useI18n();
  const [imgFailed, setImgFailed] = useState(false);
  const photo = PHOTOS[g.slug];

  if (photo && !imgFailed) {
    return <img src={photo} alt={t('peak.alt', { nama: g.nama })} loading="lazy" decoding="async" onError={() => setImgFailed(true)} />;
  }

  // Ilustrasi sederhana yang bentuknya ditentukan oleh slug, jadi tiap gunung konsisten
  const h = [...g.slug].reduce((a, c) => a + c.charCodeAt(0), 0);
  const px = 220 + (h % 5) * 12;
  const sx = 230 + (h % 7) * 12;
  const py = 45 + (h % 4) * 8;
  return (
    <svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMax slice" role="img" aria-label={t('peak.illustration', { nama: g.nama })}>
      <rect width="400" height="240" fill="#e8e3cf" />
      <circle cx={sx} cy="70" r="26" fill="#ecc258" />
      <path d={`M0 240 L${60 + (h % 5) * 10} 120 L${110 + (h % 4) * 10} 155 L${px} ${py} L400 170 L400 240Z`} fill="#7d8f6e" />
      <path d="M0 240 L0 190 L120 140 L220 200 L320 150 L400 200 L400 240Z" fill="#46543c" />
    </svg>
  );
}
