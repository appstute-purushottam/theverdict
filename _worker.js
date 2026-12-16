/**
 * The Verdict — _worker.js
 * Handles: /api/verdict, /api/blog/*, /rss.xml, /sitemap.xml
 * + Cron trigger: daily blog post generation at 08:00 UTC
 *
 * Bindings required (wrangler.toml / Pages Settings → Functions):
 *   KV:  BLOG_KV   — stores posts, index, RSS, images
 *
 * Secrets required:
 *   ANTHROPIC_API_KEY  — your Anthropic key
 *
 * wrangler.toml additions:
 *   [[kv_namespaces]]
 *   binding = "BLOG_KV"
 *   id = "YOUR_KV_NAMESPACE_ID"
 *
 */

const CORS = {
  'Access-Control-Allow-Origin':  '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

const SITE_URL  = 'https://theverdict.site';
const SITE_NAME = 'The Verdict';

// ── Inlined HTML pages (no env.ASSETS needed) ─────────────────
const BLOG_INDEX_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1.0"/>
<title>Verdict Blog — AI Decision Insights & Daily Verdicts | TheVerdict.site</title>
<meta name="description" content="Daily AI-powered verdicts on life's real decisions — careers, lifestyle, tech, money and more. Read the reasoning behind each verdict."/>
<link rel="canonical" href="https://theverdict.site/blog/"/>
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"/>
<meta name="news_keywords" content="AI decision, verdict, choice analysis, decision making, AI advice"/>

<!-- Google News / Discover -->
<meta property="og:type" content="website"/>
<meta property="og:url" content="https://theverdict.site/blog/"/>
<meta property="og:title" content="Verdict Blog — Daily AI Decision Insights"/>
<meta property="og:description" content="Daily AI-powered verdicts on life's real decisions. Read the full reasoning behind each choice."/>
<meta property="og:image" content="https://theverdict.site/og-image.png"/>
<meta property="og:site_name" content="The Verdict"/>
<meta name="twitter:card" content="summary_large_image"/>

<!-- RSS Feed for Google News -->
<link rel="alternate" type="application/rss+xml" title="The Verdict — Daily AI Verdicts" href="https://theverdict.site/rss.xml"/>
<link rel="sitemap" type="application/xml" href="/sitemap.xml"/>

<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;1,400&family=DM+Mono:wght@300;400;500&display=swap" rel="stylesheet"/>
<style>
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --ink: #1a1410; --paper: #f5f0e8; --cream: #ede6d6;
    --accent: #c0392b; --muted: #9e8f7d; --line: rgba(26,20,16,.13);
    --ai-bg: #0f1a0f; --ai-green: #5cb85c;
  }
  html, body { min-height: 100%; background: var(--paper); color: var(--ink); font-family: 'DM Mono', monospace; }
  body::before {
    content: ''; position: fixed; inset: 0; z-index: 0; pointer-events: none;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='300' height='300' filter='url(%23n)' opacity='.04'/%3E%3C/svg%3E");
  }

  .wrap { position: relative; z-index: 1; max-width: 860px; margin: 0 auto; padding: 48px 24px 80px; }

  /* nav */
  nav { display: flex; align-items: center; justify-content: space-between; margin-bottom: 56px; padding-bottom: 20px; border-bottom: 1px solid var(--line); }
  .nav-logo { font-family: 'Playfair Display', serif; font-size: 18px; font-weight: 700; font-style: italic; color: var(--ink); text-decoration: none; }
  .nav-logo em { color: var(--accent); }
  .nav-links { display: flex; gap: 24px; }
  .nav-links a { font-size: 10px; letter-spacing: .16em; text-transform: uppercase; color: var(--muted); text-decoration: none; transition: color .2s; }
  .nav-links a:hover, .nav-links a.active { color: var(--ink); }

  /* header */
  .blog-header { margin-bottom: 48px; }
  .blog-eyebrow { font-size: 10px; letter-spacing: .24em; text-transform: uppercase; color: var(--muted); margin-bottom: 12px; }
  .blog-title { font-family: 'Playfair Display', serif; font-size: clamp(2rem, 5vw, 3.2rem); font-weight: 700; line-height: 1.1; }
  .blog-title em { color: var(--accent); font-style: italic; }
  .blog-sub { margin-top: 14px; font-size: 12px; color: var(--muted); line-height: 1.8; max-width: 540px; }

  /* filters */
  .filters { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 36px; }
  .filter-btn { font-size: 10px; letter-spacing: .12em; text-transform: uppercase; padding: 6px 14px; border-radius: 20px; border: 1.5px solid var(--line); background: none; cursor: pointer; font-family: 'DM Mono', monospace; color: var(--muted); transition: all .2s; }
  .filter-btn:hover, .filter-btn.active { background: var(--ink); color: var(--paper); border-color: var(--ink); }

  /* post grid */
  .posts-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(360px, 1fr)); gap: 24px; }

  /* post card */
  .post-card { background: var(--cream); border: 1.5px solid rgba(26,20,16,.15); border-radius: 3px; padding: 28px; box-shadow: 4px 4px 0 rgba(26,20,16,.06); transition: transform .15s, box-shadow .15s; text-decoration: none; color: inherit; display: flex; flex-direction: column; }
  .post-card:hover { transform: translateY(-2px); box-shadow: 6px 8px 0 rgba(26,20,16,.08); }
  .post-card-meta { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; }
  .post-category { font-size: 9px; letter-spacing: .18em; text-transform: uppercase; padding: 3px 9px; border-radius: 10px; background: var(--ink); color: var(--paper); }
  .post-date { font-size: 10px; color: var(--muted); }
  .post-card-title { font-family: 'Playfair Display', serif; font-size: 18px; font-weight: 700; line-height: 1.3; margin-bottom: 10px; }
  .post-card-excerpt { font-size: 12px; color: var(--muted); line-height: 1.75; flex: 1; }
  .post-verdict-pill { margin-top: 18px; display: inline-flex; align-items: center; gap: 8px; background: var(--ai-bg); color: #cde8cd; font-size: 11px; padding: 8px 14px; border-radius: 2px; }
  .post-verdict-pill .verdict-icon { color: var(--ai-green); }
  .post-read-more { margin-top: 16px; font-size: 10px; letter-spacing: .14em; text-transform: uppercase; color: var(--accent); display: flex; align-items: center; gap: 6px; }

  /* featured post */
  .post-card.featured { grid-column: 1 / -1; display: grid; grid-template-columns: 1fr 1fr; gap: 32px; align-items: center; padding: 36px; }
  .post-card.featured .post-card-title { font-size: 26px; }
  .post-card.featured .featured-badge { font-size: 9px; letter-spacing: .2em; text-transform: uppercase; color: var(--accent); margin-bottom: 8px; }

  /* loading / empty */
  .loading { text-align: center; padding: 80px 0; color: var(--muted); font-size: 12px; letter-spacing: .1em; }
  .loading-dots span { animation: dot-pulse 1.2s ease-in-out infinite; display: inline-block; }
  .loading-dots span:nth-child(2) { animation-delay: .2s; }
  .loading-dots span:nth-child(3) { animation-delay: .4s; }
  @keyframes dot-pulse { 0%,100%{opacity:.2} 50%{opacity:1} }

  /* pagination */
  .pagination { display: flex; justify-content: center; gap: 8px; margin-top: 48px; }
  .page-btn { font-family: 'DM Mono', monospace; font-size: 11px; letter-spacing: .1em; padding: 8px 16px; border: 1.5px solid var(--line); border-radius: 2px; background: none; cursor: pointer; color: var(--muted); transition: all .2s; }
  .page-btn:hover, .page-btn.active { background: var(--ink); color: var(--paper); border-color: var(--ink); }

  /* ad unit */
  .ad-unit { width: 100%; text-align: center; margin: 32px 0; }
  .ad-label { font-size: 9px; letter-spacing: .16em; text-transform: uppercase; color: var(--muted); opacity: .45; margin-bottom: 6px; }

  /* footer */
  footer { margin-top: 64px; padding-top: 24px; border-top: 1px solid var(--line); font-size: 10px; color: var(--muted); letter-spacing: .08em; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }
  footer a { color: var(--muted); text-decoration: none; }
  footer a:hover { color: var(--ink); }

  @media (max-width: 640px) {
    .posts-grid { grid-template-columns: 1fr; }
    .post-card.featured { grid-template-columns: 1fr; }
    nav { flex-direction: column; gap: 16px; align-items: flex-start; }
  }
</style>
</head>
<body>
<div class="wrap">
  <nav>
    <a href="/" class="nav-logo">The <em>Verdict</em></a>
    <div class="nav-links">
      <a href="/">Tool</a>
      <a href="/blog/" class="active">Blog</a>
      <a href="/rss.xml">RSS</a>
    </div>
  </nav>

  <header class="blog-header">
    <p class="blog-eyebrow">daily ai verdicts</p>
    <h1 class="blog-title">Decisions, <em>Decided.</em></h1>
    <p class="blog-sub">Every day our AI analyses real-world decisions across careers, money, lifestyle, and tech — and delivers a reasoned verdict with full explanation.</p>
  </header>

  <!-- Ad: Top leaderboard -->
  <div class="ad-unit">
    <p class="ad-label">Advertisement</p>
    <ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-XXXXXXXXXXXXXXXX" data-ad-slot="4444444444" data-ad-format="auto" data-full-width-responsive="true"></ins>
    <script>(adsbygoogle = window.adsbygoogle || []).push({});</script>
  </div>

  <div class="filters" id="filters">
    <button class="filter-btn active" data-cat="all">All</button>
    <button class="filter-btn" data-cat="career">Career</button>
    <button class="filter-btn" data-cat="money">Money</button>
    <button class="filter-btn" data-cat="lifestyle">Lifestyle</button>
    <button class="filter-btn" data-cat="tech">Tech</button>
    <button class="filter-btn" data-cat="travel">Travel</button>
    <button class="filter-btn" data-cat="relationships">Relationships</button>
  </div>

  <main id="posts-container">
    <div class="loading">
      <div class="loading-dots"><span>·</span><span>·</span><span>·</span></div>
      <p style="margin-top:12px">Loading verdicts</p>
    </div>
  </main>

  <div class="pagination" id="pagination"></div>

  <!-- Ad: Bottom banner -->
  <div class="ad-unit" style="margin-top:40px">
    <p class="ad-label">Advertisement</p>
    <ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-XXXXXXXXXXXXXXXX" data-ad-slot="5555555555" data-ad-format="auto" data-full-width-responsive="true"></ins>
    <script>(adsbygoogle = window.adsbygoogle || []).push({});</script>
  </div>

  <footer>
    <span>© 2026 <a href="/">theverdict.site</a></span>
    <span>AI-reasoned · not random · <a href="/rss.xml">RSS Feed</a></span>
  </footer>
</div>

<script>
const POSTS_PER_PAGE = 9;
let allPosts = [];
let currentPage = 1;
let currentCat = 'all';

// Fetch posts from KV via worker
async function fetchPosts() {
  try {
    const res = await fetch('/api/blog/posts');
    if (!res.ok) throw new Error('fetch failed');
    return await res.json();
  } catch {
    return [];
  }
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}

function renderPosts(posts, page) {
  const container = document.getElementById('posts-container');
  const filtered  = currentCat === 'all' ? posts : posts.filter(p => p.category === currentCat);
  const total     = filtered.length;
  const start     = (page - 1) * POSTS_PER_PAGE;
  const slice     = filtered.slice(start, start + POSTS_PER_PAGE);

  if (!slice.length) {
    container.innerHTML = '<div class="loading"><p>No verdicts yet in this category.</p></div>';
    return;
  }

  container.innerHTML = slice.map((post, i) => {
    const featured = i === 0 && page === 1 && currentCat === 'all';
    return \`
    <a href="/blog/\${post.slug}/" class="post-card\${featured ? ' featured' : ''}" aria-label="\${post.title}">
      \${featured ? '<div><p class="featured-badge">✦ Today\\'s Featured Verdict</p>' : '<div>'}
      <div class="post-card-meta">
        <span class="post-category">\${post.category}</span>
        <span class="post-date">\${formatDate(post.date)}</span>
      </div>
      <h2 class="post-card-title">\${post.title}</h2>
      <p class="post-card-excerpt">\${post.excerpt}</p>
      <div class="post-verdict-pill"><span class="verdict-icon">✦</span> Verdict: <strong>\${post.verdict}</strong></div>
      <p class="post-read-more">Read full analysis →</p>
      </div>
      \${featured ? '<div style="background:var(--ai-bg);border-radius:2px;padding:24px;color:#cde8cd;font-size:13px;line-height:1.8;opacity:.9;">' + post.excerpt + '</div>' : ''}
    </a>\`;
  }).join('');

  // Wrap in grid
  container.innerHTML = \`<div class="posts-grid">\${container.innerHTML}</div>\`;

  // Pagination
  const totalPages = Math.ceil(total / POSTS_PER_PAGE);
  const pag = document.getElementById('pagination');
  pag.innerHTML = '';
  if (totalPages > 1) {
    for (let p = 1; p <= totalPages; p++) {
      const btn = document.createElement('button');
      btn.className = 'page-btn' + (p === page ? ' active' : '');
      btn.textContent = p;
      btn.onclick = () => { currentPage = p; renderPosts(allPosts, p); window.scrollTo({top:0,behavior:'smooth'}); };
      pag.appendChild(btn);
    }
  }
}

// Filter buttons
document.getElementById('filters').addEventListener('click', e => {
  if (!e.target.matches('.filter-btn')) return;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  e.target.classList.add('active');
  currentCat = e.target.dataset.cat;
  currentPage = 1;
  renderPosts(allPosts, 1);
});

// Init
(async () => {
  allPosts = await fetchPosts();
  if (!allPosts.length) {
    document.getElementById('posts-container').innerHTML =
      '<div class="loading"><p style="color:var(--muted)">First verdicts publishing soon. Check back tomorrow!</p></div>';
    return;
  }
  renderPosts(allPosts, 1);
})();
</script>
</body>
</html>
`;
const BLOG_POST_HTML  = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1.0"/>
<!-- Dynamic meta filled by JS below -->
<title id="page-title">Loading verdict… | TheVerdict.site</title>
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1"/>
<meta id="page-description" name="description" content=""/>
<link rel="canonical" id="page-canonical" href="https://theverdict.site/blog/"/>
<link rel="alternate" type="application/rss+xml" title="The Verdict" href="https://theverdict.site/rss.xml"/>
<meta property="og:site_name" content="The Verdict"/>
<meta property="og:type" content="article"/>
<meta id="og-title"       property="og:title" content=""/>
<meta id="og-desc"        property="og:description" content=""/>
<meta id="og-url"         property="og:url" content=""/>
<meta id="twitter-title"  name="twitter:title" content=""/>
<meta id="twitter-desc"   name="twitter:description" content=""/>
<meta name="twitter:card" content="summary_large_image"/>
<script id="ld-article" type="application/ld+json">{}</script>

<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;1,400&family=DM+Mono:wght@300;400;500&display=swap" rel="stylesheet"/>
<style>
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --ink: #1a1410; --paper: #f5f0e8; --cream: #ede6d6;
    --accent: #c0392b; --muted: #9e8f7d; --line: rgba(26,20,16,.13);
    --ai-bg: #0f1a0f; --ai-border: rgba(92,184,92,.2);
    --ai-fg: #cde8cd; --ai-green: #5cb85c;
  }
  html, body { min-height: 100%; background: var(--paper); color: var(--ink); font-family: 'DM Mono', monospace; }
  body::before {
    content: ''; position: fixed; inset: 0; z-index: 0; pointer-events: none;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='300' height='300' filter='url(%23n)' opacity='.04'/%3E%3C/svg%3E");
  }
  .wrap { position: relative; z-index: 1; max-width: 720px; margin: 0 auto; padding: 48px 24px 80px; }

  nav { display: flex; align-items: center; justify-content: space-between; margin-bottom: 56px; padding-bottom: 20px; border-bottom: 1px solid var(--line); }
  .nav-logo { font-family: 'Playfair Display', serif; font-size: 18px; font-weight: 700; font-style: italic; color: var(--ink); text-decoration: none; }
  .nav-logo em { color: var(--accent); }
  .nav-links { display: flex; gap: 24px; }
  .nav-links a { font-size: 10px; letter-spacing: .16em; text-transform: uppercase; color: var(--muted); text-decoration: none; transition: color .2s; }
  .nav-links a:hover { color: var(--ink); }

  /* article header */
  .article-header { margin-bottom: 40px; }
  .article-meta { display: flex; align-items: center; gap: 12px; margin-bottom: 18px; flex-wrap: wrap; }
  .cat-badge { font-size: 9px; letter-spacing: .18em; text-transform: uppercase; padding: 4px 10px; border-radius: 10px; background: var(--ink); color: var(--paper); }
  .article-date { font-size: 10px; color: var(--muted); }
  .read-time { font-size: 10px; color: var(--muted); }
  h1.article-title { font-family: 'Playfair Display', serif; font-size: clamp(1.8rem, 5vw, 2.8rem); font-weight: 700; line-height: 1.2; margin-bottom: 18px; }
  .article-excerpt { font-size: 14px; color: var(--muted); line-height: 1.85; border-left: 3px solid var(--accent); padding-left: 18px; }

  /* verdict hero */
  .verdict-hero { background: var(--ink); color: var(--paper); border-radius: 3px; padding: 32px 36px; margin: 36px 0; position: relative; overflow: hidden; }
  .verdict-hero::before { content: '"'; font-family: 'Playfair Display', serif; font-size: 140px; line-height: 1; position: absolute; top: -20px; left: 16px; color: rgba(255,255,255,.05); pointer-events: none; }
  .verdict-hero-label { font-size: 9px; letter-spacing: .24em; text-transform: uppercase; color: rgba(255,255,255,.4); margin-bottom: 10px; }
  .verdict-hero-choice { font-family: 'Playfair Display', serif; font-size: clamp(1.6rem, 4vw, 2.4rem); font-weight: 700; font-style: italic; position: relative; z-index: 1; }
  .verdict-confidence { margin-top: 12px; font-size: 10px; color: rgba(255,255,255,.45); display: flex; align-items: center; gap: 10px; }
  .conf-bar { height: 3px; width: 120px; background: rgba(255,255,255,.1); border-radius: 2px; overflow: hidden; }
  .conf-fill { height: 100%; background: var(--ai-green); border-radius: 2px; }

  /* article body */
  .article-body { font-size: 14px; line-height: 1.9; }
  .article-body h2 { font-family: 'Playfair Display', serif; font-size: 22px; font-weight: 700; margin: 36px 0 14px; }
  .article-body h3 { font-family: 'Playfair Display', serif; font-size: 17px; font-weight: 700; font-style: italic; margin: 28px 0 10px; }
  .article-body p { margin-bottom: 18px; color: rgba(26,20,16,.87); }
  .article-body ul, .article-body ol { padding-left: 22px; margin-bottom: 18px; }
  .article-body li { margin-bottom: 8px; color: rgba(26,20,16,.85); }
  .article-body strong { color: var(--ink); font-weight: 600; }
  .article-body blockquote { border-left: 3px solid var(--accent); padding: 12px 20px; margin: 24px 0; background: var(--cream); border-radius: 0 2px 2px 0; font-style: italic; color: var(--muted); }

  /* analysis sections */
  .analysis-box { background: var(--ai-bg); border: 1px solid var(--ai-border); border-radius: 3px; padding: 28px 32px; margin: 32px 0; }
  .analysis-section { margin-bottom: 22px; }
  .analysis-section:last-child { margin-bottom: 0; }
  .analysis-head { font-size: 9px; letter-spacing: .2em; text-transform: uppercase; color: var(--ai-green); margin-bottom: 10px; display: flex; align-items: center; gap: 8px; }
  .analysis-body { font-size: 13px; color: var(--ai-fg); line-height: 1.85; }
  .analysis-body li { padding-left: 16px; position: relative; margin-bottom: 6px; list-style: none; }
  .analysis-body li::before { content: '→'; position: absolute; left: 0; color: var(--ai-green); font-size: 11px; }
  .pro { color: var(--ai-green) !important; }
  .con { color: rgba(192,57,43,.8) !important; }

  /* cmp table */
  .cmp-table { width: 100%; border-collapse: collapse; margin-top: 8px; }
  .cmp-table th { font-size: 9px; letter-spacing: .16em; text-transform: uppercase; color: var(--ai-green); padding: 8px 10px; text-align: left; border-bottom: 1px solid var(--ai-border); }
  .cmp-table td { font-size: 12px; color: var(--ai-fg); padding: 10px 10px; border-bottom: 1px solid rgba(92,184,92,.06); vertical-align: top; line-height: 1.6; }
  .cmp-table tr.winner td { background: rgba(92,184,92,.06); }
  .cmp-table tr.winner td:first-child { border-left: 2px solid var(--ai-green); padding-left: 8px; }

  /* next step */
  .next-step { background: rgba(92,184,92,.07); border-left: 2px solid var(--ai-green); padding: 14px 18px; border-radius: 0 2px 2px 0; font-size: 13px; color: var(--ai-fg); line-height: 1.75; margin-top: 10px; }

  /* share */
  .share-row { display: flex; gap: 10px; flex-wrap: wrap; margin: 40px 0 32px; align-items: center; }
  .share-label { font-size: 10px; letter-spacing: .16em; text-transform: uppercase; color: var(--muted); }
  .share-btn { font-size: 11px; font-family: 'DM Mono', monospace; letter-spacing: .1em; padding: 8px 16px; border-radius: 2px; border: 1.5px solid var(--line); background: none; cursor: pointer; text-decoration: none; color: var(--ink); transition: all .2s; display: inline-flex; align-items: center; gap: 6px; }
  .share-btn:hover { background: var(--ink); color: var(--paper); border-color: var(--ink); }

  /* CTA */
  .cta-box { background: var(--cream); border: 1.5px solid rgba(26,20,16,.15); border-radius: 3px; padding: 32px; text-align: center; margin: 40px 0; }
  .cta-box h3 { font-family: 'Playfair Display', serif; font-size: 22px; font-weight: 700; margin-bottom: 10px; }
  .cta-box p { font-size: 12px; color: var(--muted); margin-bottom: 20px; }
  .cta-btn { display: inline-block; background: var(--ink); color: var(--paper); padding: 14px 28px; border-radius: 2px; font-family: 'DM Mono', monospace; font-size: 11px; letter-spacing: .18em; text-transform: uppercase; text-decoration: none; transition: background .2s; }
  .cta-btn:hover { background: #2d2520; }

  /* ad */
  .ad-unit { width: 100%; text-align: center; margin: 32px 0; }
  .ad-label { font-size: 9px; letter-spacing: .16em; text-transform: uppercase; color: var(--muted); opacity: .45; margin-bottom: 6px; }

  /* loading */
  .loading { text-align: center; padding: 80px 0; color: var(--muted); font-size: 13px; }

  footer { margin-top: 64px; padding-top: 24px; border-top: 1px solid var(--line); font-size: 10px; color: var(--muted); letter-spacing: .08em; display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  footer a { color: var(--muted); text-decoration: none; }

  @media (max-width: 600px) {
    .verdict-hero { padding: 24px 20px; }
    .analysis-box { padding: 20px 18px; }
  }
</style>
</head>
<body>
<div class="wrap">
  <nav>
    <a href="/" class="nav-logo">The <em>Verdict</em></a>
    <div class="nav-links">
      <a href="/">Tool</a>
      <a href="/blog/">Blog</a>
      <a href="/rss.xml">RSS</a>
    </div>
  </nav>

  <div id="article-root">
    <div class="loading">Loading verdict…</div>
  </div>

  <footer>
    <span>© 2026 <a href="/">theverdict.site</a></span>
    <span>AI-reasoned · not random · <a href="/rss.xml">RSS</a></span>
  </footer>
</div>

<script>
const esc = s => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

function slug() {
  const parts = location.pathname.replace(/\\/+$/,'').split('/');
  return parts[parts.length - 1];
}

function setMeta(post) {
  const title = \`\${post.title} | TheVerdict.site\`;
  const url   = \`https://theverdict.site/blog/\${post.slug}/\`;
  document.getElementById('page-title').textContent     = title;
  document.getElementById('page-canonical').href        = url;
  document.getElementById('og-title').content           = post.title;
  document.getElementById('og-desc').content            = post.excerpt;
  document.getElementById('og-url').content             = url;
  document.getElementById('twitter-title').content      = post.title;
  document.getElementById('twitter-desc').content       = post.excerpt;
  document.querySelector('meta[name="description"]') && (document.querySelector('meta[name="description"]').content = post.excerpt);

  // Article structured data
    document.getElementById('ld-article').textContent = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Article",
    "headline": post.title,
    "description": post.excerpt,
    "datePublished": post.date,
    "dateModified": post.date,
    "author": { "@type": "Organization", "name": "The Verdict AI", "url": "https://theverdict.site" },
    "publisher": { "@type": "Organization", "name": "The Verdict", "url": "https://theverdict.site", "logo": { "@type": "ImageObject", "url": "https://theverdict.site/og-image.png" } },
    "mainEntityOfPage": { "@type": "WebPage", "@id": url },
    "keywords": post.keywords?.join(', ') ?? post.category,
    "articleSection": post.category,
    "url": url
  });
}

function renderPost(post) {
  setMeta(post);

  const conf    = Math.min(100, Math.max(10, parseInt(post.confidence) || 75));
  const verdict = post.verdict ?? '';
  const shareText = encodeURIComponent(\`The AI verdict on "\${post.title}" is: \${verdict} — read the full analysis\`);
  const shareUrl  = encodeURIComponent(\`https://theverdict.site/blog/\${post.slug}/\`);

  const cmpRows = (post.comparison ?? []).map(r => {
    const isW = (r.option ?? '').toLowerCase() === verdict.toLowerCase();
    return \`<tr class="\${isW ? 'winner' : ''}"><td>\${esc(r.option)}\${isW ? ' ✦' : ''}</td><td>\${esc(r.assessment)}</td></tr>\`;
  }).join('');

  const prosHtml = (post.pros ?? []).map(p => \`<li class="pro">+ \${esc(p)}</li>\`).join('');
  const consHtml = (post.cons ?? []).map(c => \`<li class="con">− \${esc(c)}</li>\`).join('');

  document.getElementById('article-root').innerHTML = \`
    <article itemscope itemtype="https://schema.org/Article">
      <header class="article-header">
        <div class="article-meta">
          <span class="cat-badge">\${esc(post.category)}</span>
          <span class="article-date">\${new Date(post.date).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})}</span>
          <span class="read-time">5 min read</span>
        </div>
        <h1 class="article-title" itemprop="headline">\${esc(post.title)}</h1>
        <p class="article-excerpt" itemprop="description">\${esc(post.excerpt)}</p>
      </header>

      <!-- Ad: top -->
      <div class="ad-unit">
        <p class="ad-label">Advertisement</p>
        <ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-XXXXXXXXXXXXXXXX" data-ad-slot="6666666666" data-ad-format="auto" data-full-width-responsive="true"></ins>
        <script>(adsbygoogle = window.adsbygoogle || []).push({});<\\/script>
      </div>

      <!-- Verdict hero -->
      <div class="verdict-hero">
        <p class="verdict-hero-label">The AI Verdict</p>
        <div class="verdict-hero-choice">\${esc(verdict)}</div>
        <div class="verdict-confidence">
          <span>\${conf}% confidence</span>
          <div class="conf-bar"><div class="conf-fill" style="width:\${conf}%"></div></div>
        </div>
      </div>

      <!-- Article body -->
      <div class="article-body" itemprop="articleBody">
        \${post.article_html ?? \`<p>\${esc(post.body ?? '')}</p>\`}
      </div>

      <!-- Full AI analysis -->
      <div class="analysis-box">
        <div class="analysis-section">
          <div class="analysis-head">💡 Why This Verdict</div>
          <div class="analysis-body"><p>\${esc(post.reasoning)}</p></div>
        </div>
        <div class="analysis-section">
          <div class="analysis-head">📊 Options Compared</div>
          <div class="analysis-body">
            <table class="cmp-table">
              <thead><tr><th>Option</th><th>Assessment</th></tr></thead>
              <tbody>\${cmpRows}</tbody>
            </table>
          </div>
        </div>
        <div class="analysis-section">
          <div class="analysis-head">⚖️ Strengths & Watch-outs</div>
          <div class="analysis-body">
            <ul>\${prosHtml}\${consHtml}</ul>
          </div>
        </div>
        <div class="analysis-section">
          <div class="analysis-head">🚀 Next Step</div>
          <div class="next-step">\${esc(post.next_step)}</div>
        </div>
      </div>

      <!-- Ad: mid -->
      <div class="ad-unit">
        <p class="ad-label">Advertisement</p>
        <ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-XXXXXXXXXXXXXXXX" data-ad-slot="7777777777" data-ad-format="rectangle" data-full-width-responsive="true"></ins>
        <script>(adsbygoogle = window.adsbygoogle || []).push({});<\\/script>
      </div>

      <!-- Share -->
      <div class="share-row">
        <span class="share-label">Share this verdict</span>
        <a class="share-btn" href="https://twitter.com/intent/tweet?text=\${shareText}&url=\${shareUrl}" target="_blank" rel="noopener">𝕏 Twitter</a>
        <a class="share-btn" href="https://www.linkedin.com/sharing/share-offsite/?url=\${shareUrl}" target="_blank" rel="noopener">LinkedIn</a>
        <a class="share-btn" href="https://wa.me/?text=\${shareText}%20\${shareUrl}" target="_blank" rel="noopener">WhatsApp</a>
        <button class="share-btn" onclick="navigator.clipboard.writeText(location.href);this.textContent='✓ Copied'">Copy link</button>
      </div>

      <!-- CTA -->
      <div class="cta-box">
        <h3>Make your own verdict</h3>
        <p>Have a decision to make? Enter your question, options, and factors — the AI will reason through it and give you a justified answer.</p>
        <a href="/" class="cta-btn">Get the verdict →</a>
      </div>
    </article>\`;
}

// Load post
(async () => {
  const s = slug();
  if (!s) { location.href = '/blog/'; return; }
  try {
    const res = await fetch(\`/api/blog/post/\${s}\`);
    if (!res.ok) throw new Error('not found');
    const post = await res.json();
    renderPost(post);
  } catch {
    document.getElementById('article-root').innerHTML =
      '<div class="loading"><p>Verdict not found.</p><p style="margin-top:12px"><a href="/blog/" style="color:var(--accent)">← Back to blog</a></p></div>';
  }
})();
</script>
</body>
</html>
`;


// ── Daily topic seeds — Gen Z & 2027 viral topics ────────────
// 60 topics across 6 categories — rotates daily, never repeats for 2 months
// Design rules for every seed:
//   1. Question = a polarising hook someone would screenshot/argue about
//   2. Options = 3 distinct stances (bold / opposite / nuanced), each with a clear identity
//   3. Factors = concrete decision variables so the AI verdict feels personalised, not generic
const TOPIC_SEEDS = [

  // ── CAREER (AI-era anxiety, quiet-quitting successors, identity) ──
  { category: 'career', question: 'Job hugging in 2027: is staying put the smartest move or a slow career death?', options: ['Hug your job — stability beats FOMO', 'Keep moving — loyalty is a trap', 'Stay but quietly build an exit plan'], factors: 'Layoff risk, market hiring pace, salary growth vs job-hopping, skills stagnation, manager quality, financial runway' },
  { category: 'career', question: 'AI agents now do half your tasks. Do you train them or compete with them?', options: ['Train them — become the AI manager', 'Compete — double down on human skills', 'Move to a role AI can\'t touch yet'], factors: 'Task automation exposure, salary ceiling, learning curve, employer expectations, role longevity, adaptability' },
  { category: 'career', question: 'Entry-level jobs are disappearing. How should a fresher break in now?', options: ['Build in public — portfolio over resume', 'Take any foot-in-the-door role and climb', 'Skip the queue — start your own thing with AI leverage'], factors: 'Junior hiring trends, network access, proof-of-work value, financial pressure, AI tool fluency, risk tolerance' },
  { category: 'career', question: 'One-person company powered by AI: genius move or burnout in disguise?', options: ['Go solo — AI is the new co-founder', 'Stay employed — income stability wins', 'Run it as a side project until it proves itself'], factors: 'Revenue per hour, client acquisition, loneliness, benefits loss, tool costs, scalability ceiling, time to profit' },
  { category: 'career', question: 'Should you take a 6-month "micro-retirement" mid-career?', options: ['Yes — burnout costs more than a gap', 'No — resume gaps hurt more than you think', 'Negotiate a sabbatical instead of quitting'], factors: 'Savings runway, industry gap tolerance, burnout level, re-entry difficulty, personal growth, employer flexibility' },
  { category: 'career', question: 'Quiet cracking: is "just coping" at work the new quiet quitting?', options: ['Time to leave — you\'re already gone mentally', 'Fix it — talk to your manager and reset boundaries', 'Reinvest energy outside work and keep the paycheck'], factors: 'Engagement level, mental health impact, financial dependence, manager support, growth prospects, job market options' },
  { category: 'career', question: 'Should you disclose to your boss how much AI you use to do your job?', options: ['Be fully open — AI skill is a flex', 'Stay quiet — they\'ll just raise your workload', 'Disclose selectively and tie it to results'], factors: 'Company AI policy, trust culture, workload creep, promotion impact, IP and data risks, credit attribution' },
  { category: 'career', question: 'Is a degree still worth it, or is proof-of-work the new credential?', options: ['Degree — doors still open with it', 'Portfolio + skills beats a degree now', 'Degree and portfolio — don\'t pick one'], factors: 'Cost vs ROI, employer filters, field requirements, time to first income, network value, AI-era skill half-life' },
  { category: 'career', question: 'Should you share your salary openly with coworkers and online?', options: ['Yes — transparency closes pay gaps', 'No — it only creates drama and envy', 'Share ranges anonymously on trusted platforms'], factors: 'Pay equity, workplace politics, legal protections, negotiation leverage, personal brand, cultural taboos' },
  { category: 'career', question: 'Quit the 9-to-5 for full-time creator life in 2027 — still worth the risk?', options: ['Go all in — the window is open now', 'Build it on nights and weekends first', 'Creators are oversaturated — pick a skill business instead'], factors: 'Audience size, monthly revenue, platform algorithm risk, savings runway, niche competition, monetisation timeline' },

  // ── MONEY (hot takes, anti-consumption, new investing era) ────────
  { category: 'money', question: 'No-buy year: genius financial reset or a joyless TikTok challenge?', options: ['Do it — spending detox changes everything', 'Skip it — you\'ll rebound and overspend', 'Try a 90-day no-buy on one category only'], factors: 'Impulse spending patterns, savings rate, relapse risk, lifestyle impact, social pressure, mental health' },
  { category: 'money', question: 'Subscription fatigue: should you cancel everything and start fresh?', options: ['Cancel all — re-add only what you miss', 'Keep the ones you use weekly, cut the rest', 'Rotate subscriptions monthly instead of stacking them'], factors: 'Total monthly drain, usage frequency, price hikes, bundling deals, annual vs monthly, sunk-cost behaviour' },
  { category: 'money', question: 'Your first ₹/$10,000 in 2027: index fund, gold, crypto, or your own skills?', options: ['Index fund — boring wins', 'Gold + crypto — hedge against everything', 'Invest in yourself — courses, tools, certifications'], factors: 'Risk appetite, time horizon, inflation, market volatility, earning potential uplift, emergency fund status' },
  { category: 'money', question: 'Let AI manage your investments: smart delegation or blind trust?', options: ['Yes — emotionless beats human panic', 'No — you must understand where your money sits', 'Use AI for research, make the final call yourself'], factors: 'Fees, transparency, hallucination risk, regulation, past performance, behavioural biases, portfolio size' },
  { category: 'money', question: 'Doom spending vs strict budgeting — which one actually protects your mental health?', options: ['Spend now — life is unpredictable', 'Strict budget — anxiety comes from chaos', 'Guilt-free fun money, ruthless budget for the rest'], factors: 'Stress levels, income stability, debt, dopamine habits, long-term goals, emotional spending triggers' },
  { category: 'money', question: 'Coast FIRE vs full FIRE vs "enjoy now": which retirement plan makes sense in 2027?', options: ['Full FIRE — retire by 40', 'Coast FIRE — save early, then work lightly', 'Enjoy now — work you love beats early retirement'], factors: 'Safe withdrawal rate, inflation, healthcare costs, passion for work, savings rate, location arbitrage' },
  { category: 'money', question: 'Can you trust finfluencers, or are they just selling you their course?', options: ['Trust the transparent ones — they teach well', 'Never — most are monetising your hope', 'Use them for ideas, verify everything independently'], factors: 'Conflict of interest, track record transparency, regulation, scams, financial literacy, affiliate incentives' },
  { category: 'money', question: 'Buy now, pay later: smart cashflow tool or debt trap for Gen Z?', options: ['Smart — interest-free if used right', 'Trap — it normalises overspending', 'Only for planned purchases you could afford today'], factors: 'Hidden fees, credit impact, impulse behaviour, repayment discipline, income stability, stacking multiple plans' },
  { category: 'money', question: 'EV or petrol car in 2027 — or skip the car completely?', options: ['EV — lower running cost, future-proof', 'Petrol — cheaper upfront, less hassle', 'No car — cabs, metro, and cycling win'], factors: 'Total cost of ownership, charging access, resale value, city vs suburb, policy incentives, commute pattern' },
  { category: 'money', question: 'Rent forever or buy a home in your 20s/30s?', options: ['Buy — build equity as early as possible', 'Rent — invest the difference and stay flexible', 'Rent now, buy once your career location is stable'], factors: 'Price-to-rent ratio, interest rates, job mobility, down payment, maintenance costs, market cycles, lifestyle goals' },

  // ── TECH (AI companions, attention wars, privacy) ──────────────────
  { category: 'tech', question: 'AI companions: harmless comfort or the loneliest trend of 2027?', options: ['Harmless — comfort is comfort', 'Dangerous — it replaces real connection', 'Fine as a supplement, never a substitute'], factors: 'Loneliness data, emotional dependency, privacy, social skill atrophy, accessibility benefits, long-term effects' },
  { category: 'tech', question: 'Dumbphone challenge: switch to a basic phone or just fix your habits?', options: ['Dumbphone — remove the temptation entirely', 'Keep your smartphone, use strict app limits', 'Weekend dumbphone mode only'], factors: 'Screen time, work needs, UPI/payments/maps dependency, FOMO, focus gains, social friction, relapse rate' },
  { category: 'tech', question: 'Vibe coding vs learning fundamentals: who gets hired in 2027?', options: ['Vibe coders — ship fast, learn as you go', 'Fundamentals first — AI amplifies real skill', 'Hybrid — build with AI, then dissect what it wrote'], factors: 'Debugging ability, interview performance, speed to ship, AI dependency, code quality, long-term ceiling' },
  { category: 'tech', question: 'Smart glasses and wearable AI: will they replace your phone?', options: ['Yes — the phone era is ending', 'No — phones aren\'t going anywhere', 'They\'ll complement phones, not replace them'], factors: 'Privacy concerns, battery life, social acceptance, price, app ecosystem, real-world use cases, AR maturity' },
  { category: 'tech', question: 'Should under-16s be banned from social media?', options: ['Ban it — protect developing brains', 'No — teach digital literacy instead', 'Restrict features, not access'], factors: 'Mental health research, enforcement feasibility, parental role, platform accountability, social isolation risks, freedom' },
  { category: 'tech', question: 'Would you give an AI agent full access to your email, calendar, and bank?', options: ['Yes — time saved is worth the risk', 'Never — security risk is too high', 'Limited, read-only access with approvals'], factors: 'Security breaches, convenience, permission controls, liability, data retention, prompt injection risk, trust' },
  { category: 'tech', question: 'Is learning to code still worth it when AI ships entire apps?', options: ['More than ever — you direct the AI', 'Less — learn product thinking and AI tools instead', 'Only worth it if you genuinely enjoy building'], factors: 'Job market, AI code quality, debugging needs, salary trends, product sense, learning time investment' },
  { category: 'tech', question: 'Where should you build your personal brand in 2027: X, LinkedIn, YouTube, or Instagram?', options: ['LinkedIn — best career ROI', 'YouTube/Shorts — highest reach and longevity', 'X + newsletters — own the thought-leader lane'], factors: 'Algorithm reach, audience quality, monetisation, content effort, platform risk, niche fit, compounding value' },
  { category: 'tech', question: 'Trading your data for free AI: smart deal or digital self-harm?', options: ['Smart — you\'re getting real value', 'Terrible — privacy is non-negotiable', 'Use privacy-first tools even if they cost more'], factors: 'Data usage policies, breach risk, ad targeting, subscription cost, regulation, personal sensitivity of data' },
  { category: 'tech', question: 'iPhone vs Android in 2027: who really wins for power users?', options: ['iPhone — ecosystem and resale value', 'Android — customisation, AI features, price', 'Neither — pick the one your workflow needs'], factors: 'Update longevity, on-device AI, privacy, camera, repairability, ecosystem lock-in, price-to-performance' },

  // ── LIFESTYLE (burnout, wellness trends, identity) ─────────────────
  { category: 'lifestyle', question: 'Run clubs are the new dating apps — real connection or just aesthetic?', options: ['Real — shared activity beats awkward swiping', 'Aesthetic — people join for the content', 'Great for friends, dating is a bonus'], factors: 'Social connection data, consistency, cost of gear/events, introvert comfort, dating success, health benefits' },
  { category: 'lifestyle', question: 'Tracking everything (sleep, steps, glucose): biohacking or health anxiety?', options: ['Track everything — data drives results', 'Anxiety machine — trust how your body feels', 'Track one or two metrics, ignore the rest'], factors: 'Orthosomnia, behaviour change research, wearable accuracy, cost, obsession risk, health goals, actual outcomes' },
  { category: 'lifestyle', question: 'De-influencing: is buying less the new flex or just another trend to buy into?', options: ['Real flex — buy less, own better', 'Another trend — still performative', 'Do it quietly, no content required'], factors: 'Overconsumption, sustainability, social signalling, savings, trend cycles, authenticity, brand influence' },
  { category: 'lifestyle', question: 'Delete Instagram for 30 days or set a daily limit — which actually works?', options: ['Delete for 30 days — cold turkey resets you', 'Daily limit — sustainable and realistic', 'Curate your feed ruthlessly instead'], factors: 'Dopamine reset, habit science, FOMO cost, social obligations, return behaviour, focus and mood impact' },
  { category: 'lifestyle', question: 'Sober curious in 2027: cut alcohol completely or drink intentionally?', options: ['Cut it fully — the health data is clear', 'Drink less, but on your own terms', 'Try 90 days sober, then decide'], factors: 'Health risk research, social pressure, sleep quality, mental clarity, cultural norms, identity, cost savings' },
  { category: 'lifestyle', question: 'Move back with your parents to save money or pay for independence?', options: ['Move back — savings compound fast', 'Stay independent — growth needs space', 'Move back with a strict 12-month target'], factors: 'Rent vs savings, family dynamics, mental health, career location, dating life, property or startup goals' },
  { category: 'lifestyle', question: 'Cook at home or order in: which is actually better for your life in 2027?', options: ['Cook — cheaper, healthier, more control', 'Order in — time is the real currency', 'Meal prep once a week and hybrid the rest'], factors: 'Cost per meal, time value, nutrition, delivery fees, cooking skill, stress level, work schedule' },
  { category: 'lifestyle', question: 'Quiet luxury or loud luxury: what is actually worth the money?', options: ['Loud luxury — if you earned it, show it', 'Quiet luxury — timeless beats trendy', 'Skip both — spend on experiences'], factors: 'Resale value, cost per wear, social signalling, trend lifespan, satisfaction research, values alignment' },
  { category: 'lifestyle', question: 'Is "romanticising your life" real self-care or avoiding real problems?', options: ['Real mindset shift — attention shapes reality', 'Aesthetic cope that hides real issues', 'Useful if paired with actual action'], factors: 'Reframing research, toxic positivity, motivation, authenticity, social media performance, mental health' },
  { category: 'lifestyle', question: 'Walk, gym, or sport: which habit actually changes your mental health fastest?', options: ['Daily walks — low effort, high return', 'Gym — strength builds confidence and discipline', 'Team sport — fitness plus community'], factors: 'Cortisol, consistency, social benefits, cost, injury risk, time, enjoyment and adherence' },

  // ── TRAVEL (overtourism, AI planning, work-from-anywhere) ──────────
  { category: 'travel', question: 'Japan in 2027: still the dream trip or ruined by overtourism?', options: ['Still incredible — skip the hotspots', 'Overtourism changed it — go elsewhere', 'Go in shoulder season to dodge crowds'], factors: 'Crowds, exchange rate, local policies, hidden gems, cost increases, cultural experience, season timing' },
  { category: 'travel', question: 'AI trip planner or DIY research — who plans a better trip?', options: ['AI — faster, personalised, stress-free', 'DIY — real travellers find the magic', 'AI for the skeleton, locals for the soul'], factors: 'Itinerary accuracy, hallucination risk, local nuance, time saved, hidden gems, booking ease, trip style' },
  { category: 'travel', question: 'Digital nomad life in 2027: dream lifestyle or expensive loneliness?', options: ['Dream — freedom beats everything', 'Lonely and unstable — not worth it', 'Try 3 months before committing'], factors: 'Visa rules, taxes, internet reliability, loneliness, income stability, timezone, cost of living' },
  { category: 'travel', question: 'Bali, Thailand, Vietnam, or Sri Lanka — best first solo Asia trip?', options: ['Thailand — easiest starter country', 'Vietnam — cheaper and underrated', 'Bali — content and community capital'], factors: 'Budget, safety, visa ease, food, community, nomad infrastructure, overtourism, English accessibility' },
  { category: 'travel', question: 'Set-jetting: should movie and TV locations decide your next trip?', options: ['Yes — fandom makes travel unforgettable', 'No — it\'s overcrowded and overhyped', 'Use it as inspiration, then go off-script'], factors: 'Crowd levels, price spikes, authenticity, content value, local impact, emotional connection, booking timing' },
  { category: 'travel', question: 'Dupe destinations: skip Europe\'s hotspots for cheaper lookalikes?', options: ['Yes — same vibes at half the price', 'No — you\'ll regret not seeing the real thing', 'Do both — one iconic, one dupe per trip'], factors: 'Cost difference, crowd levels, authenticity, bucket-list value, visa ease, safety, travel style' },
  { category: 'travel', question: 'Slow travel (one city, one month) vs multi-country sprint?', options: ['Slow travel — go deep, not wide', 'Sprint — see as much as you can now', 'Mix — one anchor city, short side trips'], factors: 'Cost per day, cultural depth, burnout, work flexibility, language learning, social connections' },
  { category: 'travel', question: 'Is travel insurance a scam or a must for young travellers?', options: ['Always — one emergency can wipe you out', 'Skip it for short trips to safe places', 'Only for adventure activities or remote destinations'], factors: 'Medical costs by country, trip cost, claim hassle, credit-card coverage, activities, policy exclusions' },
  { category: 'travel', question: 'Is flight shame fair, or should climate blame stay with airlines and governments?', options: ['Fair — individual choices matter', 'Unfair — systemic change matters most', 'Fly less but better: fewer, longer trips'], factors: 'Per-flight emissions, offset credibility, class dynamics, cultural exchange, alternatives, policy impact' },
  { category: 'travel', question: 'Workation: does working from a beach actually work?', options: ['Yes — change of scene boosts productivity', 'No — you won\'t enjoy it or get work done', 'Only with a strict routine and good Wi-Fi'], factors: 'Productivity, internet quality, timezone, company policy, cost, distraction, burnout recovery' },

  // ── RELATIONSHIPS (modern dating, boundaries, AI in love) ──────────
  { category: 'relationships', question: 'Dating with AI: would you let it write your messages and screen your matches?', options: ['Yes — efficiency beats awkward texting', 'No — if it isn\'t you, it isn\'t real', 'Use AI for profile help, speak for yourself'], factors: 'Authenticity, match quality, deception risk, confidence, time saved, first-date mismatch, ethics' },
  { category: 'relationships', question: 'Therapy-speak: is it making us better partners or impossible to date?', options: ['Better — language builds healthier love', 'Worse — everyone is "protecting their peace"', 'Useful tool, terrible weapon in arguments'], factors: 'Pop psychology misuse, attachment theory, communication quality, avoidance, conflict resolution, over-pathologising' },
  { category: 'relationships', question: 'Share live location with your partner: trust or surveillance?', options: ['Yes — safety and transparency', 'No — trust doesn\'t need tracking', 'Only for travel and emergencies'], factors: 'Trust levels, safety, jealousy, autonomy, past betrayals, power dynamics, data privacy' },
  { category: 'relationships', question: 'Situationship in 2027: freedom or fear of commitment?', options: ['Freedom — labels aren\'t required', 'Avoidance — you\'re just scared of effort', 'Only works if both want the same thing'], factors: 'Attachment styles, clarity, emotional safety, commitment readiness, expectations, time wasted, communication' },
  { category: 'relationships', question: 'Should you stay friends with your ex?', options: ['Yes — mature adults can manage it', 'No — healing needs real distance', 'Only after a long, clean break'], factors: 'Shared friends, lingering feelings, new partner boundaries, closure, healing time, how it ended' },
  { category: 'relationships', question: 'Marriage or long-term partnership without it — what actually makes sense in 2027?', options: ['Marry — legal and social security matter', 'Skip marriage — commitment doesn\'t need paperwork', 'Decide based on family, finances, and place'], factors: 'Legal benefits, cultural pressure, finances, property, children plans, divorce difficulty, personal values' },
  { category: 'relationships', question: 'Should you date someone who earns far less than you?', options: ['Yes — values matter more than income', 'Only if they have ambition and direction', 'It creates long-term friction — compatibility matters'], factors: 'Lifestyle gap, financial stress, ambition, power dynamics, expectations, who pays, shared goals' },
  { category: 'relationships', question: 'Is choosing to be child-free in 2027 a bold choice or a regret waiting to happen?', options: ['Bold — it\'s valid and increasingly common', 'Risky — many change their mind later', 'Decide with your partner, stay open to revisiting'], factors: 'Cost of raising kids, career goals, partner alignment, family pressure, regret research, age and fertility' },
  { category: 'relationships', question: 'Long-distance in 2027: video calls and cheap flights, or a slow breakup?', options: ['Works — tech makes it manageable', 'Doesn\'t last — physical presence matters', 'Only with an end date and shared plan'], factors: 'Communication quality, trust, flight cost, timeline to close the gap, touch needs, career sacrifices' },
  { category: 'relationships', question: 'Separate friend groups or fully shared social life as a couple?', options: ['Separate — independence keeps things healthy', 'Shared — deeper bonds and trust', 'Overlap some, keep some of your own'], factors: 'Codependency, identity, social support, jealousy, shared values, time balance, relationship longevity' },
];

// ── Call Anthropic ─────────────────────────────────────────────
async function callAnthropic(prompt, apiKey, maxTokens = 1200) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type':      'application/json',
      'x-api-key':         apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-haiku-4-5-20251001', // ~10x cheaper, still very capable for blog posts
      max_tokens: maxTokens,
      messages:   [{ role: 'user', content: prompt }],
    }),
  });
  if (!res.ok) throw new Error(`Anthropic ${res.status}: ${await res.text()}`);
  const data = await res.json();
  const raw  = (data.content ?? []).map(b => b.text ?? '').join('');
  return raw.replace(/```json\n?|```/g, '').trim();
}

// ── Generate blog post via AI ──────────────────────────────────
async function generateBlogPost(topic, apiKey, date) {
  const optList = topic.options.map((o, i) => `${i + 1}. ${o}`).join('\n');

  // Step 1: get verdict JSON
  const verdictPrompt = `You are a sharp decision analyst. Analyse this decision:

QUESTION: ${topic.question}
OPTIONS:\n${optList}
FACTORS: ${topic.factors}

Respond ONLY with valid JSON (no fences):
{
  "verdict": "exact option text",
  "confidence": 82,
  "reasoning": "2-3 specific sentences",
  "comparison": [{"option": "...", "assessment": "..."}],
  "pros": ["...", "...", "..."],
  "cons": ["...", "..."],
  "next_step": "one concrete action",
  "caveat": "one honest caveat"
}`;

  const verdictRaw = await callAnthropic(verdictPrompt, apiKey, 900);
  const verdict    = JSON.parse(verdictRaw);

  // Step 2: generate full SEO article
  const articlePrompt = `You are a sharp editorial writer for a decision-making publication. Write a full SEO blog article about this decision verdict.

DECISION: ${topic.question}
VERDICT: ${verdict.verdict}
REASONING: ${verdict.reasoning}
CATEGORY: ${topic.category}
PUBLISH DATE: ${date}

Write a 600-700 word article in HTML (only the inner body content, no <html>/<body> tags). Use:
- <h2> for section headings (2-3 sections)
- <p> for paragraphs
- <ul>/<li> for lists where appropriate
- <blockquote> for a key insight or quote
- <strong> for emphasis

The article should:
1. Open with a compelling hook about WHY this decision matters right now
2. Explain the context and why people face this choice
3. Walk through the key factors that drive the verdict
4. Reference the AI verdict naturally in the article
5. End with a forward-looking takeaway

Also return a JSON wrapper. Respond ONLY with valid JSON (no fences):
{
  "title": "SEO-optimised article title (max 65 chars, includes primary keyword)",
  "excerpt": "Meta description / excerpt (max 160 chars)",
  "keywords": ["keyword1", "keyword2", "keyword3", "keyword4", "keyword5"],
  "article_html": "<h2>Section One</h2><p>...</p>..."
}`;

  const articleRaw = await callAnthropic(articlePrompt, apiKey, 2000);
  const article    = JSON.parse(articleRaw);

  // Step 3: generate viral social posts
  const socialPrompt = `Generate viral social media posts for this article.
TITLE: ${article.title}
VERDICT: ${verdict.verdict}
CATEGORY: ${topic.category}
URL: https://theverdict.site/blog/

Respond ONLY with valid JSON (no fences):
{
  "twitter": "Tweet under 280 chars with verdict reveal + hook + URL placeholder. Use emojis. Should make people want to click.",
  "linkedin": "LinkedIn post 150-200 words. Professional tone. Starts with a bold hook. Ends with a question to drive comments.",
  "whatsapp": "WhatsApp-friendly short message with emoji. Max 3 lines. Feels like a friend sharing something interesting."
}`;

  const socialRaw = await callAnthropic(socialPrompt, apiKey, 600);
  const social    = JSON.parse(socialRaw);

  // Build slug
  const slug = article.title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 60)
    .replace(/-$/, '');

  return {
    slug,
    date,
    category:    topic.category,
    question:    topic.question,
    title:       article.title,
    excerpt:     article.excerpt,
    keywords:    article.keywords,
    article_html: article.article_html,
    verdict:     verdict.verdict,
    confidence:  verdict.confidence,
    reasoning:   verdict.reasoning,
    comparison:  verdict.comparison,
    pros:        verdict.pros,
    cons:        verdict.cons,
    next_step:   verdict.next_step,
    caveat:      verdict.caveat,
    social,
  };
}

