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

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    renderNoise();
  }

  function renderNoise() {
    const w = canvas.width;
    const h = canvas.height;
    const imageData = ctx.createImageData(w, h);
    const data = imageData.data;
    for (let i = 0; i < data.length; i += 4) {
      const v = Math.random() * 255 | 0;
      data[i] = data[i + 1] = data[i + 2] = v;
      data[i + 3] = 255;
    }
    ctx.putImageData(imageData, 0, 0);
  }

  resize();
  window.addEventListener('resize', resize);
}());

/* ----------------------------------------------------------
   2. GSAP HERO ENTRANCE ANIMATION
   ---------------------------------------------------------- */
// With deferred scripts, 'load' may already have fired; handle both cases.
function runHeroAnimation() {
  gsap.registerPlugin(ScrollTrigger);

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

  /* ── loader visibility ── */
  function setLoader(visible) {
    if (modalLoader) modalLoader.hidden = !visible;
  }

  /* ── pause & fully release every preview video in the DOM ──
     Prevents multiple simultaneous network streams.             */
  function releaseAllPreviews() {
    document.querySelectorAll('video.work-card__preview').forEach(v => {
      v.pause();
      v.removeAttribute('src');
      v.load();                     // abort any pending request
    });
    /* also clear the active-hover card state */
    document.querySelectorAll('.work-card.is-previewing').forEach(c => {
      c.classList.remove('is-previewing');
    });
  }

  videoPlayer.addEventListener('loadstart', () => setLoader(true));
  videoPlayer.addEventListener('waiting',   () => setLoader(true));
  videoPlayer.addEventListener('canplay',   () => setLoader(false));
  videoPlayer.addEventListener('playing',   () => setLoader(false));
  videoPlayer.addEventListener('error',     () => setLoader(false));

  function openModal(videoSrc, title) {
    releaseAllPreviews();           // stop every preview first
    setLoader(true);

    /* preload="none" on the player — only load when src is set here */
    videoPlayer.preload = 'none';
    videoPlayer.src = videoSrc;
    videoPlayer.currentTime = 0;
    modalTitle.textContent = title || '';
    modal.classList.add('is-open');
    document.body.style.overflow = 'hidden';

    videoPlayer.play().then(() => {
      if (videoPlayer.requestFullscreen)            videoPlayer.requestFullscreen();
      else if (videoPlayer.webkitRequestFullscreen) videoPlayer.webkitRequestFullscreen();
      else if (videoPlayer.webkitEnterFullscreen)   videoPlayer.webkitEnterFullscreen();
      else if (videoPlayer.msRequestFullscreen)     videoPlayer.msRequestFullscreen();
    }).catch(() => {});
  }

  /* Exit fullscreen → close modal */
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && modal.classList.contains('is-open')) closeModal();
  });
  document.addEventListener('webkitfullscreenchange', () => {
    if (!document.webkitFullscreenElement && modal.classList.contains('is-open')) closeModal();
  });

  function closeModal() {
    modal.classList.remove('is-open');
    document.body.style.overflow = '';
    setLoader(false);
    videoPlayer.pause();
    setTimeout(() => {
      videoPlayer.removeAttribute('src');
      videoPlayer.load();
    }, 350);
  }

  /* ── Event delegation on the showcase body (dynamic cards) ── */
  const worksContainer = document.getElementById('videoShowcaseBody');
  if (worksContainer) {
    worksContainer.addEventListener('click', e => {
      const card = e.target.closest('.work-card');
      if (!card) return;
      const videoSrc = card.dataset.video;
      const title    = card.dataset.title;
      if (videoSrc) openModal(videoSrc, title);
    });

    worksContainer.addEventListener('keydown', e => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const card = e.target.closest('.work-card');
      if (!card) return;
      e.preventDefault();
      const videoSrc = card.dataset.video;
      const title    = card.dataset.title;
      if (videoSrc) openModal(videoSrc, title);
    });
  }

  modalClose.addEventListener('click', closeModal);
  modalBackdrop.addEventListener('click', closeModal);

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) closeModal();
    if (e.key === ' '      && modal.classList.contains('is-open')) {
      e.preventDefault();
      videoPlayer.paused ? videoPlayer.play() : videoPlayer.pause();
    }
  });
}

/* ----------------------------------------------------------
   7. CURSOR GLOW (DESKTOP)
   ---------------------------------------------------------- */
