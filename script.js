/* ============================================================
   SCRIPT.JS — GSAP Animations, Parallax, Noise, Modal
   ============================================================ */

// Always start from the top on refresh
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);


/* ----------------------------------------------------------
   1. NOISE CANVAS
   ---------------------------------------------------------- */
(function generateNoise() {
  const canvas = document.getElementById('noiseCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const TILE = 128;

  // Generate one small noise tile once, then repeat it as a pattern.
  // (Previously a full-window per-pixel image was regenerated on every resize.)
  const tile = document.createElement('canvas');
  tile.width = tile.height = TILE;
  const tileCtx = tile.getContext('2d');
  const imageData = tileCtx.createImageData(TILE, TILE);
  const data = imageData.data;
  for (let i = 0; i < data.length; i += 4) {
    const v = Math.random() * 255 | 0;
    data[i] = data[i + 1] = data[i + 2] = v;
    data[i + 3] = 255;
  }
  tileCtx.putImageData(imageData, 0, 0);
  const pattern = ctx.createPattern(tile, 'repeat');

  function resize() {
    // Cap the backing store: noise does not need devicePixelRatio resolution.
    canvas.width = Math.min(window.innerWidth, 1600);
    canvas.height = Math.min(window.innerHeight, 1000);
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  let resizeTimer = null;
  resize();
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 150);
  }, { passive: true });
}());

/* ----------------------------------------------------------
   2. GSAP HERO ENTRANCE ANIMATION
   ---------------------------------------------------------- */
// With deferred scripts, 'load' may already have fired; handle both cases.
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function revealHeroWithoutAnimation() {
  // Hero elements start at opacity:0 in CSS for the entrance animation.
  // If GSAP fails to load (or the user prefers reduced motion), reveal them
  // directly so the site is never left invisible.
  document.querySelector('.hero')?.classList.add('no-anim');
  ['heroContent', 'heroIntro', 'heroName', 'heroRole', 'heroCaption', 'heroActions', 'heroScroll']
    .forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.opacity = '1';
    });
}

function runHeroAnimation() {
  if (prefersReducedMotion || typeof gsap === 'undefined') {
    revealHeroWithoutAnimation();
    return;
  }
  if (typeof ScrollTrigger !== 'undefined') gsap.registerPlugin(ScrollTrigger);

  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

  // Background + image entrance
  tl.fromTo('.hero',
    { opacity: 0 },
    { opacity: 1, duration: 1.2 },
    0
  );

  tl.fromTo('#heroImageWrap',
    { scale: 1.12, opacity: 0 },
    { scale: 1, opacity: 1, duration: 2, ease: 'power2.out' },
    0.2
  );

  // Staggered text entrance
  tl.fromTo('#heroIntro',
    { x: -40, opacity: 0 },
    { x: 0, opacity: 1, duration: 0.9 },
    0.6
  );

  tl.fromTo('#heroName',
    { x: -60, opacity: 0 },
    { x: 0, opacity: 1, duration: 1 },
    0.78
  );

  tl.fromTo('#heroRole',
    { x: -40, opacity: 0 },
    { x: 0, opacity: 1, duration: 0.9 },
    0.95
  );

  tl.fromTo('#heroCaption',
    { x: -30, opacity: 0 },
    { x: 0, opacity: 1, duration: 0.8 },
    1.1
  );

  tl.fromTo('#heroActions',
    { y: 20, opacity: 0 },
    { y: 0, opacity: 1, duration: 0.8 },
    1.25
  );

  // Make content visible (it starts at opacity: 0 via CSS)
  tl.set('#heroContent', { opacity: 1 }, 0.6);

  // Scroll hint
  tl.fromTo('#heroScroll',
    { opacity: 0 },
    { opacity: 1, duration: 0.8 },
    1.5
  );
}

// Fire hero animation once GSAP is available + page is loaded
if (document.readyState === 'complete') {
  runHeroAnimation();
} else {
  window.addEventListener('load', runHeroAnimation);
  // Safety net: never leave the hero invisible if 'load' is delayed by a
  // slow asset or the animation library fails.
  setTimeout(() => {
    const content = document.getElementById('heroContent');
    if (content && getComputedStyle(content).opacity === '0') {
      revealHeroWithoutAnimation();
    }
  }, 3000);
}

/* ----------------------------------------------------------
   3. PARALLAX SCROLL (HERO IMAGE + TEXT FADE)
   ---------------------------------------------------------- */
function initParallax() {
  const heroImageWrap = document.getElementById('heroImageWrap');
  if (!heroImageWrap) return;

  // Parallax image only — hero text stays visible while scrolling
  gsap.to(heroImageWrap, {
    scrollTrigger: {
      trigger: '.hero',
      start: 'top top',
      end: 'bottom top',
      scrub: 1.5,
    },
    yPercent: 18,
    ease: 'none',
  });
}

