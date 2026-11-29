import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowLeft, ArrowRight, Linkedin } from 'lucide-react';
import { leadershipCards, type Language, type LeadershipCard } from '@/lib/content';

/* ────────────────────────────────────────────────────────────────────────────
   Leadership journey — a rising path of milestones, earliest first.
   The GDGoC roles (member → leader → mentor) climb the path; the other
   leadership roles sit on it in date order. Selecting a milestone reveals
   its detail card (role, dates, description, skills, certificates).
   ──────────────────────────────────────────────────────────────────────────── */

const text = {
  en: {
    path: 'Leadership journey',
    hint: 'Select a milestone to open its story',
    growth: 'GDGoC growth',
    of: 'of',
    latest: 'Latest role',
    certificates: 'Certificates',
    skills: 'Skills',
    prev: 'Previous milestone',
    next: 'Next milestone',
    step: 'Milestone',
  },
  ar: {
    path: 'رحلتي القيادية',
    hint: 'اختر محطة لعرض تفاصيلها',
    growth: 'مسار النمو في GDGoC',
    of: 'من',
    latest: 'الدور الأحدث',
    certificates: 'الشهادات',
    skills: 'المهارات',
    prev: 'المحطة السابقة',
    next: 'المحطة التالية',
    step: 'المحطة',
  },
} as const;

const L = (v: { en: string; ar: string } | undefined, lang: Language) => (v ? v[lang] : '');
const tone = (card: LeadershipCard) => (card.growth ? (['c-orange', 'c-pink', 'c-green'] as const)[card.growth - 1] : card.id === 'ajyalna' ? 'c-yellow' : 'primary');
const yearOf = (card: LeadershipCard) => card.period?.en.match(/\d{4}/)?.[0];