function initCursorGlow() {
  if (window.matchMedia('(pointer: coarse)').matches) return; // skip touch devices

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

  function openLightbox(src, alt) {
    lightboxImg.src = src;
    lightboxImg.alt = alt || '';
    lightbox.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    lightbox.classList.remove('is-open');
    document.body.style.overflow = '';
    setTimeout(() => { lightboxImg.src = ''; }, 350);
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
  const items = [];

  contents.forEach(node => {
    const key = node.getElementsByTagName('Key')[0]?.textContent || '';
    const sizeText = node.getElementsByTagName('Size')[0]?.textContent || '0';
    const lastModified = node.getElementsByTagName('LastModified')[0]?.textContent || '';

    if (!key || key.endsWith('/') || Number(sizeText) === 0 || !VIDEO_FILE_PATTERN.test(key)) {
      return;
    }

    const relativeName = key.startsWith(prefix) ? key.slice(prefix.length) : key;
    items.push({
      key,
      relativeName,
      url: `${CLOUDFRONT_BASE_URL}/${encodeS3Key(key)}`,
      lastModified,
    });
  });

  const isTruncated = doc.getElementsByTagName('IsTruncated')[0]?.textContent === 'true';
  const nextToken = doc.getElementsByTagName('NextContinuationToken')[0]?.textContent || null;

  return { items, isTruncated, nextToken };
}

async function fetchS3FolderVideos(prefix) {
  const allItems = [];
  let continuationToken = null;

  do {
    const params = new URLSearchParams({
      'list-type': '2',
      prefix,
    });
    if (continuationToken) {
      params.set('continuation-token', continuationToken);
    }

    const response = await fetch(`${S3_BUCKET_BASE_URL}/?${params.toString()}`, {
      cache: 'no-store',
    });

    if (!response.ok) {
      throw new Error(`S3 list request failed (${response.status})`);
    }

    const xmlText = await response.text();
    const parsed = parseS3ListXml(xmlText, prefix);
    allItems.push(...parsed.items);
    continuationToken = parsed.isTruncated ? parsed.nextToken : null;
  } while (continuationToken);

  return allItems.sort((a, b) =>
    a.relativeName.localeCompare(b.relativeName, undefined, {
      numeric: true,
      sensitivity: 'base',
    })
  );
}

function createVideoCard(video, category, index) {
  const seq   = String(index + 1).padStart(2, '0');
  const title = formatVideoTitle(video.key, category, index);
  const year  = video.lastModified ? new Date(video.lastModified).getFullYear() : '';
  const metaText = year && !Number.isNaN(year)
    ? `#${seq} · ${category.subtitle} · ${year}`
    : `#${seq} · ${category.subtitle}`;

  /* ── card wrapper ── */
  const card = document.createElement('div');
  card.className = 'work-card';
  card.tabIndex  = 0;
  card.setAttribute('role', 'button');
  card.setAttribute('aria-label', `Play ${title}`);
  card.dataset.video = video.url;
  card.dataset.title = title;

  /* ── thumb shell ── */
  const thumb = document.createElement('div');
  thumb.className = 'work-card__thumb';

  /* sequence badge */
  const badge = document.createElement('span');
  badge.className = 'work-card__index';
  badge.textContent = seq;

  /* ── thumbnail image (shown before video loads, lazy) ──
     Appending #t=0.1 to the CloudFront URL lets mobile Safari
     fetch the first frame as a poster; for other browsers we
     fall back to a gradient placeholder until hover.           */
  const thumbImg = document.createElement('img');
  thumbImg.className    = 'work-card__thumb-img';
  thumbImg.alt          = '';
  thumbImg.loading      = 'lazy';
  thumbImg.decoding     = 'async';
  thumbImg.dataset.src  = `${video.url}#t=0.1`; // used for poster attr via IntersectionObserver
  /* Gradient placeholder colour while image is off-screen */
  thumbImg.style.cssText = 'opacity:0;transition:opacity 0.4s ease;';
  thumbImg.addEventListener('load', () => {
    thumbImg.classList.add('is-loaded');
    thumb.classList.add('has-media');
  });
  thumbImg.addEventListener('error', () => {
    /* On error (e.g. CORS / no image track) hide the broken img */
    thumbImg.style.display = 'none';
  });

  /* ── actual preview video — preload="none", src set only on hover ── */
  const preview = document.createElement('video');
  preview.className   = 'work-card__preview';
  preview.muted       = true;
  preview.loop        = true;
  preview.playsInline = true;
  preview.preload     = 'none';          // ← zero bytes until user interacts
  /* poster frame: same first-frame URL; browsers will fetch only the
     image portion which is negligible vs. loading the full video     */
  preview.dataset.src = video.url;       // real src set on hover via IntersectionObserver

  /* ── overlay (play button + label) ── */
  const overlay = document.createElement('div');
  overlay.className = 'work-card__overlay';
  overlay.innerHTML = `
    <div class="work-card__play">
      <svg viewBox="0 0 24 24" fill="white" width="40" height="40"><path d="M8 5v14l11-7z"/></svg>
    </div>
    <p class="work-card__label"></p>
  `;
  overlay.querySelector('.work-card__label').textContent = category.title;

  thumb.append(badge, thumbImg, preview, overlay);

  /* ── info row ── */
  const info    = document.createElement('div');
  info.className = 'work-card__info';
  const heading  = document.createElement('h3');
  heading.textContent = title;
  const sub = document.createElement('span');
  sub.textContent = metaText;
  info.append(heading, sub);

  card.append(thumb, info);

  /* ── Hover: play silent preview (loads src on first hover only) ── */
  card.addEventListener('mouseenter', () => {
    /* Stop any other previewing card first (single-video rule) */
    document.querySelectorAll('.work-card.is-previewing').forEach(other => {
      if (other === card) return;
      const otherVid = other.querySelector('.work-card__preview');
      if (otherVid) {
        otherVid.pause();
        otherVid.removeAttribute('src');
        otherVid.load();
      }
      other.classList.remove('is-previewing');
    });

    /* Assign src lazily on first hover if not already set */
    if (!preview.src && preview.dataset.src) {
      preview.src = preview.dataset.src;
    }
    card.classList.add('is-previewing');
    preview.currentTime = 0;
    preview.play().catch(() => {});
  });

  card.addEventListener('mouseleave', () => {
    preview.pause();
    preview.currentTime = 0;
    card.classList.remove('is-previewing');
    /* Keep src so next hover starts instantly — don't free it here */
  });

  return card;
}

/* ----------------------------------------------------------
   VIDEO LAZY LOAD — IntersectionObserver
   Two jobs:
   1. Set <img.work-card__thumb-img> src so the thumbnail appears
      when the card approaches the viewport.
   2. Set <video>.poster (first-frame) so a frame shows even
      before the user hovers — zero video bytes downloaded.
   The actual video src is never set here; only on hover/click.
   ---------------------------------------------------------- */
function initVideoLazyLoad(root = document) {
  const thumbImgs = root.querySelectorAll('img.work-card__thumb-img[data-src]');
  const videos    = root.querySelectorAll('video.work-card__preview[data-src]');

  if (!thumbImgs.length && !videos.length) return;

  if (!('IntersectionObserver' in window)) {
    /* Fallback: load everything immediately */
    thumbImgs.forEach(img => { if (!img.src) img.src = img.dataset.src; });
    videos.forEach(v   => { if (!v.poster) v.poster = `${v.dataset.src}#t=0.1`; });
    return;
  }

  /* Single observer handles both thumb images and video poster frames */
  const mediaObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;

      if (el.tagName === 'IMG') {
        /* Thumbnail image */
        if (!el.src && el.dataset.src) {
          el.src = el.dataset.src;
        }
      } else if (el.tagName === 'VIDEO') {
        /* Video poster frame — image request only, no video bytes */
        if (!el.poster && el.dataset.src) {
          el.poster = `${el.dataset.src}#t=0.1`;
          el.closest('.work-card__thumb')?.classList.add('has-media');
        }
      }

      mediaObserver.unobserve(el);
    });
  }, {
    rootMargin: '300px 0px',   // 300px ahead → thumbnail ready before card is visible
    threshold: 0,
  });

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
        badgeText = 'S3 Access Needed';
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

    panelNum.textContent = String(idx + 1).padStart(2, '0');
    panelTitle.textContent = category.title;
    panelBody.innerHTML = '';

    if (state.status === 'loading') {
      panelCount.textContent = 'Fetching from S3...';
      panelBody.innerHTML = `
        <div class="works__loading">
          <span class="works__spinner" aria-hidden="true"></span>
          <span>Loading ${category.title} from S3...</span>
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
      panelCount.textContent = 'S3 Permission / CORS Required';
      const errorBox = document.createElement('div');
      errorBox.className = 'works__empty works__empty--error';
      errorBox.innerHTML = `
        <span>Unable to fetch ${category.title} from S3.</span>
        <small>Enable public s3:ListBucket permission and S3 CORS (GET) on bucket "portfolio-vid" so the browser can list files.</small>
      `;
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
    if (typeof gsap !== 'undefined') {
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