/* ----------------------------------------------------------
   4. SECTION REVEAL ANIMATIONS
   ---------------------------------------------------------- */
function initSectionAnimations() {
  // Service cards
  gsap.fromTo('.service-card',
    { y: 50, opacity: 0 },
    {
      y: 0, opacity: 1, duration: 0.8, stagger: 0.1,
      ease: 'power3.out',
      scrollTrigger: {
        trigger: '.services__grid',
        start: 'top 85%',
        toggleActions: 'play none none reverse',
      }
    }
  );

  // Contact title
  gsap.fromTo('.contact__title',
    { x: -60, opacity: 0 },
    {
      x: 0, opacity: 1, duration: 1,
      ease: 'power3.out',
      scrollTrigger: {
        trigger: '.contact',
        start: 'top 80%',
        toggleActions: 'play none none reverse',
      }
    }
  );

  // Section headers
  document.querySelectorAll('.section-header').forEach(el => {
    gsap.fromTo(el,
      { y: 30, opacity: 0 },
      {
        y: 0, opacity: 1, duration: 0.9,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: el,
          start: 'top 88%',
          toggleActions: 'play none none reverse',
        }
      }
    );
  });
}

/* ----------------------------------------------------------
   5. NAV SCROLL EFFECT
   ---------------------------------------------------------- */
function initNav() {
  const nav = document.getElementById('nav');

  // Scrolled style
  window.addEventListener('scroll', () => {
    nav.classList.toggle('scrolled', window.scrollY > 60);
  }, { passive: true });

  // Smooth scroll for nav links
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', e => {
      const target = document.querySelector(link.getAttribute('href'));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  // Active section indicator
  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.nav__links a:not(.nav__cta)');

  function setActive(id) {
    navLinks.forEach(link => {
      const href = link.getAttribute('href');
      link.classList.toggle('active', href === '#' + id);
    });
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) setActive(entry.target.id);
    });
  }, { threshold: 0.3 });

  sections.forEach(section => observer.observe(section));
}

/* ----------------------------------------------------------
   6. VIDEO MODAL
   ---------------------------------------------------------- */
function initModal() {
  const modal = document.getElementById('videoModal');
  const videoPlayer = document.getElementById('videoPlayer');
  const modalClose = document.getElementById('modalClose');
  const modalBackdrop = document.getElementById('modalBackdrop');
  const modalTitle = document.getElementById('modalTitle');
  const modalLoader = document.getElementById('modalLoader');
  const modalError = document.getElementById('modalError');
  const modalRetry = document.getElementById('modalRetry');
  let lastFocused = null;
  let currentSrc = '';
  let currentTitle = '';
  let closing = false;

  function setLoader(visible) {
    if (modalLoader) modalLoader.hidden = !visible;
  }
  function setError(visible) {
    if (modalError) modalError.hidden = !visible;
    if (visible) setLoader(false);
  }

  /* Pause & release every preview so only one stream downloads.
     Card-level release preserves automatic frame thumbnails. */
  function releaseAllPreviews() {
    document.querySelectorAll('.work-card').forEach(c => {
      if (c.__releasePreview) c.__releasePreview();
    });
    document.querySelectorAll('video.work-card__preview').forEach(v => v.pause());
  }
  // Exposed for the showcase panel, which removes cards from the DOM.
  window.__releaseAllPreviews = releaseAllPreviews;

  videoPlayer.addEventListener('loadstart', () => { setError(false); setLoader(true); });
  videoPlayer.addEventListener('waiting',   () => setLoader(true));
  videoPlayer.addEventListener('canplay',   () => setLoader(false));
  videoPlayer.addEventListener('playing',   () => { setLoader(false); setError(false); });
  videoPlayer.addEventListener('error',     () => { if (currentSrc) setError(true); });

  function loadAndPlay() {
    setError(false);
    setLoader(true);
    videoPlayer.preload = 'auto';
    videoPlayer.src = currentSrc;
    videoPlayer.load();
    const playPromise = videoPlayer.play();
    if (playPromise) playPromise.catch(err => {
      // Autoplay rejection is not a load failure; the user can press play.
      console.warn('Video play() rejected:', err);
      setLoader(false);
    });
  }

  function openModal(videoSrc, title) {
    releaseAllPreviews();
    closing = false;
    currentSrc = videoSrc;
    currentTitle = title || '';
    lastFocused = document.activeElement;
    modalTitle.textContent = currentTitle;
    modal.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    loadAndPlay();
    // Best-effort fullscreen; never let it block playback.
    try {
      const fs = videoPlayer.requestFullscreen?.() ||
                 videoPlayer.webkitRequestFullscreen?.() ||
                 videoPlayer.webkitEnterFullscreen?.();
      if (fs && typeof fs.catch === 'function') fs.catch(() => {});
    } catch (_) { /* fullscreen unsupported — modal still works */ }
    modalClose.focus();
  }

  if (modalRetry) modalRetry.addEventListener('click', loadAndPlay);

  /* User exits fullscreen -> close modal (but not while we are closing it). */
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && !closing && modal.classList.contains('is-open')) closeModal();
  });
  document.addEventListener('webkitfullscreenchange', () => {
    if (!document.webkitFullscreenElement && !closing && modal.classList.contains('is-open')) closeModal();
  });

  function closeModal() {
    if (!modal.classList.contains('is-open')) return;
    closing = true;
    modal.classList.remove('is-open');
    document.body.style.overflow = '';
    setLoader(false);
    setError(false);
    currentSrc = '';
    videoPlayer.pause();
    videoPlayer.removeAttribute('src');
    videoPlayer.load(); // stop downloading immediately
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
  }

  const worksContainer = document.getElementById('videoShowcaseBody');
  if (worksContainer) {
    worksContainer.addEventListener('click', e => {
      const card = e.target.closest('.work-card');
      if (card?.dataset.video) openModal(card.dataset.video, card.dataset.title);
    });
    worksContainer.addEventListener('keydown', e => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const card = e.target.closest('.work-card');
      if (!card?.dataset.video) return;
      e.preventDefault();
      openModal(card.dataset.video, card.dataset.title);
    });
  }

  modalClose.addEventListener('click', closeModal);
  modalBackdrop.addEventListener('click', closeModal);

  document.addEventListener('keydown', e => {
    if (!modal.classList.contains('is-open')) return;
    if (e.key === 'Escape') closeModal();
    // Space toggles playback only when it would not hijack a focused
    // button or the native video controls.
    if (e.key === ' ' && (e.target === document.body || e.target === modal)) {
      e.preventDefault();
      videoPlayer.paused ? videoPlayer.play().catch(() => {}) : videoPlayer.pause();
    }
  });
}

