import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Peak from './Peak.jsx';
import { IconAlert, IconArrowUpRight } from './icons.jsx';
import { LIST_ANCHOR } from './Header.jsx';
import { useDocumentTitle } from '../hooks.js';
import { useI18n } from '../i18n/I18nContext.jsx';
import { TINGKAT, metaJalur, rupiah, tingkatFromParam } from '../utils.js';

export default function Home({ gunung }) {
  const { t, lang } = useI18n();
  useDocumentTitle(t('app.docTitle'));
  const [params, setParams] = useSearchParams();

  // Filter hidup di URL supaya tidak hilang saat membuka detail lalu kembali
  const filter = tingkatFromParam(params.get('tingkat'));
  const list = useMemo(
    () => gunung.filter((g) => filter === 'semua' || g.jalur.some((j) => j.tingkat?.toLowerCase() === filter)),
    [gunung, filter],
  );
  const setFilter = (f) => setParams(f === 'semua' ? {} : { tingkat: f }, { replace: true });

  return (
    <>
      <section className="hero wrap">
        <p className="eyebrow">{t('home.eyebrow')}</p>
        <h1>
          {t('home.heroTitle1')}
          <br />
          {t('home.heroTitle2')}
        </h1>
        <p className="sub">{t('home.heroSub')}</p>
        <div className="notice" role="note">
          <IconAlert />
          <p>{t('home.notice')}</p>
        </div>
      </section>

      <section className="wrap list" id={LIST_ANCHOR} aria-labelledby="list-title">
        <div className="list-head">
          <h2 className="list-title" id="list-title">
            {t('home.listTitle')}
          </h2>
          <p className="list-count" aria-live="polite">
            {filter === 'semua' ? t('home.countAll', { n: list.length }) : t('home.countFiltered', { n: list.length, total: gunung.length })}
          </p>
        </div>

        <div className="chip-row" role="group" aria-label={t('home.filterAria')}>
          {TINGKAT.map((f) => (
            <button
              key={f.value}
              type="button"
              className={`pill${f.value === filter ? ' active' : ''}`}
              aria-pressed={f.value === filter}
              onClick={() => setFilter(f.value)}
            >
              {t(f.key)}
            </button>
          ))}
        </div>

        <div className="grid">
          {list.length ? (
            list.map((g) => (
              <Link key={g.slug} className="card" to={`/gunung/${g.slug}`}>
                <div className="peak">
                  <Peak g={g} />
                  <span className="badge">
                    {g.tinggi} {t('unit.mdpl')}
                  </span>
                </div>
                <div className="card-body">
                  <div className="card-title">
                    <h3>{g.nama}</h3>
                    <IconArrowUpRight />
                  </div>
                  <p className="tagline">{g.tagline}</p>
                  <div className="card-foot">
                    <span className="price">{rupiah(g.htm.domestik, lang === 'en' ? 'en-US' : 'id-ID')}</span>
                    <span className="meta">{metaJalur(g, t)}</span>
                  </div>
                </div>
              </Link>
            ))
          ) : (
            <div className="empty">
              <p className="empty-title">{t('home.emptyTitle')}</p>
              <p className="empty-text">{t('home.emptyText')}</p>
              <button type="button" className="btn btn-ghost" onClick={() => setFilter('semua')}>
                {t('home.emptyAction')}
              </button>
            </div>
          )}
        </div>
        <p className="footnote">{t('home.footnote')}</p>
      </section>
    </>
  );
}
