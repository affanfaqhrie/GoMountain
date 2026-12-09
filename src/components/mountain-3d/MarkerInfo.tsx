// Kartu informasi di atas kanvas: ringkasan jalur aktif, rincian marker terpilih,
// atau pembacaan cepat kursor (mdpl). Di kanvas sempit kartu dipindah ke bawah scene (`below`).
import { useT } from './hooks/useT.ts';
import { IconClose } from './SceneIcons.tsx';
import type { MarkerKind } from './types.ts';
import type { TerrainProbe } from './MountainTerrain.tsx';

export interface RouteSummary {
  nama: string;
  totalM: number;
  durasi: string | null;
  elevStart: number;
  elevMax: number;
}

export interface MarkerDetail {
  nama: string;
  kind: MarkerKind;
  mdpl: number | null;
  surfaceElevM: number;
  distFromPrevM: number;
  ket: string | null;
  lokasi: string | null;
}

interface Props {
  route: RouteSummary;
  marker: MarkerDetail | null;
  probe: TerrainProbe | null;
  below?: boolean;
  onClose(): void;
}

export function MarkerInfo({ route, marker, probe, below, onClose }: Props) {
  const { t, lang } = useT();
  const locale = lang === 'en' ? 'en-US' : 'id-ID';
  const num = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const km = (m: number) => num.format(m / 1000);

  if (marker) {
    const kindLabel =
      marker.kind === 'basecamp' ? t('scene3d.kindBasecamp') : marker.kind === 'pos' ? t('scene3d.kindPos') : t('scene3d.kindPuncak');
    return (
      <div className={`scene-info${below ? ' below' : ''}`}>
        <p className="route">{kindLabel}</p>
        <p className="name">{marker.nama}</p>
        {marker.mdpl != null ? (
          <p className="meta">
            {t('detail.posMdpl', { mdpl: marker.mdpl })}
            {marker.distFromPrevM > 0 ? ` · ${t('scene3d.distFromPrev', { km: km(marker.distFromPrevM) })}` : ''}
          </p>
        ) : (
          <p className="meta">{t('scene3d.surfaceElev', { mdpl: num.format(Math.round(marker.surfaceElevM)) })}</p>
        )}
        {marker.ket && <p className="meta">{marker.ket}</p>}
        {marker.lokasi && <p className="meta">{marker.lokasi}</p>}
        {marker.kind === 'pos' && <p className="est">{t('scene3d.estNote')}</p>}
        <button type="button" className="close" aria-label={t('scene3d.close')} onClick={onClose}>
          <IconClose size={14} />
        </button>
      </div>
    );
  }

  if (below) return null;
  return (
    <div className="scene-info">
      <p className="route">
        {route.nama}
        {route.durasi ? ` · ${route.durasi}` : ''}
      </p>
      <p className="name">{t('scene3d.elevRange', { start: num.format(route.elevStart), max: num.format(route.elevMax) })}</p>
      <p className="meta">
        {t('scene3d.routeKm', { km: km(route.totalM) })}
        {probe ? ` · ${t('scene3d.probe', { mdpl: num.format(probe.mdpl) })}` : ''}
      </p>
      {probe?.distM != null && (
        <p className="meta">{t('scene3d.probeRoute', { km: km(probe.distM), mdpl: num.format(probe.mdpl) })}</p>
      )}
    </div>
  );
}