export function LeadershipJourney({ lang, heading, intro }: { lang: Language; heading: React.ReactNode; intro?: string }) {
  const t = text[lang];
  const cards = leadershipCards;
  const [active, setActive] = useState(0);
  const card = cards[active];
  const railRef = useRef<HTMLOListElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [path, setPath] = useState({ d: '', len: 0, stops: [] as number[], w: 0, h: 0, a: [0, 0] as readonly number[], b: [1, 0] as readonly number[] });
  const rootRef = useRef<HTMLElement>(null);

  // draw a smooth rising path through the milestone dots
  const measure = useCallback(() => {
    const rail = railRef.current;
    if (!rail) return;
    const box = { width: rail.offsetWidth, height: rail.offsetHeight };
    // layout positions (offsets), so entrance transforms don't skew the path
    const pts = [...rail.querySelectorAll<HTMLElement>('.journey__dot')].map((dot) => {
      let x = dot.offsetWidth / 2, y = dot.offsetHeight / 2;
      let el: HTMLElement | null = dot;
      while (el && el !== rail) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent as HTMLElement | null; }
      return [x, y] as const;
    });
    if (pts.length < 2) return;
    let d = `M ${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      const vertical = Math.abs(x1 - x0) < 4;
      d += vertical
        ? ` L ${x1} ${y1}`
        : ` C ${x0 + (x1 - x0) * 0.5} ${y0}, ${x0 + (x1 - x0) * 0.5} ${y1}, ${x1} ${y1}`;
    }
    const tmp = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    tmp.setAttribute('d', d);
    svgRef.current?.appendChild(tmp);
    const len = tmp.getTotalLength();
    // distance along the path at each dot
    const stops = pts.map(([x, y]) => {
      let best = 0, bestDist = Infinity;
      for (let s = 0; s <= len; s += 4) {
        const p = tmp.getPointAtLength(s);
        const dist = (p.x - x) ** 2 + (p.y - y) ** 2;
        if (dist < bestDist) { bestDist = dist; best = s; }
      }
      return best;
    });
    tmp.remove();
    setPath({ d, len, stops, w: box.width, h: box.height, a: pts[0], b: pts[pts.length - 1] });
  }, []);

  useLayoutEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (railRef.current) ro.observe(railRef.current);
    return () => ro.disconnect();
  }, [measure, lang]);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add('is-in'); io.disconnect(); } }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const go = (i: number) => setActive(Math.max(0, Math.min(cards.length - 1, i)));
  const rtl = lang === 'ar';
  const onKey = (e: KeyboardEvent) => {
    const fwd = rtl ? 'ArrowLeft' : 'ArrowRight';
    const back = rtl ? 'ArrowRight' : 'ArrowLeft';
    if (e.key === fwd || e.key === 'ArrowDown') { e.preventDefault(); go(active + 1); focusDot(active + 1); }
    if (e.key === back || e.key === 'ArrowUp') { e.preventDefault(); go(active - 1); focusDot(active - 1); }
  };
  const focusDot = (i: number) => railRef.current?.querySelectorAll<HTMLButtonElement>('.journey__node')[Math.max(0, Math.min(cards.length - 1, i))]?.focus();

  const progress = path.stops[active] ?? 0;
  const Prev = rtl ? ArrowRight : ArrowLeft;
  const Next = rtl ? ArrowLeft : ArrowRight;

  return (
    <section ref={rootRef} id="leadership" className={`journey leadership-section scroll-mt-20 border-y border-border/70 ${rtl ? 'journey--ar' : ''}`} aria-labelledby="leadership-heading">
      <div className="journey__inner">
        <div className="journey__head">
          {heading}
          {intro && <p className="journey__intro">{intro}</p>}
        </div>

        <div className="journey__stage">
          <div className="journey__legend">
            <span className="journey__legend-title">{t.path}</span>
            <span className="journey__legend-growth"><i /><i /><i />{t.growth}</span>
            <span className="journey__legend-hint">{t.hint}</span>
          </div>

          <div className="journey__track">
            <svg ref={svgRef} className="journey__svg" width={path.w} height={path.h} viewBox={`0 0 ${path.w || 1} ${path.h || 1}`} aria-hidden="true">
              <defs>
                <linearGradient id="journey-grad" gradientUnits="userSpaceOnUse" x1={path.a[0]} y1={path.a[1]} x2={path.b[0]} y2={path.b[1]}>
                  <stop offset="0" stopColor="hsl(var(--c-orange))" />
                  <stop offset=".5" stopColor="hsl(var(--c-pink))" />
                  <stop offset="1" stopColor="hsl(var(--c-green))" />
                </linearGradient>
              </defs>
              <path d={path.d} className="journey__line" />
              <path d={path.d} className="journey__line-fill" style={{ strokeDasharray: `${path.len} ${path.len}`, strokeDashoffset: path.len - progress }} />
            </svg>

            <ol ref={railRef} className="journey__rail" role="tablist" aria-label={t.path} onKeyDown={onKey}>
              {cards.map((c, i) => {
                const year = yearOf(c);
                return (
                  <li key={c.id} className={`journey__item ${c.growth ? `journey__item--g${c.growth}` : 'journey__item--side'} ${i === active ? 'is-active' : ''} ${i < active ? 'is-past' : ''}`} style={{ ['--i' as string]: i, ['--tone' as string]: `var(--${tone(c)})` }}>
                    <span className="journey__year">{c.latest && !year ? t.latest : year}</span>
                    <button
                      type="button"
                      role="tab"
                      id={`journey-tab-${c.id}`}
                      aria-selected={i === active}
                      aria-controls="journey-panel"
                      tabIndex={i === active ? 0 : -1}
                      className="journey__node"
                      onClick={() => {
                        go(i);
                        if (window.matchMedia('(max-width: 760px)').matches) requestAnimationFrame(() => document.getElementById('journey-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
                      }}
                      data-testid={`journey-node-${c.id}`}
                    >
                      <span className="journey__dot"><img src={`${import.meta.env.BASE_URL}${c.logo.src}`} alt="" /></span>
                      <span className="journey__label">
                        <span className="journey__label-year">{c.latest && !year ? t.latest : year}</span>
                        {c.growth && <span className="journey__growth">{c.abbr} · {c.growth}/3</span>}
                        <span className="journey__role">{L(c.role, lang)}</span>
                        <span className="journey__org">{c.abbr ?? L(c.organization, lang)}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>

          <article id="journey-panel" role="tabpanel" aria-labelledby={`journey-tab-${card.id}`} className="journey__card" style={{ ['--tone' as string]: `var(--${tone(card)})` }} key={`${card.id}-${lang}`}>
            <div className="journey__card-logo"><img src={`${import.meta.env.BASE_URL}${card.logo.src}`} alt={card.logo.alt} /></div>
            <div className="journey__card-body">
              <p className="journey__card-meta">
                <span>{t.step} {String(active + 1).padStart(2, '0')} {t.of} {String(cards.length).padStart(2, '0')}</span>
                {(card.period || card.latest) && <span className="journey__card-date">{card.period ? L(card.period, lang) : t.latest}</span>}
                {card.growth && <span className="journey__card-growth">{t.growth} · {card.growth}/3</span>}
              </p>
              <h3 className="journey__card-role">{L(card.role, lang)}</h3>
              <p className="journey__card-org"><bdi>{L(card.organization, lang)}{card.abbr ? ` (${card.abbr})` : ''}</bdi></p>
              <p className="journey__card-desc">{L(card.backDetails, lang)}</p>
              {card.skills && <p className="journey__card-skills"><span>{t.skills}</span>{L(card.skills, lang)}</p>}
              {card.certificates.length > 0 && (
                <div className="journey__certs">
                  <p>{t.certificates}</p>
                  <div>
                    {card.certificates.map((cert) => (
                      <img key={cert.src} src={`${import.meta.env.BASE_URL}${cert.src}`} alt={L(cert.alt, lang)} title={L(cert.alt, lang)} loading="lazy" className="leadership-certificate-thumb" />
                    ))}
                  </div>
                </div>
              )}
              <div className="journey__card-foot">
                {card.linkedinUrl ? (
                  <a href={card.linkedinUrl} target="_blank" rel="noreferrer" className="journey__link" aria-label="LinkedIn"><Linkedin className="h-4 w-4" aria-hidden="true" />LinkedIn</a>
                ) : <span />}
                <div className="journey__nav">
                  <button type="button" onClick={() => go(active - 1)} disabled={active === 0} aria-label={t.prev}><Prev className="h-4 w-4" aria-hidden="true" /></button>
                  <button type="button" onClick={() => go(active + 1)} disabled={active === cards.length - 1} aria-label={t.next}><Next className="h-4 w-4" aria-hidden="true" /></button>
                </div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
