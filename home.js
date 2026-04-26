/* ==========================================================================
   FLAG QUEST — Home Screen (Level Map)
   Renders the Duolingo-style vertical scrollable path of continent levels.
   Reads from Game.gameState; calls window.navigate() on level tap.
   ========================================================================== */

(function () {
  'use strict';

  /* ------------------------------------------------------------------
     1. LEVEL DEFINITIONS
     ------------------------------------------------------------------
     Order matters — this is the literal order kids see top-to-bottom.
     `id` must match what game.js stores in unlockedLevels.
     `unlocks` is the next level ID to unlock when this one is completed
     (used later by quiz logic; defined here to keep level data co-located).
     ------------------------------------------------------------------ */

  const LEVELS = [
    { id: 'africa',        name: 'Africa',        emoji: '🦁', unlocks: 'europe'       },
    { id: 'europe',        name: 'Europe',        emoji: '🏰', unlocks: 'asia'         },
    { id: 'asia',          name: 'Asia',          emoji: '🐼', unlocks: 'north-america'},
    { id: 'north-america', name: 'North America', emoji: '🦅', unlocks: 'south-america'},
    { id: 'south-america', name: 'South America', emoji: '🦜', unlocks: 'oceania'     },
    { id: 'oceania',       name: 'Oceania',       emoji: '🦘', unlocks: 'antarctica'  },
    { id: 'antarctica',    name: 'Antarctica',    emoji: '🐧', unlocks: null          }
  ];


  /* ------------------------------------------------------------------
     2. STATE DERIVATION
     ------------------------------------------------------------------
     Three possible states per level:
      - 'completed': in unlockedLevels AND its `unlocks` target is also unlocked
                     (i.e. the player finished it and moved on)
      - 'current':   in unlockedLevels but next one isn't — this is the active node
      - 'locked':    not in unlockedLevels yet
     This derivation pattern means we don't have to store a separate
     "completed" array; the unlockedLevels list alone tells us everything.
     ------------------------------------------------------------------ */

  function getLevelStatus(level) {
    const { unlockedLevels } = Game.gameState;

    if (!unlockedLevels.includes(level.id)) return 'locked';

    // If this level unlocks something AND that something is unlocked,
    // the player has clearly progressed past it → completed.
    if (level.unlocks && unlockedLevels.includes(level.unlocks)) {
      return 'completed';
    }

    return 'current';
  }


  /* ------------------------------------------------------------------
     3. RENDER: Header (XP bar + avatar)
     ------------------------------------------------------------------ */

  function renderHeader() {
    const xp = Game.gameState.xp;

    // XP-to-next-level math: every 100 XP = 1 level.
    // Kids love seeing the "level up" number tick — even if it doesn't
    // gate anything, the dopamine is real.
    const playerLevel = Math.floor(xp / 100) + 1;
    const xpInLevel   = xp % 100;
    const xpPercent   = xpInLevel; // 0–100 maps directly to width %

    return `
      <header class="home-header">
        <div class="avatar" aria-label="Player avatar">🧑‍🚀</div>

        <div class="xp-bar-wrap" aria-label="Experience progress">
          <div class="xp-bar-track">
            <div class="xp-bar-fill" style="width: ${xpPercent}%"></div>
          </div>
          <div class="xp-stats">
            <span class="xp-icon">⭐</span>
            <span class="xp-amount">${xp} XP</span>
          </div>
        </div>

        <div class="level-badge" aria-label="Player level">
          <span class="level-num">${playerLevel}</span>
        </div>
      </header>
    `;
  }


  /* ------------------------------------------------------------------
     4. RENDER: Level Path
     ------------------------------------------------------------------
     The zigzag layout. Each node alternates left/center/right via a
     CSS class based on its index. We use a small offset rather than
     full-width swing because kids' thumbs need to reach all nodes
     comfortably on a phone.
     ------------------------------------------------------------------ */

  function renderLevel(level, index) {
    const status = getLevelStatus(level);

    // Zigzag pattern: 0=left, 1=center, 2=right, 3=center, repeat
    const positions = ['left', 'center', 'right', 'center'];
    const position  = positions[index % positions.length];

    // Per-status visuals:
    //  - completed: green ✓ checkmark badge
    //  - current:   pulsing animation, full color, big "Start" feel
    //  - locked:    grayed out + padlock overlay, not tappable
    const badge = status === 'completed' ? '<span class="level-badge-icon">✓</span>'
                : status === 'locked'    ? '<span class="level-badge-icon">🔒</span>'
                : '';

    const ariaLabel = status === 'locked'
      ? `${level.name}, locked`
      : status === 'completed'
        ? `${level.name}, completed`
        : `${level.name}, ready to play`;

    return `
      <li class="level-node level-node--${position} level-node--${status}">
        <button
          class="level-circle ${status === 'current' ? 'animate-pulse' : ''}"
          data-level-id="${level.id}"
          data-status="${status}"
          aria-label="${ariaLabel}"
          ${status === 'locked' ? 'disabled' : ''}
        >
          <span class="level-emoji" aria-hidden="true">${level.emoji}</span>
          ${badge}
        </button>
        <span class="level-name">${level.name}</span>
      </li>
    `;
  }

  function renderLevelPath() {
    const items = LEVELS.map(renderLevel).join('');
    return `<ol class="level-path">${items}</ol>`;
  }


  /* ------------------------------------------------------------------
     5. RENDER: Inject styles
     ------------------------------------------------------------------
     Scoped to .home-screen-content so it can't bleed into other screens.
     Kept in this file so home.js is self-contained — easy to delete or
     refactor later. Could move to a components.css down the line.
     ------------------------------------------------------------------ */

  const STYLES = `
    /* Header */
    .home-header {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      padding: var(--space-3) var(--space-2) var(--space-5);
      position: sticky;
      top: 0;
      background: var(--color-bg);
      z-index: 10;
    }

    .avatar {
      width: 48px;
      height: 48px;
      border-radius: var(--radius-full);
      background: var(--gradient-sky);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 28px;
      flex-shrink: 0;
      border: 3px solid var(--color-action);
      box-shadow: var(--shadow-card);
    }

    .xp-bar-wrap {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
    }

    .xp-bar-track {
      height: 14px;
      background: var(--color-bg-locked);
      border-radius: var(--radius-pill);
      overflow: hidden;
      position: relative;
    }

    .xp-bar-fill {
      height: 100%;
      background: var(--gradient-success);
      border-radius: var(--radius-pill);
      /* Inner highlight gives the bar a "juicy" 3D look */
      box-shadow: inset 0 -3px 0 rgba(0, 0, 0, 0.08),
                  inset 0 2px 0 rgba(255, 255, 255, 0.3);
      transition: width var(--duration-slow) var(--ease-out);
    }

    .xp-stats {
      display: flex;
      align-items: center;
      gap: var(--space-1);
      font-size: var(--font-size-xs);
      color: var(--color-text-soft);
      font-weight: var(--font-weight-black);
    }

    .level-badge {
      width: 44px;
      height: 44px;
      border-radius: var(--radius-full);
      background: var(--color-gold);
      color: var(--color-text-inverse);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: var(--font-size-md);
      font-weight: var(--font-weight-black);
      box-shadow: var(--shadow-btn-gold);
      flex-shrink: 0;
    }

    /* ------------ Level Path ------------ */
    .level-path {
      list-style: none;
      padding: var(--space-4) 0 var(--space-10);
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: var(--space-6);
      position: relative;
    }

    .level-node {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-2);
      position: relative;
      transition: transform var(--duration-fast) var(--ease-bounce);
    }

    /* Zigzag offsets — small enough to keep all nodes thumb-reachable */
    .level-node--left   { transform: translateX(-72px); }
    .level-node--center { transform: translateX(0);     }
    .level-node--right  { transform: translateX(72px);  }

    /* The big tappable circle */
    .level-circle {
      width: 88px;
      height: 88px;
      border-radius: var(--radius-full);
      border: none;
      cursor: pointer;
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;

      /* Default = current state styling (success green) */
      background: var(--gradient-success);
      box-shadow: var(--shadow-btn-success);

      transition: transform var(--duration-fast) var(--ease-bounce);
    }

    .level-emoji {
      font-size: 44px;
      line-height: 1;
      /* Slight drop shadow so emoji "pops" off the colored circle */
      filter: drop-shadow(0 2px 0 rgba(0, 0, 0, 0.15));
    }

    /* Press-down feedback: the Duolingo "ker-thunk" */
    .level-circle:not([disabled]):active {
      transform: translateY(4px);
      box-shadow: 0 0 0 var(--color-success-dark);
    }

    /* Status-specific visuals */
    .level-node--completed .level-circle {
      background: var(--color-success);
      box-shadow: var(--shadow-btn-success);
    }
    .level-node--current .level-circle {
      background: var(--gradient-success);
      box-shadow: var(--shadow-btn-success);
    }
    .level-node--locked .level-circle {
      background: var(--color-bg-locked);
      box-shadow: 0 4px 0 var(--color-border-strong);
      cursor: not-allowed;
    }
    .level-node--locked .level-emoji {
      filter: grayscale(1) opacity(0.4);
    }

    /* Status badges (checkmark / padlock) — overlap top-right of circle */
    .level-badge-icon {
      position: absolute;
      top: -4px;
      right: -4px;
      width: 32px;
      height: 32px;
      border-radius: var(--radius-full);
      background: var(--color-bg-soft);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 16px;
      box-shadow: var(--shadow-md);
      border: 2px solid var(--color-bg);
    }

    .level-node--completed .level-badge-icon {
      background: var(--color-gold);
      color: var(--color-text-inverse);
      font-weight: var(--font-weight-black);
    }

    /* Level name label below the circle */
    .level-name {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-black);
      color: var(--color-text);
      text-align: center;
      max-width: 110px;
    }
    .level-node--locked .level-name {
      color: var(--color-text-muted);
    }

    /* Override the global .animate-pulse infinite loop with a level-specific
       version that uses the success color instead of action blue. */
    .level-node--current .level-circle.animate-pulse {
      animation: levelPulse 1800ms ease-in-out infinite;
    }
    @keyframes levelPulse {
      0%, 100% {
        box-shadow: var(--shadow-btn-success),
                    0 0 0 0 rgba(88, 204, 2, 0.5);
      }
      50% {
        box-shadow: var(--shadow-btn-success),
                    0 0 0 16px rgba(88, 204, 2, 0);
      }
    }
  `;


  /* ------------------------------------------------------------------
     6. EVENT HANDLING
     ------------------------------------------------------------------
     Single delegated listener on the path container — much cleaner than
     attaching one per button, and survives re-renders without leaks.
     ------------------------------------------------------------------ */

  function handleLevelTap(event) {
    const button = event.target.closest('.level-circle');
    if (!button) return;

    // Locked levels: button is disabled, but defense-in-depth guard.
    if (button.dataset.status === 'locked' || button.disabled) {
      // Tiny shake to communicate "nope" without being scary.
      button.classList.remove('animate-shake');
      void button.offsetWidth;
      button.classList.add('animate-shake');
      return;
    }

    // Pop animation, then navigate. The 150ms delay lets kids see the
    // press feedback before the screen swaps — feels much more responsive
    // than an instant cut.
    button.classList.remove('animate-pop');
    void button.offsetWidth;
    button.classList.add('animate-pop');

    const levelId = button.dataset.levelId;

    // Stash the chosen level so the quiz screen knows which one to load.
    // Using sessionStorage rather than gameState because it's transient —
    // doesn't belong in the saved progress data.
    try {
      sessionStorage.setItem('flagquest_currentLevel', levelId);
    } catch (e) { /* private mode — quiz will fall back to default */ }

    setTimeout(() => window.navigate('quiz-screen'), 150);
  }


  /* ------------------------------------------------------------------
     7. PUBLIC RENDER
     ------------------------------------------------------------------
     render() is idempotent — call it any time gameState changes (e.g.
     after completing a level) and the screen redraws from scratch.
     ------------------------------------------------------------------ */

  function render() {
    const screen = document.getElementById('home-screen');
    if (!screen) return;

    screen.innerHTML = `
      <style>${STYLES}</style>
      <div class="home-screen-content">
        ${renderHeader()}
        ${renderLevelPath()}
      </div>
    `;

    // Wire up the delegated tap handler
    const path = screen.querySelector('.level-path');
    if (path) path.addEventListener('click', handleLevelTap);
  }


  /* ------------------------------------------------------------------
     8. EXPOSE & AUTO-RENDER
     ------------------------------------------------------------------ */

  window.HomeScreen = { render };

  // Render once the DOM is ready. If the script tag is at the bottom of
  // <body> (which it should be), DOM is already parsed.
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', render);
  } else {
    render();
  }
})();
