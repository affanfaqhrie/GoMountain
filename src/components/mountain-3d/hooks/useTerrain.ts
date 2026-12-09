// Muat heightmap + metadata terrain per gunung, dengan cache LRU 2 gunung di memori.
// Progress dilaporkan bila Content-Length tersedia; selain itu spinner tanpa persen.
import { useCallback, useEffect, useRef, useState } from 'react';
import type { TerrainData, TerrainMeta } from '../types.ts';
import { decodeHeights } from '../lib/heightfield.ts';

export type { TerrainData };

export type TerrainStatus = 'idle' | 'loading' | 'ready' | 'error';

const CACHE_LIMIT = 2;
const cache = new Map<string, TerrainData>();

export function useTerrain(slug: string | null) {
  const [status, setStatus] = useState<TerrainStatus>('idle');
  const [progress, setProgress] = useState(0);
  const [data, setData] = useState<TerrainData | null>(null);
  const [attempt, setAttempt] = useState(0);
  const seq = useRef(0);

  useEffect(() => {
    if (!slug) return;
    const cached = cache.get(slug);
    if (cached) {
      setData(cached);
      setStatus('ready');
      setProgress(1);
      return;
    }
    const id = ++seq.current;
    let cancelled = false;
    setStatus('loading');
    setProgress(0);
    setData(null);

    (async () => {
      try {
        const metaRes = await fetch(`/terrain/${slug}.json`);
        if (!metaRes.ok) throw new Error(`meta HTTP ${metaRes.status}`);
        const meta = (await metaRes.json()) as TerrainMeta;
        const res = await fetch(meta.heightsFile);
        if (!res.ok) throw new Error(`heightmap HTTP ${res.status}`);

        let buffer: ArrayBuffer;
        const total = Number(res.headers.get('Content-Length') ?? 0);
        if (res.body && typeof res.body.getReader === 'function') {
          const reader = res.body.getReader();
          const chunks: Uint8Array[] = [];
          let received = 0;
          for (;;) {
            const { done, value } = await reader.read();
            if (cancelled || id !== seq.current) {
              void reader.cancel();
              return;
            }
            if (done) break;
            chunks.push(value);
            received += value.length;
            if (total > 0) setProgress(Math.min(1, received / total));
          }
          const merged = new Uint8Array(received);
          let off = 0;
          for (const chunk of chunks) {
            merged.set(chunk, off);
            off += chunk.length;
          }
          buffer = merged.buffer;
        } else {
          buffer = await res.arrayBuffer();
        }

        const heights = decodeHeights(buffer, meta.grid.n);
        const entry: TerrainData = { meta, heights, spec: meta.grid };
        cache.set(slug, entry);
        while (cache.size > CACHE_LIMIT) {
          const oldest = cache.keys().next().value;
          if (oldest === undefined || oldest === slug) break;
          cache.delete(oldest);
        }
        if (cancelled || id !== seq.current) return;
        setData(entry);
        setStatus('ready');
        setProgress(1);
      } catch (err) {
        if (cancelled || id !== seq.current) return;
        console.error('useTerrain:', err);
        setStatus('error');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [slug, attempt]);

  const retry = useCallback(() => setAttempt((a) => a + 1), []);
  return { status, progress, data, retry };
}
