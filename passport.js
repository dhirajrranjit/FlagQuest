/* ==========================================================================
   FLAG QUEST — Passport Screen
   Grid of all collectable countries across all continents. Collected ones
   show their flag in full color with a glow; uncollected appear as locked
   silhouettes. New stamps animate in via the .animate-unlock keyframe.

   Reads gameState.collectedStamps (set by quiz.js on correct answers).
   Auto-renders when its screen becomes visible.
   ========================================================================== */

(function () {
  'use strict';

  /* ------------------------------------------------------------------
     1. STYLES
     ------------------------------------------------------------------
     Soft gold/blue palette per prompt #3 — feels like an actual passport
     book. Mobile-first grid that auto-fills based on viewport width.
     ------------------------------------------------------------------ */

  const STYLES = `
    .passport-content {
      padding-bottom: var(--space-8);
    }

    /* ---------- Header ---------- */
    .passport-header {
      text-align: center;
      padding: var(--space-4) 0 var(--space-6);
    }

    .passport-title {
      font-size: var(--font-size-2xl);
      color: var(--color-text);
      margin-bottom: var(--space-2);
      /* Subtle gold gradient on the title — passport-book feel */
      background: linear-gradient(135deg, #C9A227 0%, #FFD93D 50%, #C9A227 100%);
      -webkit-background-clip: text;
      background-clip: text;
      -webkit-text-fill-color: transparent;
    }

    .passport-subtitle {
      font-size: var(--font-size-sm);
      color: var(--color-text-soft);
      margin-bottom: var(--space-4);
    }

    /* Progress bar */
    .passport-progress-track {
      height: 18px;
      background: var(--color-bg-locked);
      border-radius: var(--radius-pill);
      overflow: hidden;
      max-width: 320px;
      margin: 0 auto;
      position: relative;
      box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.08);
    }
    .passport-progress-fill {
      height: 100%;
      background: linear-gradient(90deg, #FFD93D 0%, #FFC800 100%);
      border-radius: var(--radius-pill);
      box-shadow: inset 0 -3px 0 rgba(0, 0, 0, 0.08),
                  inset 0 2px 0 rgba(255, 255, 255, 0.4);
      transition: width var(--duration-slow) var(--ease-out);
    }
    .passport-progress-text {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-black);
      color: var(--color-text);
      /* Text shadow keeps it readable over both filled and unfilled bar */
      text-shadow: 0 1px 0 rgba(255, 255, 255, 0.6);
    }

    /* ---------- Continent Sections ---------- */
    .passport-section {
      margin-bottom: var(--space-6);
    }
    .passport-section-header {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      padding: 0 var(--space-2);
      margin-bottom: var(--space-3);
    }
    .passport-section-emoji { font-size: 22px; }
    .passport-section-title {
      font-size: var(--font-size-md);
      font-weight: var(--font-weight-black);
      color: var(--color-text);
      flex: 1;
    }
    .passport-section-count {
      font-size: var(--font-size-sm);
      color: var(--color-text-soft);
      font-weight: var(--font-weight-bold);
    }

    /* ---------- Stamp Grid ---------- */
    .passport-grid {
      display: grid;
      /* auto-fill at 88px = comfortable thumb-tap target. Larger screens
         get more columns automatically without media queries. */
      grid-template-columns: repeat(auto-fill, minmax(88px, 1fr));
      gap: var(--space-3);
      padding: 0 var(--space-2);
    }

    .stamp {
      background: var(--color-bg-soft);
      border-radius: var(--radius-lg);
      padding: var(--space-3) var(--space-2);
      box-shadow: var(--shadow-card);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-1);
      position: relative;
      cursor: default;
      transition: transform var(--duration-fast) var(--ease-bounce);
    }
    .stamp:active { transform: scale(0.96); }

    .stamp-flag-wrap {
      width: 56px;
      height: 38px;
      border-radius: var(--radius-sm);
      overflow: hidden;
      box-shadow: 0 0 0 1px var(--color-border),
                  0 2px 4px rgba(0, 0, 0, 0.08);
      background: var(--color-bg-locked);
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .stamp-flag {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .stamp-name {
      font-size: 11px;
      font-weight: var(--font-weight-bold);
      color: var(--color-text);
      text-align: center;
      line-height: 1.2;
      /* Truncate long names like "Papua New Guinea" gracefully */
      width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    /* ---------- Collected (gold glow) ---------- */
    .stamp--collected {
      background: linear-gradient(180deg, #FFFBEB 0%, #FFF4D1 100%);
      /* Gold glow effect — the collectible "shine" */
      box-shadow: 0 0 0 2px rgba(255, 200, 0, 0.4),
                  0 4px 12px rgba(255, 200, 0, 0.25);
    }
    .stamp--collected .stamp-name {
      color: var(--color-gold-dark);
      font-weight: var(--font-weight-black);
    }
    /* Tiny ⭐ corner badge — Duolingo signature collectible touch */
    .stamp--collected::after {
      content: '⭐';
      position: absolute;
      top: -6px;
      right: -6px;
      font-size: 16px;
      filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.2));
    }

    /* ---------- Locked (silhouette) ---------- */
    .stamp--locked .stamp-flag-wrap {
      background: var(--color-bg-locked);
    }
    .stamp--locked .stamp-flag {
      /* Grayscale + dark = silhouette feel without separate art */
      filter: grayscale(1) brightness(0.4) opacity(0.5);
    }
    .stamp--locked .stamp-name {
      color: var(--color-text-muted);
    }
    .stamp--locked::after {
      content: '🔒';
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -85%);
      font-size: 20px;
      pointer-events: none;
      filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.3));
    }

    /* ---------- Empty State ---------- */
    .passport-empty {
      text-align: center;
      padding: var(--space-10) var(--space-4);
      color: var(--color-text-soft);
    }
    .passport-empty-emoji {
      font-size: 64px;
      margin-bottom: var(--space-4);
      animation: bounce 1500ms ease-in-out infinite;
    }
  `;


  /* ------------------------------------------------------------------
     2. RENDER HELPERS
     ------------------------------------------------------------------ */

  // The continent map mirrors home.js's LEVELS — duplicated rather than
  // imported to keep this file independent. If you ever need a third
  // place that uses this list, factor it into a shared continents.js.
  const CONTINENTS = [
    { id: 'africa',        name: 'Africa',        emoji: '🦁' },
    { id: 'europe',        name: 'Europe',        emoji: '🏰' },
    { id: 'asia',          name: 'Asia',          emoji: '🐼' },
    { id: 'north-america', name: 'North America', emoji: '🦅' },
    { id: 'south-america', name: 'South America', emoji: '🦜' },
    { id: 'oceania',       name: 'Oceania',       emoji: '🦘' },
    { id: 'antarctica',    name: 'Antarctica',    emoji: '🐧' }
  ];

  function renderStamp(country, isCollected, isNewlyUnlocked) {
    // .animate-unlock is fired ONLY on stamps newly added since last render.
    // Otherwise every stamp would re-animate every time the screen is shown.
    const newClass = isNewlyUnlocked ? 'animate-unlock' : '';
    const stateClass = isCollected ? 'stamp--collected' : 'stamp--locked';

    return `
      <div class="stamp ${stateClass} ${newClass}" data-code="${country.code}">
        <div class="stamp-flag-wrap">
          <img
            class="stamp-flag"
            src="${QuizData.flagUrl(country.code, 'w160')}"
            alt="${country.name} flag"
            draggable="false"
            loading="lazy"
          />
        </div>
        <span class="stamp-name">${country.name}</span>
      </div>
    `;
  }

  function renderSection(continent, newlyUnlockedCodes) {
    const countries = QuizData.getCountries(continent.id);
    if (countries.length === 0) return '';

    const collectedSet = new Set(Game.gameState.collectedStamps);
    const collectedInSection = countries.filter(c => collectedSet.has(c.code)).length;

    const stamps = countries
      .map(c => renderStamp(c, collectedSet.has(c.code), newlyUnlockedCodes.has(c.code)))
      .join('');

    return `
      <section class="passport-section">
        <header class="passport-section-header">
          <span class="passport-section-emoji">${continent.emoji}</span>
          <h2 class="passport-section-title">${continent.name}</h2>
          <span class="passport-section-count">${collectedInSection}/${countries.length}</span>
        </header>
        <div class="passport-grid">${stamps}</div>
      </section>
    `;
  }


  /* ------------------------------------------------------------------
     3. NEWLY-UNLOCKED TRACKING
     ------------------------------------------------------------------
     We diff the stamps against what we'd seen on last render so only
     freshly-collected stamps animate in. Stored in module scope (not
     gameState) — this is presentation state, not durable progress.
     ------------------------------------------------------------------ */

  let lastSeenStamps = new Set();

  function getNewlyUnlocked() {
    const current = new Set(Game.gameState.collectedStamps);
    const newOnes = new Set(
      [...current].filter(code => !lastSeenStamps.has(code))
    );
    lastSeenStamps = current;
    return newOnes;
  }


  /* ------------------------------------------------------------------
     4. MAIN RENDER
     ------------------------------------------------------------------ */

  function render() {
    const screen = document.getElementById('passport-screen');
    if (!screen) return;

    const collected = Game.gameState.collectedStamps.length;
    // Total = sum of all continent country counts.
    const total = CONTINENTS.reduce(
      (sum, c) => sum + QuizData.getCountries(c.id).length, 0
    );
    const percent = total === 0 ? 0 : Math.round((collected / total) * 100);

    const newCodes = getNewlyUnlocked();

    // Empty state for brand-new players — much friendlier than a
    // grid of locked silhouettes when they first tap Passport.
    const hasAny = collected > 0;

    const sections = hasAny
      ? CONTINENTS.map(c => renderSection(c, newCodes)).join('')
      : `
        <div class="passport-empty">
          <div class="passport-empty-emoji">🛂</div>
          <h2>Your passport is empty!</h2>
          <p style="margin-top: var(--space-2);">
            Play quizzes to collect flag stamps from around the world.
          </p>
        </div>
      `;

    screen.innerHTML = `
      <style>${STYLES}</style>
      <div class="passport-content">
        <header class="passport-header">
          <h1 class="passport-title">My Passport</h1>
          <p class="passport-subtitle">Collect flags from every country!</p>
          <div class="passport-progress-track">
            <div class="passport-progress-fill" style="width: ${percent}%"></div>
            <span class="passport-progress-text">${collected} / ${total} countries</span>
          </div>
        </header>
        ${sections}
      </div>
    `;
  }


  /* ------------------------------------------------------------------
     5. AUTO-RENDER ON VISIBILITY
     ------------------------------------------------------------------
     Same MutationObserver pattern as quiz.js — when the passport screen
     becomes visible, re-render so it picks up freshly-earned stamps.
     ------------------------------------------------------------------ */

  function init() {
    const screen = document.getElementById('passport-screen');
    if (!screen) return;

    // Initialize lastSeenStamps to the current set BEFORE the first render,
    // so existing stamps don't all animate in on app boot. Only stamps
    // earned during this session should sparkle.
    lastSeenStamps = new Set(Game.gameState.collectedStamps);

    const observer = new MutationObserver(() => {
      if (!screen.classList.contains('hidden')) render();
    });
    observer.observe(screen, { attributes: true, attributeFilter: ['class'] });

    // Render once on init in case passport-screen is the starting view
    render();
  }

  window.PassportScreen = { render };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
