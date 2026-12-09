// Legenda marker + catatan sumber data di bawah kanvas (bukan di dalam scene).
import { useT } from './hooks/useT.ts';

export function TerrainLegend() {
  const { t } = useT();
  return (
    <>
      <div className="scene-legend">
        <span>
          <i style={{ background: 'var(--primary)' }} />
          {t('scene3d.legendBasecamp')}
        </span>
        <span>
          <i style={{ background: '#2f6fb0' }} />
          {t('scene3d.legendPos')}
        </span>
        <span>
          <i style={{ background: 'var(--accent)' }} />
          {t('scene3d.legendPuncak')}
        </span>
      </div>
      <p className="note map-note">{t('scene3d.note')}</p>
    </>
  );
}