// ── Cron: daily post generation ────────────────────────────────
async function handleCron(env) {
  const today    = new Date().toISOString().slice(0, 10);
  const existing = await env.BLOG_KV.get(`post:${today}`);
  if (existing) return; // already generated today

  // Pick topic based on day-of-year
  const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
  const topic     = TOPIC_SEEDS[dayOfYear % TOPIC_SEEDS.length];

  const post = await generateBlogPost(topic, env.ANTHROPIC_API_KEY, today);

  // Save post to KV
  await env.BLOG_KV.put(`post:${today}:${post.slug}`, JSON.stringify(post), { expirationTtl: 60 * 60 * 24 * 365 });

  // Update index list
  const indexRaw = await env.BLOG_KV.get('index');
  const index    = indexRaw ? JSON.parse(indexRaw) : [];
  index.unshift({ slug: post.slug, date: post.date, title: post.title, excerpt: post.excerpt, category: post.category, verdict: post.verdict });
  if (index.length > 365) index.pop(); // keep 1 year
  await env.BLOG_KV.put('index', JSON.stringify(index));

  // Regenerate RSS
  await generateRSS(index, env);
}

// ── RSS feed ───────────────────────────────────────────────────
async function generateRSS(index, env) {
  const items = index.slice(0, 20).map(p => `
  <item>
    <title><![CDATA[${p.title}]]></title>
    <link>${SITE_URL}/blog/${p.slug}/</link>
    <guid isPermaLink="true">${SITE_URL}/blog/${p.slug}/</guid>
    <description><![CDATA[${p.excerpt}]]></description>
    <pubDate>${new Date(p.date).toUTCString()}</pubDate>
    <category>${p.category}</category>
  </item>`).join('');

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
<channel>
  <title>${SITE_NAME} — Daily AI Verdicts</title>
  <link>${SITE_URL}</link>
  <description>Daily AI-powered verdicts on life's real decisions — careers, money, lifestyle, tech and more.</description>
  <language>en-gb</language>
  <managingEditor>hello@theverdict.site</managingEditor>
  <webMaster>hello@theverdict.site</webMaster>
  <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
  <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml"/>
  <image>
    <url>${SITE_URL}/og-image.png</url>
    <title>${SITE_NAME}</title>
    <link>${SITE_URL}</link>
  </image>
  ${items}
</channel>
</rss>`;

  await env.BLOG_KV.put('rss', rss);
}

// ── Dynamic sitemap ────────────────────────────────────────────
async function buildSitemap(index) {
  const staticUrls = [
    { loc: `${SITE_URL}/`,      priority: '1.0', freq: 'daily'  },
    { loc: `${SITE_URL}/blog/`, priority: '0.9', freq: 'daily'  },
  ];
  const postUrls = index.map(p => ({
    loc:      `${SITE_URL}/blog/${p.slug}/`,
    lastmod:  p.date,
    priority: '0.8',
    freq:     'monthly',
  }));

  const urlsXml = [...staticUrls, ...postUrls].map(u => `
  <url>
    <loc>${u.loc}</loc>
    ${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}
    <changefreq>${u.freq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`).join('');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
  ${urlsXml}
</urlset>`;
}

// ── Save verdict as blog post (background, non-blocking) ────────
async function saveVerdictAsBlogPost(question, options, factors, verdict, env) {
  try {
    if (!env.BLOG_KV) return;

    // Build a URL-safe slug from the question
    const slug = (question || verdict.verdict || 'verdict')
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 60)
      .replace(/-$/, '');

    const date = new Date().toISOString().slice(0, 10);

    // Derive a readable title and excerpt from the question + verdict
    const title   = question
      ? `${question.slice(0, 80).replace(/\?$/, '')}? — The Verdict`
      : `AI Decision: ${verdict.verdict}`;
    const excerpt = `AI verdict: ${verdict.verdict}. ${verdict.reasoning ? verdict.reasoning.slice(0, 120) + '…' : ''}`;

    // Detect category from question keywords
    const q = (question || '').toLowerCase();
    const category =
      /job|career|salary|work|hire|promote|resign|freelance|startup/.test(q) ? 'career' :
      /invest|money|budget|debt|saving|stock|crypto|bitcoin|fund|rent|buy/.test(q) ? 'money' :
      /framework|code|software|app|tech|ai|tool|language|dev|cloud/.test(q) ? 'tech' :
      /travel|visit|trip|city|country|hotel|flight/.test(q) ? 'travel' :
      /relationship|partner|marriage|dating|family|friend/.test(q) ? 'relationships' :
      'lifestyle';

    // Build simple article HTML from verdict data
    const optList = options.map(o => `<li>${o}</li>`).join('');
    const prosHtml = (verdict.pros || []).map(p => `<li>${p}</li>`).join('');
    const consHtml = (verdict.cons || []).map(c => `<li>${c}</li>`).join('');
    const cmpRows  = (verdict.comparison || []).map(r =>
      `<tr><td><strong>${r.option}</strong></td><td>${r.assessment}</td></tr>`
    ).join('');

    const article_html = `
<h2>The Decision</h2>
<p>${question || 'A real-world decision was submitted to our AI decision engine.'}</p>
<p><strong>Options considered:</strong></p>
<ul>${optList}</ul>
${factors ? `<p><strong>Key factors:</strong> ${factors}</p>` : ''}

<h2>Why ${verdict.verdict} Wins</h2>
<p>${verdict.reasoning || ''}</p>

<h2>Full Analysis</h2>
<table style="width:100%;border-collapse:collapse">
  <thead><tr><th style="text-align:left;padding:6px 8px">Option</th><th style="text-align:left;padding:6px 8px">Assessment</th></tr></thead>
  <tbody>${cmpRows}</tbody>
</table>

<h2>Strengths &amp; Watch-outs</h2>
${prosHtml ? `<p><strong>Strengths:</strong></p><ul>${prosHtml}</ul>` : ''}
${consHtml ? `<p><strong>Watch-outs:</strong></p><ul>${consHtml}</ul>` : ''}

<blockquote>${verdict.next_step || ''}</blockquote>
<p><em>${verdict.caveat || ''}</em></p>`;

    const post = {
      slug, date, category, title, excerpt,
      question, options, factors,
      article_html,
      verdict:    verdict.verdict,
      confidence: verdict.confidence,
      reasoning:  verdict.reasoning,
      comparison: verdict.comparison,
      pros:       verdict.pros,
      cons:       verdict.cons,
      next_step:  verdict.next_step,
      caveat:     verdict.caveat,
      source:     'user',   // marks as user-submitted, not daily cron
    };

    // Save post
    await env.BLOG_KV.put(`post:${date}:${slug}`, JSON.stringify(post), {
      expirationTtl: 60 * 60 * 24 * 365,
    });

    // Update index
    const indexRaw = await env.BLOG_KV.get('index');
    const index    = indexRaw ? JSON.parse(indexRaw) : [];
    index.unshift({ slug, date, title, excerpt, category, verdict: verdict.verdict });
    if (index.length > 1000) index.pop();
    await env.BLOG_KV.put('index', JSON.stringify(index));

    // Invalidate RSS so it regenerates fresh next hit
    await env.BLOG_KV.delete('rss');

    return slug;
  } catch (e) {
    // Never let blog saving crash the verdict response
    console.error('saveVerdictAsBlogPost failed:', e.message);
    return null;
  }
}