/* ----------------------------------------------------------
   7. CURSOR GLOW (DESKTOP)
   ---------------------------------------------------------- */
function initCursorGlow() {
  if (prefersReducedMotion || window.matchMedia('(pointer: coarse)').matches) return; // skip touch / reduced-motion

  const glow = document.createElement('div');
  glow.id = 'cursorGlow';
  glow.style.cssText = `
    position: fixed;
    width: 300px; height: 300px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(0,212,200,0.05) 0%, transparent 65%);
    pointer-events: none;
    z-index: 9999;
    transform: translate(-50%, -50%);
    transition: opacity 0.3s ease;
    top: 0; left: 0;
  `;
  document.body.appendChild(glow);

  document.addEventListener('mousemove', e => {
    glow.style.left = e.clientX + 'px';
    glow.style.top = e.clientY + 'px';
  }, { passive: true });
}

/* ----------------------------------------------------------
   8. HAMBURGER (MOBILE)
   ---------------------------------------------------------- */
function initHamburger() {
  const btn = document.getElementById('hamburger');
  const links = document.querySelector('.nav__links');
  if (!btn || !links) return;

  function openMenu() {
    links.classList.add('is-open');
    btn.classList.add('is-active');
    btn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    // Animate spans to X
    const spans = btn.querySelectorAll('span');
    spans[0].style.cssText = 'transform: translateY(7px) rotate(45deg); background: #00F5D4;';
    spans[1].style.cssText = 'opacity: 0; transform: scaleX(0);';
    spans[2].style.cssText = 'transform: translateY(-7px) rotate(-45deg); background: #00F5D4;';
  }

  function closeMenu() {
    links.classList.remove('is-open');
    btn.classList.remove('is-active');
    btn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    const spans = btn.querySelectorAll('span');
    spans[0].style.cssText = '';
    spans[1].style.cssText = '';
    spans[2].style.cssText = '';
  }

  btn.addEventListener('click', () => {
    links.classList.contains('is-open') ? closeMenu() : openMenu();
  });

  // Close on link click
  links.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', closeMenu);
  });

  // Close on Escape key
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && links.classList.contains('is-open')) closeMenu();
  });
}


/* ----------------------------------------------------------
   9. IMAGE LIGHTBOX (POSTER SECTION)
   ---------------------------------------------------------- */
