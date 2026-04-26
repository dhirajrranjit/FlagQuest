/* ==========================================================================
   FLAG QUEST — Level Complete Modal
   Full-screen celebration modal shown after a quiz finishes.
   Slides up over the quiz screen, fires confetti, shows XP gained,
   awards a continent badge if completed, and offers next-level CTA.

   Public API:
     LevelComplete.show({ levelId, correct, total, xpEarned,
                          stampsEarned, continentJustCompleted, nextLevelId })

   This is decoupled from quiz.js — quiz.js calls show() with a results
   bundle. Means we could fire the modal from other contexts later
   (e.g. an achievement screen, or a "replay last result" debug button).
   ========================================================================== */

(function () {
  'use strict';

  /* ------------------------------------------------------------------
     1. CONTINENT METADATA (for badge display)
     ------------------------------------------------------------------ */

  const CONTINENTS = {
    'africa':         { name: 'Africa',        emoji: '🦁', color: '#FF8C42' },
    'europe':         { name: 'Europe',        emoji: '🏰', color: '#1CB0F6' },
    'asia':           { name: 'Asia',          emoji: '🐼', color: '#CE82FF' },
    'north-america':  { name: 'North America', emoji: '🦅', color: '#58CC02' },
    'south-america':  { name: 'South America', emoji: '🦜', color: '#FFC800' },
    'oceania':        { name: 'Oceania',       emoji: '🦘', color: '#FF6B9D' },
    'antarctica':     { name: 'Antarctica',    emoji: '🐧', color: '#7FC8F8' }
  };


  /* ------------------------------------------------------------------
     2. STYLES
     ------------------------------------------------------------------
     Modal floats above EVERYTHING — including the bottom nav. Uses the
     --z-modal layer from style.css. Animated via slideUp (defined globally).
     ------------------------------------------------------------------ */

  const STYLES = `
    .level-complete-overlay {
      position: fixed;
      inset: 0;
      z-index: var(--z-modal);
      background: var(--gradient-celebrate);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: var(--space-6) var(--space-4) calc(var(--space-6) + var(--safe-bottom));
      animation: slideUp var(--duration-slow) var(--ease-bounce);
      overflow-y: auto;
    }

    /* Subtle radial overlay for depth — keeps the eye on the badge */
    .level-complete-overlay::before {
      content: '';
      position: absolute;
      inset: 0;
      background: radial-gradient(circle at 50% 30%,
                                  rgba(255, 255, 255, 0.4) 0%,
                                  rgba(255, 255, 255, 0) 60%);
      pointer-events: none;
    }

    .level-complete-content {
      max-width: var(--max-width-app);
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-5);
      position: relative;
      z-index: 1;
    }

    /* ---------- Mascot (Claude.md: emoji-based feedback) ---------- */
    .lc-mascot {
      font-size: 100px;
      line-height: 1;
      filter: drop-shadow(0 8px 20px rgba(0, 0, 0, 0.2));
      animation: bounce 900ms var(--ease-bounce);
    }

    /* ---------- Headline ---------- */
    .lc-headline {
      font-size: var(--font-size-hero);
      font-weight: var(--font-weight-black);
      color: var(--color-text-inverse);
      text-align: center;
      line-height: 1;
      text-shadow: 0 4px 0 rgba(0, 0, 0, 0.15);
      margin: 0;
    }
    .lc-subline {
      font-size: var(--font-size-md);
      color: var(--color-text-inverse);
      text-align: center;
      opacity: 0.95;
      font-weight: var(--font-weight-bold);
      margin: 0;
    }

    /* ---------- Continent Badge (the BIG moment) ----------
       Only shown when continentJustCompleted is truthy. Uses a layered
       circle with the continent emoji centered — scales in dramatically. */
    .lc-badge {
      width: 180px;
      height: 180px;
      border-radius: var(--radius-full);
      background: var(--color-bg-soft);
      box-shadow: 0 0 0 6px rgba(255, 255, 255, 0.3),
                  0 0 0 12px rgba(255, 255, 255, 0.15),
                  0 12px 32px rgba(0, 0, 0, 0.25);
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
      animation: badgePopIn 700ms var(--ease-bounce) 200ms backwards;
    }
    .lc-badge-emoji {
      font-size: 88px;
      line-height: 1;
      animation: badgeWiggle 2s ease-in-out 900ms infinite;
    }
    .lc-badge-ribbon {
      position: absolute;
      bottom: -16px;
      left: 50%;
      transform: translateX(-50%);
      background: var(--color-gold);
      color: var(--color-text);
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-black);
      padding: var(--space-2) var(--space-4);
      border-radius: var(--radius-pill);
      text-transform: uppercase;
      letter-spacing: 0.08em;
      white-space: nowrap;
      box-shadow: 0 4px 0 var(--color-gold-dark);
    }

    @keyframes badgePopIn {
      0%   { transform: scale(0)    rotate(-180deg); opacity: 0; }
      60%  { transform: scale(1.15) rotate(10deg);   opacity: 1; }
      100% { transform: scale(1)    rotate(0);       opacity: 1; }
    }
    @keyframes badgeWiggle {
      0%, 100% { transform: rotate(0); }
      25%      { transform: rotate(-5deg); }
      75%      { transform: rotate(5deg); }
    }

    /* ---------- Stats Row ---------- */
    .lc-stats {
      display: flex;
      gap: var(--space-3);
      width: 100%;
      max-width: 360px;
    }
    .lc-stat {
      flex: 1;
      background: rgba(255, 255, 255, 0.95);
      border-radius: var(--radius-xl);
      padding: var(--space-4) var(--space-2);
      text-align: center;
      box-shadow: 0 4px 0 rgba(0, 0, 0, 0.08);
      animation: fadeIn 400ms var(--ease-out) 400ms backwards;
    }
    .lc-stat:nth-child(2) { animation-delay: 500ms; }
    .lc-stat:nth-child(3) { animation-delay: 600ms; }

    .lc-stat-value {
      font-size: var(--font-size-xl);
      font-weight: var(--font-weight-black);
      color: var(--color-gold-dark);
      line-height: 1;
    }
    .lc-stat-label {
      font-size: 11px;
      color: var(--color-text-soft);
      font-weight: var(--font-weight-bold);
      text-transform: uppercase;
      letter-spacing: 0.05em;
      margin-top: var(--space-1);
    }

    /* ---------- Stamp Strip (countries earned this round) ---------- */
    .lc-stamp-strip {
      display: flex;
      justify-content: center;
      gap: var(--space-2);
      flex-wrap: wrap;
      max-width: 360px;
      animation: fadeIn 400ms var(--ease-out) 700ms backwards;
    }
    .lc-stamp-mini {
      width: 44px;
      height: 30px;
      border-radius: var(--radius-sm);
      overflow: hidden;
      box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.6),
                  0 4px 8px rgba(0, 0, 0, 0.15);
      animation: stampUnlock 600ms var(--ease-bounce) backwards;
    }
    /* Stagger each stamp's entrance */
    .lc-stamp-mini:nth-child(1) { animation-delay: 800ms; }
    .lc-stamp-mini:nth-child(2) { animation-delay: 900ms; }
    .lc-stamp-mini:nth-child(3) { animation-delay: 1000ms; }
    .lc-stamp-mini:nth-child(4) { animation-delay: 1100ms; }
    .lc-stamp-mini:nth-child(5) { animation-delay: 1200ms; }

    .lc-stamp-mini img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    /* ---------- Buttons ---------- */
    .lc-buttons {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
      width: 100%;
      max-width: 360px;
      margin-top: var(--space-4);
      animation: fadeIn 400ms var(--ease-out) 800ms backwards;
    }

    .lc-button {
      width: 100%;
      padding: var(--space-4) var(--space-6);
      border-radius: var(--radius-xl);
      font-size: var(--font-size-md);
      font-weight: var(--font-weight-black);
      text-transform: uppercase;
      letter-spacing: 0.06em;
      transition: transform var(--duration-fast) var(--ease-bounce);
    }
    .lc-button--primary {
      background: var(--color-bg-soft);
      color: var(--color-success-dark);
      box-shadow: 0 4px 0 rgba(0, 0, 0, 0.15);
    }
    .lc-button--primary:active {
      transform: translateY(4px);
      box-shadow: 0 0 0 rgba(0, 0, 0, 0.15);
    }
    .lc-button--secondary {
      background: rgba(255, 255, 255, 0.2);
      color: var(--color-text-inverse);
      border: 2px solid rgba(255, 255, 255, 0.5);
    }
    .lc-button--secondary:active {
      transform: scale(0.97);
      background: rgba(255, 255, 255, 0.3);
    }
  `;


  /* ------------------------------------------------------------------
     3. CONFETTI (local copy)
     ------------------------------------------------------------------
     Same pattern as quiz.js. Duplicated rather than imported because
     bringing in the whole quiz module just for confetti would create
     a circular dependency. Small enough to live in two places.
     ------------------------------------------------------------------ */

  function fireConfetti(count = 100) {
    const container = document.createElement('div');
    container.className = 'confetti-container';

    const colors = ['c1', 'c2', 'c3', 'c4', 'c5'];
    for (let i = 0; i < count; i++) {
      const piece = document.createElement('div');
      piece.className = `confetti-piece ${colors[i % colors.length]}`;
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.animationDelay = `${Math.random() * 0.6}s`;
      piece.style.animationDuration = `${2.5 + Math.random() * 2}s`;
      if (Math.random() > 0.5) piece.style.borderRadius = '50%';
      container.appendChild(piece);
    }
    document.body.appendChild(container);
    setTimeout(() => container.remove(), 5000);
  }


  /* ------------------------------------------------------------------
     4. BUILD MODAL CONTENT
     ------------------------------------------------------------------ */

  function buildContent(opts) {
    const {
      levelId,
      correct,
      total,
      xpEarned,
      stampsEarned = [],
      continentJustCompleted,
      nextLevelId
    } = opts;

    const continent = CONTINENTS[levelId] || CONTINENTS['africa'];
    const perfect = correct === total;

    // Mascot + headline tier (same scaling as inline complete screen had,
    // tuned a bit warmer for the modal context)
    const mascot   = perfect ? '🎉' : correct >= 3 ? '🌟' : correct >= 1 ? '👍' : '💪';
    const headline = perfect          ? 'PERFECT!'
                  : correct >= 3      ? 'Great Job!'
                  : correct >= 1      ? 'Nice Work!'
                  :                     "Keep Trying!";
    const subline  = perfect
      ? `You aced ${continent.name}!`
      : `${correct} of ${total} correct`;

    // Badge block — only when the player just completed the continent
    // (i.e. answered any correctly on a level they hadn't completed before).
    // This is the "you finished a whole region" milestone, distinct from
    // the per-quiz reward.
    const badgeBlock = continentJustCompleted ? `
      <div class="lc-badge">
        <span class="lc-badge-emoji">${continent.emoji}</span>
        <span class="lc-badge-ribbon">${continent.name} Mastered</span>
      </div>
    ` : '';

    // Stamp strip — mini flags of countries earned this round.
    // Visual reinforcement of "you got these specific things right".
    const stampStrip = stampsEarned.length > 0 ? `
      <div class="lc-stamp-strip" aria-label="Stamps earned this round">
        ${stampsEarned.map(code => `
          <div class="lc-stamp-mini">
            <img src="${QuizData.flagUrl(code, 'w160')}" alt="" draggable="false" />
          </div>
        `).join('')}
      </div>
    ` : '';

    // Primary CTA differs based on whether there's a next level to play
    const primaryCta = nextLevelId
      ? `<button class="lc-button lc-button--primary" data-action="next">
           Next: ${CONTINENTS[nextLevelId]?.name || 'Continue'} →
         </button>`
      : `<button class="lc-button lc-button--primary" data-action="home">
           Continue
         </button>`;

    return `
      <style>${STYLES}</style>
      <div class="level-complete-content">
        <div class="lc-mascot">${mascot}</div>
        <h1 class="lc-headline">${headline}</h1>
        <p class="lc-subline">${subline}</p>

        ${badgeBlock}

        <div class="lc-stats">
          <div class="lc-stat">
            <div class="lc-stat-value">+${xpEarned}</div>
            <div class="lc-stat-label">XP</div>
          </div>
          <div class="lc-stat">
            <div class="lc-stat-value">${correct}/${total}</div>
            <div class="lc-stat-label">Correct</div>
          </div>
          <div class="lc-stat">
            <div class="lc-stat-value">${stampsEarned.length}</div>
            <div class="lc-stat-label">Stamps</div>
          </div>
        </div>

        ${stampStrip}

        <div class="lc-buttons">
          ${primaryCta}
          <button class="lc-button lc-button--secondary" data-action="passport">
            View Passport
          </button>
        </div>
      </div>
    `;
  }


  /* ------------------------------------------------------------------
     5. SHOW / DISMISS
     ------------------------------------------------------------------ */

  let currentOverlay = null;

  function dismiss() {
    if (currentOverlay) {
      currentOverlay.remove();
      currentOverlay = null;
    }
  }

  function show(opts) {
    // Defensive: only one modal at a time. If somehow called twice,
    // tear down the previous before showing the new one.
    dismiss();

    const overlay = document.createElement('div');
    overlay.className = 'level-complete-overlay';
    overlay.innerHTML = buildContent(opts);

    // Store opts on the element so the click handler can read them
    overlay._opts = opts;

    overlay.addEventListener('click', (e) => {
      const action = e.target.closest('[data-action]')?.dataset.action;
      if (!action) return;

      // Re-render the screens that depend on gameState BEFORE dismissing —
      // so when the modal slides away, the home/passport state behind
      // already reflects the new XP / stamps / unlocks.
      if (window.HomeScreen)     HomeScreen.render();
      if (window.PassportScreen) PassportScreen.render();

      dismiss();

      if (action === 'next' && opts.nextLevelId) {
        // Stash the next level for the quiz screen to pick up
        try {
          sessionStorage.setItem('flagquest_currentLevel', opts.nextLevelId);
        } catch (_) { /* private mode — quiz falls back to default */ }
        // Navigate AWAY from quiz first so the MutationObserver in
        // quiz.js detects the screen becoming visible again and
        // starts a new quiz with the new levelId.
        window.navigate('home-screen');
        // Tiny delay so the user perceives a transition rather than a
        // jarring instant swap. Feels more app-like.
        setTimeout(() => window.navigate('quiz-screen'), 250);
      } else if (action === 'passport') {
        window.navigate('passport-screen');
      } else {
        window.navigate('home-screen');
      }
    });

    document.body.appendChild(overlay);
    currentOverlay = overlay;

    // Big celebration confetti — 120 pieces, scaled up to 160 if the
    // player actually completed the continent for the first time.
    fireConfetti(opts.continentJustCompleted ? 160 : 120);
  }

  window.LevelComplete = { show, dismiss };
})();