// ── Verdict API ────────────────────────────────────────────────
async function handleVerdict(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 200, headers: CORS });
  if (request.method !== 'POST') return json({ error: 'Use POST' }, 405);

  let body;
  try { body = await request.json(); }
  catch { return json({ error: 'Invalid JSON' }, 400); }

  const { question, options, factors } = body;
  if (!Array.isArray(options) || options.length < 2)
    return json({ error: 'At least 2 options required' }, 400);

  const optList = options.map((o, i) => `${i + 1}. ${o}`).join('\n');

  const prompt = `You are a sharp, empathetic decision analyst. Analyse this real decision.

DECISION: ${question || 'Not specified'}
OPTIONS:\n${optList}
FACTORS: ${factors || 'Use general reasoning and common sense.'}

Respond ONLY with valid JSON (no fences):
{
  "verdict": "exact option text",
  "confidence": 85,
  "reasoning": "2-3 specific sentences explaining why",
  "comparison": [{"option": "...", "assessment": "1 sentence"}],
  "pros": ["strength 1", "strength 2", "strength 3"],
  "cons": ["watch-out 1", "watch-out 2"],
  "next_step": "one concrete immediate action",
  "caveat": "one honest caveat"
}
Rules: verdict must exactly match one of the listed options. Be specific to this user's context.`;

  try {
    const raw    = await callAnthropic(prompt, env.ANTHROPIC_API_KEY);
    const parsed = JSON.parse(raw);

    // Save as blog post in the background — does NOT delay the verdict response
    if (env.BLOG_KV && question) {
      env.BLOG_KV && saveVerdictAsBlogPost(question, options, factors, parsed, env);
    }

    // Return slug so frontend can optionally link to the blog post
    const slug = (question || parsed.verdict || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 60)
      .replace(/-$/, '');
    return json({ ...parsed, blog_slug: slug }, 200);

  } catch (err) {
    return json({ error: err.message }, 502);
  }
}