function initLightbox() {
  const lightbox = document.getElementById('lightbox');
  if (!lightbox) return;

  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxClose = document.getElementById('lightboxClose');
  const lightboxBackdrop = document.getElementById('lightboxBackdrop');

  let lastFocused = null;

  function openLightbox(src, alt) {
    lastFocused = document.activeElement;
    lightboxImg.src = src;
    lightboxImg.alt = alt || '';
    lightbox.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    lightboxClose.focus();
  }

  function closeLightbox() {
    lightbox.classList.remove('is-open');
    document.body.style.overflow = '';
    // removeAttribute (not src='') avoids a request for the page itself.
    setTimeout(() => { lightboxImg.removeAttribute('src'); }, 350);
    if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
  }

  document.querySelectorAll('.photo-item[data-src]').forEach(item => {
    item.addEventListener('click', () => {
      const src = item.dataset.src;
      const alt = item.querySelector('img')?.alt || '';
      openLightbox(src, alt);
    });
    item.addEventListener('keydown', e => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      const src = item.dataset.src;
      const alt = item.querySelector('img')?.alt || '';
      openLightbox(src, alt);
    });
  });

  lightboxClose.addEventListener('click', closeLightbox);
  lightboxBackdrop.addEventListener('click', closeLightbox);

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && lightbox.classList.contains('is-open')) closeLightbox();
  });
}

