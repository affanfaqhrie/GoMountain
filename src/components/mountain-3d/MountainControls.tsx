// Bilah kontrol DOM di atas kanvas: layar penuh + zoom di kanan atas (sejajar zoom peta 2D),
// Depan / Atas / putar otomatis / reset di kanan bawah. Semua tombol ber-label aksesibel.
import { useEffect, useRef, useState } from 'react';
import { useT } from './hooks/useT.ts';
import { IconFullscreen, IconHome, IconMinus, IconPlus, IconRotate } from './SceneIcons.tsx';
import type { RotateSpeed, ViewPresetName } from './types.ts';

const SPEEDS: RotateSpeed[] = ['off', 'slow', 'medium', 'fast'];

interface Props {
  rotate: RotateSpeed;
  onRotate(speed: RotateSpeed): void;
  onZoom(factor: number): void;
  onPreset(name: ViewPresetName): void;
  fullscreen: boolean;
  fullscreenSupported: boolean;
  onFullscreen(): void;
}

export function MountainControls({ rotate, onRotate, onZoom, onPreset, fullscreen, fullscreenSupported, onFullscreen }: Props) {
  const { t } = useT();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  // Tutup menu kecepatan dengan Escape / klik di luar (pola popover yang sama dengan Header).
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setMenuOpen(false);
    };
    const onDown = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [menuOpen]);

  const rotLabel = SPEEDS.map((s) => t(`scene3d.rot${s.charAt(0).toUpperCase()}${s.slice(1)}`));

  return (
    <>
      <div className="scene-stack">
        {fullscreenSupported && (
          <button
            type="button"
            aria-label={fullscreen ? t('scene3d.fullscreenExit') : t('scene3d.fullscreen')}
            aria-pressed={fullscreen}
            onClick={onFullscreen}
          >
            <IconFullscreen />
          </button>
        )}
        <button type="button" aria-label={t('scene3d.zoomIn')} onClick={() => onZoom(1.45)}>
          <IconPlus />
        </button>
        <button type="button" aria-label={t('scene3d.zoomOut')} onClick={() => onZoom(1 / 1.45)}>
          <IconMinus />
        </button>
      </div>

      <div className="scene-views">
        <button type="button" className="view-ext" onClick={() => onPreset('front')}>
          {t('scene3d.front')}
        </button>
        <button type="button" className="view-ext" onClick={() => onPreset('top')}>
          {t('scene3d.top')}
        </button>
        <div ref={menuRef} style={{ position: 'relative', display: 'inline-flex' }}>
          <button
            type="button"
            aria-label={t('scene3d.rotate')}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            aria-pressed={rotate !== 'off'}
            onClick={() => setMenuOpen((v) => !v)}
          >
            <IconRotate />
          </button>
          <div className="scene-rotmenu" role="menu" aria-label={t('scene3d.rotate')} hidden={!menuOpen}>
            {SPEEDS.map((s, i) => (
              <button
                key={s}
                type="button"
                role="menuitemradio"
                aria-checked={rotate === s}
                onClick={() => {
                  onRotate(s);
                  setMenuOpen(false);
                }}
              >
                {rotLabel[i]}
              </button>
            ))}
          </div>
        </div>
        <button type="button" aria-label={t('scene3d.reset')} onClick={() => onPreset('default')}>
          <IconHome />
        </button>
      </div>
    </>
  );
}