// ── Helpers ────────────────────────────────────────────────────
function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS },
  });
}

function html(body, status = 200) {
  return new Response(body, {
    status,
    headers: { 'Content-Type': 'text/html;charset=UTF-8' },
  });
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

function plainText(value) {
  return String(value ?? '')
    .replace(/<\/(p|h[1-6]|li|tr|blockquote)>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function renderBlogIndex(index) {
  const cards = index.slice(0, 50).map(post => `
    <a href="/blog/${encodeURIComponent(post.slug)}/" class="post-card" aria-label="${escapeHtml(post.title)}">
      <div>
        <div class="post-card-meta">
          <span class="post-category">${escapeHtml(post.category)}</span>
          <span class="post-date">${escapeHtml(post.date)}</span>
        </div>
        <h2 class="post-card-title">${escapeHtml(post.title)}</h2>
        <p class="post-card-excerpt">${escapeHtml(post.excerpt)}</p>
        <div class="post-verdict-pill"><span class="verdict-icon">✦</span> Verdict: <strong>${escapeHtml(post.verdict)}</strong></div>
        <p class="post-read-more">Read full analysis →</p>
      </div>
    </a>`).join('');
  const content = cards || '<div class="loading"><p>New verdicts are published regularly. Check back soon.</p></div>';
  return BLOG_INDEX_HTML.replace(
    /<main id="posts-container">[\s\S]*?<\/main>/,
    `<main id="posts-container">${cards ? `<div class="posts-grid">${content}</div>` : content}</main>`,
  );
}

function renderBlogPost(post) {
  const title = `${post.title} | TheVerdict.site`;
  const canonical = `${SITE_URL}/blog/${encodeURIComponent(post.slug)}/`;
  const description = post.excerpt || post.title;
  const bodyText = plainText(post.article_html || post.body || post.reasoning);
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description,
    datePublished: post.date,
    dateModified: post.date,
    author: { '@type': 'Organization', name: 'The Verdict AI', url: SITE_URL },
    publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
    mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
    articleSection: post.category,
    url: canonical,
  }).replace(/</g, '\\u003c');
  const serverArticle = `<article itemscope itemtype="https://schema.org/Article">
    <header class="article-header">
      <div class="article-meta"><span class="cat-badge">${escapeHtml(post.category)}</span><time class="article-date" datetime="${escapeHtml(post.date)}">${escapeHtml(post.date)}</time></div>
      <h1 class="article-title" itemprop="headline">${escapeHtml(post.title)}</h1>
      <p class="article-excerpt" itemprop="description">${escapeHtml(description)}</p>
    </header>
    <section class="verdict-hero"><p class="verdict-hero-label">The AI Verdict</p><div class="verdict-hero-choice">${escapeHtml(post.verdict)}</div></section>
    <div class="article-body" itemprop="articleBody"><p>${escapeHtml(bodyText)}</p></div>
    <section class="analysis-box"><h2>Why this verdict</h2><p class="analysis-body">${escapeHtml(post.reasoning)}</p></section>
  </article>`;

  return BLOG_POST_HTML
    .replace('<title id="page-title">Loading verdict… | TheVerdict.site</title>', `<title id="page-title">${escapeHtml(title)}</title>`)
    .replace('<meta id="page-description" name="description" content=""/>', `<meta id="page-description" name="description" content="${escapeHtml(description)}"/>`)
    .replace('href="https://theverdict.site/blog/"/>', `href="${escapeHtml(canonical)}"/>`)
    .replace('<script id="ld-article" type="application/ld+json">{}</script>', `<script id="ld-article" type="application/ld+json">${jsonLd}</script>`)
    .replace('<div id="article-root">\n    <div class="loading">Loading verdict…</div>\n  </div>', `<div id="article-root">${serverArticle}</div>`);
}

function blogNotFound() {
  return html(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Verdict not found | The Verdict</title></head><body><main><h1>Verdict not found</h1><p>This blog post may have expired or moved.</p><a href="/blog/">Browse the blog</a></main></body></html>`, 404);
}

function xml(body, status = 200) {
  return new Response(body, {
    status,
    headers: { 'Content-Type': 'application/xml;charset=UTF-8' },
  });
}

// ── Main router ────────────────────────────────────────────────
export default {

  // HTTP requests
  async fetch(request, env) {
    const url  = new URL(request.url);
    const path = url.pathname.replace(/\/$/, '') || '/';

    // CORS preflight
    if (request.method === 'OPTIONS') return new Response(null, { status: 200, headers: CORS });

    // /api/verdict — main verdict tool
    if (path === '/api/verdict') return handleVerdict(request, env);

    // /api/blog/posts — list all posts
    if (path === '/api/blog/posts') {
      const raw   = await env.BLOG_KV.get('index');
      const index = raw ? JSON.parse(raw) : [];
      return json(index);
    }

    // /api/blog/post/:slug — single post
    if (path.startsWith('/api/blog/post/')) {
      const slug = decodeURIComponent(path.replace('/api/blog/post/', ''));
      const rawIndex = await env.BLOG_KV.get('index');
      const entry = (rawIndex ? JSON.parse(rawIndex) : []).find(post => post.slug === slug);
      const postRaw = entry ? await env.BLOG_KV.get(`post:${entry.date}:${entry.slug}`) : null;
      if (!postRaw) return json({ error: 'Not found' }, 404);
      return json(JSON.parse(postRaw));
    }


    // /api/blog/generate — manual trigger (GET, for testing)
    if (path === '/api/blog/generate' && request.method === 'GET') {
      const secret = url.searchParams.get('secret');
      if (secret !== env.CRON_SECRET) return json({ error: 'Unauthorized' }, 401);
      await handleCron(env);
      return json({ ok: true, message: 'Post generated' });
    }

    // /rss.xml
    if (path === '/rss.xml') {
      const rss = await env.BLOG_KV.get('rss');
      if (rss) return xml(rss);
      // generate on first hit
      const raw   = await env.BLOG_KV.get('index');
      const index = raw ? JSON.parse(raw) : [];
      const fresh = await buildSitemap(index); // reuse builder shape
      await generateRSS(index, env);
      const rss2 = await env.BLOG_KV.get('rss');
      return xml(rss2 ?? '<?xml version="1.0"?><rss version="2.0"><channel></channel></rss>');
    }

    // /sitemap.xml — dynamic
    if (path === '/sitemap.xml') {
      const raw   = await env.BLOG_KV.get('index');
      const index = raw ? JSON.parse(raw) : [];
      return xml(await buildSitemap(index));
    }

    // /blog/ listing page
    if (path === '/blog') {
      const raw = await env.BLOG_KV.get('index');
      return html(renderBlogIndex(raw ? JSON.parse(raw) : []));
    }

    // /blog/:slug — return crawlable, post-specific HTML and a real 404 for missing slugs
    if (path.startsWith('/blog/')) {
      const slug = decodeURIComponent(path.slice('/blog/'.length));
      const rawIndex = await env.BLOG_KV.get('index');
      const index = rawIndex ? JSON.parse(rawIndex) : [];
      const entry = index.find(post => post.slug === slug);
      if (!entry) return blogNotFound();
      const postRaw = await env.BLOG_KV.get(`post:${entry.date}:${entry.slug}`);
      if (!postRaw) return blogNotFound();
      return html(renderBlogPost(JSON.parse(postRaw)));
    }

    // All other routes — try ASSETS, fall back to index.html
    if (env.ASSETS) return env.ASSETS.fetch(request);
    return html(BLOG_INDEX_HTML);
  },

  // Cron trigger — runs daily at 08:00 UTC
  // Add to wrangler.toml:
  //   [[triggers.crons]]
  //   cron = "0 8 * * *"
  async scheduled(event, env, ctx) {
    ctx.waitUntil(handleCron(env));
  },
};