function initPostersShowcase() {
  const boxBtn = document.getElementById('posterBoxBtn');
  const panel = document.getElementById('postersShowcasePanel');
  const closeBtn = document.getElementById('postersClose');
  const ctaEl = document.getElementById('posterBoxCta');
  if (!boxBtn || !panel) return;

  function setOpen(open) {
    panel.hidden = !open;
    boxBtn.classList.toggle('is-active', open);
    boxBtn.setAttribute('aria-expanded', String(open));
    if (ctaEl) ctaEl.textContent = open ? 'Hide Designs ↑' : 'View Designs →';
    if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
  }

  boxBtn.addEventListener('click', () => {
    const willOpen = panel.hidden;
    setOpen(willOpen);
    if (willOpen) {
      panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  });

  if (closeBtn) {
    closeBtn.addEventListener('click', () => setOpen(false));
  }
}

/* ----------------------------------------------------------
   10. DYNAMIC S3 PORTFOLIO LOADER (3 BOXES + SEQUENTIAL PANEL)
   ---------------------------------------------------------- */
const S3_BUCKET_BASE_URL = 'https://portfolio-vid.s3.us-east-1.amazonaws.com';
const CLOUDFRONT_BASE_URL = 'https://dxg7rsklfwdxn.cloudfront.net';
const VIDEO_FILE_PATTERN = /\.(mp4|mov|webm|m4v|mkv)$/i;
// Poster convention: an image with the same key as the video, e.g.
// "Instagram reels/1.jpg" next to "Instagram reels/1.mp4".
const POSTER_FILE_PATTERN = /\.(jpe?g|png|webp)$/i;
const POSTER_PRIORITY = { jpg: 0, jpeg: 1, webp: 2, png: 3 };

const PORTFOLIO_CATEGORIES = [
  {
    id: 'instagram-reels',
    title: 'Instagram Reels',
    singular: 'Reel',
    subtitle: 'Social Media',
    description: 'Vertical short-form edits, dynamic pacing & social-first storytelling.',
    prefix: 'Instagram reels/',
  },
  {
    id: 'paid-promotions',
    title: 'Commercial & Paid Promotions',
    singular: 'Promotion',
    subtitle: 'Commercial & Brand',
    description: 'Brand spots, product showcases & high-converting promotional edits.',
    prefix: 'Commercial and Paid Promotions/',
  },
  {
    id: 'cinematic-videos',
    title: 'Cinematic Videos',
    singular: 'Cinematic',
    subtitle: 'Visual Storytelling',
    description: 'Narrative films, weddings, automotive reels & atmospheric color grades.',
    prefix: 'Cinematic Videos/',
  },
];

function encodeS3Key(key) {
  return key
    .split('/')
    .map(segment => encodeURIComponent(segment))
    .join('/');
}

function formatVideoTitle(key, category, index) {
  const filename = key.split('/').pop() || '';
  const stem = filename.replace(/\.[^.]+$/, '').replace(/[_+]+/g, ' ').trim();
  const seq = String(index + 1).padStart(2, '0');

  if (!stem || /^\d+$/.test(stem)) {
    return `${category.singular} ${seq}`;
  }
  return stem;
}

function parseS3ListXml(xmlText, prefix) {
  const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
  if (doc.querySelector('parsererror')) {
    throw new Error('Invalid XML response from S3');
  }

  const contents = Array.from(doc.getElementsByTagName('Contents'));
  const videos = [];
  const postersByStem = new Map();

  contents.forEach(node => {
    const key = node.getElementsByTagName('Key')[0]?.textContent || '';
    const sizeText = node.getElementsByTagName('Size')[0]?.textContent || '0';
    const lastModified = node.getElementsByTagName('LastModified')[0]?.textContent || '';
    if (!key || key.endsWith('/') || Number(sizeText) === 0) return;

    const stem = key.replace(/\.[^.]+$/, '');
    if (POSTER_FILE_PATTERN.test(key)) {
      const ext = key.split('.').pop().toLowerCase();
      const existing = postersByStem.get(stem);
      if (!existing || POSTER_PRIORITY[ext] < existing.priority) {
        postersByStem.set(stem, {
          priority: POSTER_PRIORITY[ext],
          url: `${CLOUDFRONT_BASE_URL}/${encodeS3Key(key)}`,
        });
      }
      return;
    }
    if (!VIDEO_FILE_PATTERN.test(key)) return;

    const relativeName = key.startsWith(prefix) ? key.slice(prefix.length) : key;
    videos.push({
      key,
      stem,
      relativeName,
      url: `${CLOUDFRONT_BASE_URL}/${encodeS3Key(key)}`,
      lastModified,
      posterUrl: null,
    });
  });

  // Attach matching poster images (same stem, image extension).
  videos.forEach(video => {
    video.posterUrl = postersByStem.get(video.stem)?.url || null;
    delete video.stem;
  });

  const isTruncated = doc.getElementsByTagName('IsTruncated')[0]?.textContent === 'true';
  const nextToken = doc.getElementsByTagName('NextContinuationToken')[0]?.textContent || null;

  const posters = {};
  postersByStem.forEach((value, stem) => { posters[stem] = value.url; });
  return { items: videos, posters, isTruncated, nextToken };
}

async function fetchWithTimeout(url, timeoutMs = 10000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    // Default cache mode (not no-store) so the browser/CDN can cache the
    // listing between visits; S3/CloudFront headers decide freshness.
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchS3FolderVideos(prefix) {
  const allItems = [];
  const posterUrlsByStem = new Map();
  let continuationToken = null;

  do {
    const params = new URLSearchParams({ 'list-type': '2', prefix });
    if (continuationToken) params.set('continuation-token', continuationToken);
    const url = `${S3_BUCKET_BASE_URL}/?${params.toString()}`;

    let response;
    try {
      response = await fetchWithTimeout(url);
      if (!response.ok) throw new Error(`S3 list request failed (${response.status})`);
    } catch (err) {
      // One retry for transient network/timeout failures.
      console.warn(`Retrying video list for "${prefix}":`, err);
      response = await fetchWithTimeout(url);
      if (!response.ok) throw new Error(`S3 list request failed (${response.status})`);
    }

    const parsed = parseS3ListXml(await response.text(), prefix);
    Object.entries(parsed.posters || {}).forEach(([stem, url]) => {
      posterUrlsByStem.set(stem, url);
    });
    allItems.push(...parsed.items);
    continuationToken = parsed.isTruncated ? parsed.nextToken : null;
  } while (continuationToken);

  // A poster could appear on a different listing page than its video.
  allItems.forEach(item => {
    if (!item.posterUrl) {
      item.posterUrl = posterUrlsByStem.get(item.key.replace(/\.[^.]+$/, '')) || null;
    }
  });

  return allItems.sort((a, b) =>
    a.relativeName.localeCompare(b.relativeName, undefined, {
      numeric: true,
      sensitivity: 'base',
    })
  );
}

/* Automatic thumbnails: fetch only metadata + first frame (range request,
   videos are faststart) for cards near the viewport. Limit concurrency so
   opening a category does not fire many downloads at once. */
const THUMB_MAX_CONCURRENT = 2;
let thumbActive = 0;
const thumbQueue = [];
function enqueueThumbnail(task) {
  return new Promise(resolve => {
    const run = async () => {
      thumbActive += 1;
      try { await task(); } catch (_) { /* placeholder remains */ }
      thumbActive -= 1;
      resolve();
      const next = thumbQueue.shift();
      if (next) next();
    };
    if (thumbActive < THUMB_MAX_CONCURRENT) run();
    else thumbQueue.push(run);
  });
}
function shouldSkipAutoThumbnail() {
  const conn = navigator.connection;
  if (!conn) return false;
  return Boolean(conn.saveData) || /(^|-)2g$/.test(conn.effectiveType || '');
}

function createVideoCard(video, category, index) {
  const seq   = String(index + 1).padStart(2, '0');
  const title = formatVideoTitle(video.key, category, index);
  const year  = video.lastModified ? new Date(video.lastModified).getFullYear() : '';
  const metaText = year && !Number.isNaN(year)
    ? `#${seq} · ${category.subtitle} · ${year}`
    : `#${seq} · ${category.subtitle}`;

  const card = document.createElement('div');
  card.className = 'work-card';
  card.tabIndex  = 0;
  card.setAttribute('role', 'button');
  card.setAttribute('aria-label', `Play ${title}`);
  card.dataset.video = video.url;
  card.dataset.title = title;

  const thumb = document.createElement('div');
  thumb.className = 'work-card__thumb';

  const badge = document.createElement('span');
  badge.className = 'work-card__index';
  badge.textContent = seq;
  thumb.appendChild(badge);

  /* Thumbnail image: a poster JPG in S3 (same key, image extension) is an
     optional override. Without one, an automatic first-frame thumbnail is
     captured from the video itself (see loadAutoThumbnail below) — no
     manual thumbnails needed. Never use the MP4 URL as an <img>/poster. */
  const thumbImg = document.createElement('img');
  thumbImg.className = 'work-card__thumb-img';
  thumbImg.alt = '';
  thumbImg.width = 1280;
  thumbImg.height = 800;
  thumbImg.loading = 'lazy';
  thumbImg.decoding = 'async';
  if (video.posterUrl) thumbImg.dataset.src = video.posterUrl;
  thumbImg.addEventListener('load', () => {
    thumbImg.classList.add('is-loaded');
    thumb.classList.add('has-media');
  });
  thumbImg.addEventListener('error', () => {
    // Poster failed: fall back to the automatic frame thumbnail.
    thumbImg.removeAttribute('src');
    thumbImg.classList.remove('is-loaded');
    if (!thumb.querySelector('video')?.hasAttribute('src')) {
      thumb.classList.remove('has-media');
    }
    loadAutoThumbnail();
  });
  thumb.appendChild(thumbImg);

  /* Preview video: preload="none" until the card nears the viewport
     (automatic thumbnail) or the user hovers (desktop preview). */
  const preview = document.createElement('video');
  preview.className   = 'work-card__preview';
  preview.muted       = true;
  preview.loop        = true;
  preview.playsInline = true;
  preview.preload     = 'none';
  preview.dataset.src = video.url;
  if (video.posterUrl) preview.dataset.poster = video.posterUrl;
  else preview.dataset.autoThumb = '1';
  thumb.appendChild(preview);

  /* --- Automatic first-frame thumbnail ---
     Sets preload="metadata" + src "...#t=0.5": with faststart MP4s the
     browser range-requests the moov box (tens of KB) plus the first
     frame/GOP, then displays that frame. We then try to capture the frame
     to a canvas image so the video stream can be fully released. Canvas
     capture needs CORS (Access-Control-Allow-Origin) on the video;
     CloudFront currently does not send it, so capture throws (tainted
     canvas) and we keep the paused metadata frame visible instead —
     preload="metadata" + paused means no continued streaming. */
  let thumbState = video.posterUrl ? 'poster' : 'idle'; // idle|loading|captured|frame|failed|poster
  function loadAutoThumbnail() {
    if (thumbState !== 'idle' || shouldSkipAutoThumbnail()) return;
    if (!document.contains(card)) return;
    thumbState = 'loading';
    enqueueThumbnail(() => new Promise(resolve => {
      if (!document.contains(card)) { thumbState = 'idle'; resolve(); return; }
      let settled = false;
      const finish = state => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        preview.removeEventListener('loadeddata', onFrame);
        preview.removeEventListener('seeked', onFrame);
        preview.removeEventListener('error', onError);
        thumbState = state;
        resolve();
      };
      const onError = () => {
        preview.removeAttribute('src');
        preview.load();
        thumb.classList.remove('has-media');
        finish('failed'); // gradient placeholder + play button remain
      };
      const onFrame = () => {
        if (preview.readyState < 2 || !preview.videoWidth) return;
        // loadeddata can fire at t=0 before the #t=0.5 seek completes.
        if (preview.currentTime < 0.4 && preview.duration > 1 && !preview.seeking) {
          try { preview.currentTime = 0.5; } catch (_) {}
          return; // wait for 'seeked'
        }
        if (preview.seeking) return;
        preview.pause();
        thumb.classList.add('has-media');
        // Try canvas capture so the stream can be released completely.
        try {
          const scale = Math.min(1, 640 / preview.videoWidth);
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(preview.videoWidth * scale);
          canvas.height = Math.round(preview.videoHeight * scale);
          canvas.getContext('2d').drawImage(preview, 0, 0, canvas.width, canvas.height);
          thumbImg.src = canvas.toDataURL('image/jpeg', 0.72); // throws if tainted
          preview.removeAttribute('src');
          preview.load();
          finish('captured');
        } catch (_) {
          finish('frame'); // keep paused first frame as the thumbnail
        }
      };
      const timer = setTimeout(() => {
        if (preview.readyState >= 2 && preview.videoWidth) {
          preview.pause();
          thumb.classList.add('has-media');
          finish('frame');
        } else onError();
      }, 15000);
      preview.addEventListener('loadeddata', onFrame);
      preview.addEventListener('seeked', onFrame);
      preview.addEventListener('error', onError);
      preview.preload = 'metadata';
      preview.src = `${video.url}#t=0.5`;
      preview.load();
    }));
  }
  card.__loadAutoThumbnail = loadAutoThumbnail;

  const overlay = document.createElement('div');
  overlay.className = 'work-card__overlay';
  overlay.innerHTML = `
    <div class="work-card__play">
      <svg viewBox="0 0 24 24" fill="white" width="40" height="40"><path d="M8 5v14l11-7z"/></svg>
    </div>
    <p class="work-card__label"></p>
  `;
  overlay.querySelector('.work-card__label').textContent = category.title;
  thumb.appendChild(overlay);

  const info    = document.createElement('div');
  info.className = 'work-card__info';
  const heading  = document.createElement('h3');
  heading.textContent = title;
  const sub = document.createElement('span');
  sub.textContent = metaText;
  info.append(heading, sub);

  card.append(thumb, info);

  /* Hover preview: desktop fine-pointer only (no hover on touch). */
  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  let releaseTimer = null;

  function releasePreview() {
    preview.pause();
    card.classList.remove('is-previewing');
    if (thumbState === 'frame') {
      // The paused video frame IS the thumbnail: keep src, seek back to it.
      // preload="metadata" + paused stops continued streaming.
      preview.preload = 'metadata';
      try { preview.currentTime = 0.5; } catch (_) {}
      return;
    }
    if (preview.hasAttribute('src')) {
      preview.removeAttribute('src');
      preview.load(); // abort continued downloading of a huge file
    }
  }
  card.__releasePreview = releasePreview;

  if (canHover && !prefersReducedMotion) {
    card.addEventListener('mouseenter', () => {
      clearTimeout(releaseTimer);
      // Single-preview rule: stop every other card first.
      document.querySelectorAll('.work-card.is-previewing').forEach(other => {
        if (other !== card && other.__releasePreview) other.__releasePreview();
      });
      preview.preload = 'auto';
      if (!preview.src && preview.dataset.src) preview.src = preview.dataset.src;
      card.classList.add('is-previewing');
      try { preview.currentTime = 0; } catch (_) {}
      preview.play().catch(() => {});
    });

    card.addEventListener('mouseleave', () => {
      preview.pause();
      card.classList.remove('is-previewing');
      // Release shortly after leaving so a brief re-hover is instant,
      // but the browser stops streaming a multi-hundred-MB file.
      clearTimeout(releaseTimer);
      releaseTimer = setTimeout(releasePreview, 1500);
    });
  }

  return card;
}

/* ----------------------------------------------------------
   VIDEO LAZY LOAD — IntersectionObserver (300px ahead)
   Poster JPG if one exists in S3; otherwise an automatic
   first-frame thumbnail (metadata + first GOP via range
   request, concurrency-limited, skipped on Save-Data/2G).
   Full streaming still starts only on hover/click.
   ---------------------------------------------------------- */
function initVideoLazyLoad(root = document) {
  const thumbImgs = root.querySelectorAll('img.work-card__thumb-img[data-src]');
  const videos    = root.querySelectorAll(
    'video.work-card__preview[data-poster], video.work-card__preview[data-auto-thumb]');
  if (!thumbImgs.length && !videos.length) return;

  function loadEl(el) {
    if (el.tagName === 'IMG') {
      if (!el.src && el.dataset.src) el.src = el.dataset.src;
    } else if (el.dataset.poster) {
      if (!el.poster) el.poster = el.dataset.poster;
    } else {
      el.closest('.work-card')?.__loadAutoThumbnail?.();
    }
  }

  if (!('IntersectionObserver' in window)) {
    thumbImgs.forEach(loadEl);
    videos.forEach(loadEl);
    return;
  }

  const mediaObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      loadEl(entry.target);
      mediaObserver.unobserve(entry.target);
    });
  }, { rootMargin: '300px 0px', threshold: 0 });

  thumbImgs.forEach(img => mediaObserver.observe(img));
  videos.forEach(v     => mediaObserver.observe(v));
}

