import { useEffect, useMemo, useState } from 'react';
import { GUIDES, findGuide } from './guides/index.js';

function useHashRoute() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return hash;
}

function normalize(text) {
  return String(text).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

const ART = {
  'final-fantasy-vii': '/art/final-fantasy-vii-cidade.jpg',
  'metal-slug-x': '/art/metal-slug-x-praia.jpg',
  'medal-of-honor': '/art/medal-of-honor-vila.jpg',
  'final-fantasy-tactics': '/art/final-fantasy-tactics-castelo.jpg',
  'legacy-of-kain-soul-reaver': '/art/legacy-of-kain-soul-reaver-castelo.jpg',
  'command-and-conquer-red-alert': '/art/command-and-conquer-red-alert-base.jpg',
  'yu-gi-oh-forbidden-memories': '/art/yu-gi-oh-forbidden-memories-templo.jpg',
  'castlevania-symphony-of-the-night': '/art/castlevania-symphony-of-the-night-castelo.jpg',
  'moto-racer': '/art/moto-racer-pista.jpg',
  'ctr-crash-team-racing': '/art/ctr-crash-team-racing-pista.jpg',
  'warcraft-ii': '/art/warcraft-ii-porto.jpg',
};

function artFor(slug) {
  return ART[slug] || `/art/${slug}.jpg`;
}

function artStyle(slug) {
  const art = artFor(slug);
  return art ? { backgroundImage: `url(${art})` } : undefined;
}

function HeaderSearch() {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  const results = useMemo(() => {
    const q = normalize(query.trim());
    if (!q) return [];
    return GUIDES.filter(
      (g) => normalize(g.title).includes(q) || normalize(g.genre).includes(q),
    );
  }, [query]);

  const close = () => {
    setOpen(false);
    setQuery('');
  };

  return (
    <div className="header-search">
      <label className="sr-only" htmlFor="header-search-input">
        Buscar jogo pelo nome
      </label>
      <input
        id="header-search-input"
        type="search"
        value={query}
        placeholder="Buscar jogo…"
        autoComplete="off"
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') close();
          if (e.key === 'Enter' && results.length > 0) {
            window.location.hash = `#/${results[0].slug}`;
            close();
          }
        }}
      />
      {open && query.trim() && (
        <ul className="header-search-results" role="listbox" aria-label="Jogos encontrados">
          {results.length === 0 ? (
            <li className="header-search-empty">Nenhum jogo encontrado.</li>
          ) : (
            results.map((g) => (
              <li key={g.slug}>
                <a href={`#/${g.slug}`} onClick={close}>
                  <strong>{g.title}</strong>
                  <span>{g.genre} · {g.year}</span>
                </a>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}

function Header({ currentSlug }) {
  return (
    <header className="site-header">
      <a className="logo" href="#/" aria-label="Guias PS1 — página inicial">
        <span className="logo-badge">PS1</span>
        <span>Guias PS1</span>
      </a>
      <HeaderSearch />
      <nav aria-label="Navegação principal">
        <a href="#/" className={!currentSlug ? 'active' : ''}>Catálogo</a>
        <a href="#/final-fantasy-vii" className={currentSlug === 'final-fantasy-vii' ? 'active' : ''}>
          Final Fantasy VII
        </a>
      </nav>
    </header>
  );
}

function GameCard({ game, featured }) {
  return (
    <article className={`card${featured ? ' featured' : ''}`}>
      <div
        className={`card-art art-${game.slug}`}
        style={artStyle(game.slug)}
        aria-hidden="true"
      >
        <span className="card-art-title">{game.title.toUpperCase()}</span>
        <span className="card-art-sub">{game.genre} · {game.year}</span>
      </div>
      <div className="card-body">
        <h3>{game.title} — guia resumido</h3>
        <p>{game.description}</p>
        <div className="card-actions">
          <a className="btn primary" href={`#/${game.slug}`}>Ler o guia</a>
          {game.pdf && (
            <a className="btn" href={game.pdf} download>Baixar PDF</a>
          )}
        </div>
      </div>
    </article>
  );
}

function Home() {
  const [query, setQuery] = useState('');
  const visible = useMemo(() => {
    const q = normalize(query.trim());
    if (!q) return GUIDES;
    return GUIDES.filter(
      (g) => normalize(g.title).includes(q) || normalize(g.genre).includes(q),
    );
  }, [query]);

  useEffect(() => {
    document.title = 'Guias PS1 — Detonados resumidos de PlayStation 1';
  }, []);

  return (
    <main>
      <section className="hero">
        <p className="kicker">Clássicos do PlayStation 1</p>
        <h1>Guias resumidos para jogar sem travar</h1>
        <p className="lead">
          Detonados em português, direto ao ponto: passo a passo, chefes, itens
          importantes e segredos — feitos para consultar no celular enquanto joga.
        </p>
        <label className="search">
          <span>Buscar jogo no catálogo</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ex.: tactics, kart, estratégia, cartas…"
          />
        </label>
      </section>

      <section aria-labelledby="catalogo">
        <h2 id="catalogo" className="section-title">
          Catálogo de guias ({visible.length})
        </h2>
        {visible.length === 0 ? (
          <p className="search-result" role="status">
            Nenhum jogo encontrado para “{query}”.
          </p>
        ) : (
          <div className="cards">
            {visible.map((game, i) => (
              <GameCard key={game.slug} game={game} featured={i === 0 && !query} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

function GuidePage({ game }) {
  const [query, setQuery] = useState('');
  const sections = game.sections;

  const visible = useMemo(() => {
    const q = normalize(query.trim());
    if (!q) return sections;
    return sections.filter(
      (s) => normalize(s.title).includes(q) || normalize(s.html.replace(/<[^>]+>/g, ' ')).includes(q),
    );
  }, [query, sections]);

  useEffect(() => {
    document.title = `${game.title} — Guia resumido | Guias PS1`;
    const meta = document.querySelector('meta[name="description"]');
    const previous = meta ? meta.getAttribute('content') : null;
    if (meta) meta.setAttribute('content', game.description);
    return () => {
      document.title = 'Guias PS1 — Detonados resumidos de PlayStation 1';
      if (meta && previous) meta.setAttribute('content', previous);
    };
  }, [game]);

  return (
    <main className="guide-layout">
      <div className="guide-head">
        <div
          className={`guide-banner banner-${game.slug}`}
          style={artStyle(game.slug)}
        >
          <p className="kicker guide-banner-kicker">Guia resumido · {game.genre} · {game.year}</p>
          <h1>{game.title}</h1>
        </div>
        <p className="lead">{game.intro}</p>
        <div className="card-actions">
          <a className="btn" href="#/">← Voltar ao catálogo</a>
          {game.pdf && (
            <a className="btn primary" href={game.pdf} download>Baixar o guia em PDF</a>
          )}
        </div>
        <label className="search">
          <span>Buscar no guia</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar seção, chefe, item, segredo…"
          />
        </label>
        {query && (
          <p className="search-result" role="status">
            {visible.length === 0
              ? 'Nenhuma seção encontrada para essa busca.'
              : `${visible.length} seção(ões) com “${query}”.`}
          </p>
        )}
      </div>

      <nav className="toc" aria-label="Sumário do guia">
        <h2>Sumário</h2>
        <ol>
          {sections.map((s) => (
            <li key={s.id}>
              <a href={`#/${game.slug}/${s.id}`}>{s.title}</a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="guide-sections">
        {visible.map((s) => (
          <section key={s.id} id={s.id} className="guide-section" aria-labelledby={`${s.id}-title`}>
            <h2 id={`${s.id}-title`}>{s.title}</h2>
            <div dangerouslySetInnerHTML={{ __html: s.html }} />
          </section>
        ))}
      </div>

      <nav className="more-guides" aria-label="Outros guias">
        <h2>Outros guias do catálogo</h2>
        <ul>
          {GUIDES.filter((g) => g.slug !== game.slug).map((g) => (
            <li key={g.slug}>
              <a href={`#/${g.slug}`}>{g.title}</a>
              <span> · {g.genre} · {g.year}</span>
            </li>
          ))}
        </ul>
      </nav>
    </main>
  );
}

export default function App() {
  const hash = useHashRoute();
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const game = parts.length ? findGuide(parts[0]) : null;
  const anchor = game && parts[1] ? parts[1] : null;

  useEffect(() => {
    if (anchor) {
      const el = document.getElementById(anchor);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [hash, anchor]);

  return (
    <>
      <Header currentSlug={game ? game.slug : null} />
      {game ? <GuidePage key={game.slug} game={game} /> : <Home />}
      <footer className="site-footer">
        <p>
          Guias PS1 — guias resumidos escritos de forma original, para fãs.
          Os nomes dos jogos pertencem aos seus respectivos donos;
          este site não é afiliado a nenhuma desenvolvedora ou editora.
        </p>
      </footer>
    </>
  );
}
