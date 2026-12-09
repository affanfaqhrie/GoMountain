// Hook data ringkasan admin: mengambil daftar gunung dan seluruh jalurnya dari adminApi.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { adminApi, apiErrorMessage } from '../services/api.js';

export function useAdminOverview() {
  const [mountains, setMountains] = useState(null);
  const [trailsByMountain, setTrailsByMountain] = useState({});
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const list = await adminApi.mountains.list(true);
      setMountains(list);
      const entries = await Promise.all(
        list.map(async (m) => {
          try {
            const trails = await adminApi.trails.list(m.id);
            return [m.id, trails];
          } catch {
            return [m.id, []];
          }
        }),
      );
      setTrailsByMountain(Object.fromEntries(entries));
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const stats = useMemo(() => {
    const allTrails = Object.values(trailsByMountain).flat();
    const totalMountains = mountains?.length ?? 0;
    const totalTrails = allTrails.length || (mountains?.reduce((s, m) => s + (m.trail_count ?? 0), 0) ?? 0);
    const verified = allTrails.filter((t) => t.verification_status === 'resmi').length;
    const unconfirmed = Math.max(0, totalTrails - verified);
    return {
      mountains: totalMountains,
      trails: totalTrails,
      verified,
      unconfirmed,
    };
  }, [mountains, trailsByMountain]);

  const statusOfMountain = useCallback(
    (m) => {
      if (!m.is_published) return { key: 'belum', label: 'Draft' };
      const trails = trailsByMountain[m.id] ?? [];
      if (trails.some((t) => t.verification_status === 'resmi')) {
        return { key: 'resmi', label: 'Terverifikasi' };
      }
      if (trails.some((t) => t.verification_status === 'terdaftar')) {
        return { key: 'terdaftar', label: 'Terdaftar' };
      }
      if (trails.length > 0) {
        return { key: 'belum', label: 'Belum' };
      }
      return { key: 'resmi', label: 'Terverifikasi' };
    },
    [trailsByMountain],
  );

  return {
    mountains,
    trailsByMountain,
    stats,
    statusOfMountain,
    error,
    setError,
    reload: load,
  };
}