async function initWorksFromS3() {
  const boxesContainer = document.getElementById('videoCategoryBoxes');
  const panel = document.getElementById('videoShowcasePanel');
  const panelNum = document.getElementById('showcaseNum');
  const panelTitle = document.getElementById('showcaseTitle');
  const panelCount = document.getElementById('showcaseCount');
  const panelBody = document.getElementById('videoShowcaseBody');
  const closeBtn = document.getElementById('showcaseClose');
  if (!boxesContainer || !panel || !panelBody) return;

  const stateById = new Map(
    PORTFOLIO_CATEGORIES.map(cat => [cat.id, { status: 'loading', videos: [], error: null }])
  );
  let activeCategoryId = null;

  function renderCategoryBoxes() {
    boxesContainer.innerHTML = '';

    PORTFOLIO_CATEGORIES.forEach((category, idx) => {
      const seq = String(idx + 1).padStart(2, '0');
      const state = stateById.get(category.id);
      const isActive = activeCategoryId === category.id;

      let badgeText = 'Loading...';
      if (state.status === 'fulfilled') {
        const n = state.videos.length;
        badgeText = `${n} ${n === 1 ? 'Video' : 'Videos'}`;
      } else if (state.status === 'rejected') {
        badgeText = 'Unavailable';
      }

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `category-box${isActive ? ' is-active' : ''}`;
      btn.setAttribute('aria-expanded', String(isActive));
      btn.setAttribute('aria-controls', 'videoShowcasePanel');
      btn.innerHTML = `
        <div class="category-box__top">
          <span class="category-box__num">${seq}</span>
          <span class="category-box__badge"></span>
        </div>
        <div class="category-box__body">
          <h3 class="category-box__title"></h3>
          <p class="category-box__desc"></p>
          <span class="category-box__cta">${isActive ? 'Viewing Videos ↑' : 'View Videos →'}</span>
        </div>
      `;
      btn.querySelector('.category-box__badge').textContent = badgeText;
      btn.querySelector('.category-box__title').textContent = category.title;
      btn.querySelector('.category-box__desc').textContent = category.description;

      btn.addEventListener('click', () => {
        if (activeCategoryId === category.id) {
          closePanel();
        } else {
          openCategory(category.id, true);
        }
      });

      boxesContainer.appendChild(btn);
    });
  }

  function closePanel() {
    if (window.__releaseAllPreviews) window.__releaseAllPreviews();
    activeCategoryId = null;
    panel.hidden = true;
    panelBody.innerHTML = '';
    renderCategoryBoxes();
    if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
  }

  function openCategory(categoryId, shouldScroll = false) {
    const idx = PORTFOLIO_CATEGORIES.findIndex(c => c.id === categoryId);
    if (idx === -1) return;

    activeCategoryId = categoryId;
    const category = PORTFOLIO_CATEGORIES[idx];
    const state = stateById.get(categoryId);

    if (window.__releaseAllPreviews) window.__releaseAllPreviews();
    panelNum.textContent = String(idx + 1).padStart(2, '0');
    panelTitle.textContent = category.title;
    panelBody.innerHTML = '';

    if (state.status === 'loading') {
      panelCount.textContent = 'Loading videos...';
      panelBody.innerHTML = `
        <div class="works__loading">
          <span class="works__spinner" aria-hidden="true"></span>
          <span>Loading ${category.title}...</span>
        </div>
      `;
    } else if (state.status === 'fulfilled') {
      const videos = state.videos;
      panelCount.textContent = `${videos.length} ${videos.length === 1 ? 'Video' : 'Videos'} · Sequential Order`;
      if (videos.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'works__empty';
        empty.textContent = `No videos uploaded in ${category.title} yet.`;
        panelBody.appendChild(empty);
      } else {
        const grid = document.createElement('div');
        grid.className = 'works__grid';
        videos.forEach((video, videoIdx) => {
          grid.appendChild(createVideoCard(video, category, videoIdx));
        });
        panelBody.appendChild(grid);
        initVideoLazyLoad(panelBody);
      }
    } else {
      panelCount.textContent = 'Could not load videos';
      const errorBox = document.createElement('div');
      errorBox.className = 'works__empty works__empty--error';
      errorBox.innerHTML = `
        <span>Videos could not be loaded right now.</span>
        <small>Please check your connection and refresh the page.</small>
      `;
      console.error(`Failed to load ${category.title}:`, state.error);
      panelBody.appendChild(errorBox);
    }

    panel.hidden = false;
    renderCategoryBoxes();
    if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
    if (shouldScroll) {
      panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', closePanel);
  }

  renderCategoryBoxes();

  const results = await Promise.allSettled(
    PORTFOLIO_CATEGORIES.map(category => fetchS3FolderVideos(category.prefix))
  );

  PORTFOLIO_CATEGORIES.forEach((category, idx) => {
    const res = results[idx];
    if (res.status === 'fulfilled') {
      stateById.set(category.id, { status: 'fulfilled', videos: res.value, error: null });
    } else {
      stateById.set(category.id, { status: 'rejected', videos: [], error: res.reason });
    }
  });

  renderCategoryBoxes();
  if (activeCategoryId) {
    openCategory(activeCategoryId, false);
  }
}

/* ----------------------------------------------------------
   INIT ALL
   ---------------------------------------------------------- */
document.addEventListener('DOMContentLoaded', () => {
  // Wait a tick for GSAP to be loaded (from CDN in <head>)
  requestAnimationFrame(() => {
    if (!prefersReducedMotion && typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
      gsap.registerPlugin(ScrollTrigger);
      initParallax();
      initSectionAnimations();
    }
    initNav();
    initModal();
    initLightbox();
    initPostersShowcase();
    initCursorGlow();
    initHamburger();
    initWorksFromS3();
  });
});
