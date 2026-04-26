/* ==========================================================================
   FLAG QUEST — Game State Management
   Owns the gameState object, localStorage persistence, and a small set of
   mutation helpers. Everything else (UI, quiz logic, navigation) reads and
   writes through this module so we have a single source of truth.

   Exposes a `Game` namespace on window for use across the rest of the app.
   ========================================================================== */

(function () {
  'use strict';

  /* ------------------------------------------------------------------
     1. CONSTANTS
     ------------------------------------------------------------------ */

  // Versioned key — if we ever change the shape of gameState in a breaking
  // way (e.g. renaming a field), bumping this to "flagquest_v2" prevents
  // older saves from crashing the new code. Old data stays in localStorage
  // but is ignored, and we start fresh.
  const STORAGE_KEY = 'flagquest_v1';

  // Default starting state — produced by a factory function rather than a
  // shared object literal. CRITICAL: returning a literal like
  //   const DEFAULT_STATE = { unlockedLevels: ['africa'], ... }
  // creates ONE array that gets shared by reference across every copy.
  // Then collectStamp/unlockLevel mutates that shared array via .push(),
  // and a "reset" that spreads from DEFAULT_STATE gets the polluted array
  // back. The factory pattern guarantees fresh arrays every call.
  function makeDefaultState() {
    return {
      xp:              0,
      unlockedLevels:  ['africa'],
      collectedStamps: [],
      lastPlayed:      null
    };
  }


  /* ------------------------------------------------------------------
     2. GAME STATE (single source of truth)
     ------------------------------------------------------------------
     Initialized from makeDefaultState(); loadState() will overwrite this
     on app start. Other modules should read gameState directly but mutate
     it ONLY through the helper functions below — this guarantees every
     change gets persisted.
     ------------------------------------------------------------------ */

  let gameState = makeDefaultState();


  /* ------------------------------------------------------------------
     3. PERSISTENCE: save & load
     ------------------------------------------------------------------ */

  /**
   * Save current gameState to localStorage.
   * Wrapped in try/catch because localStorage can throw in:
   *  - Safari Private Mode (quota = 0)
   *  - When the 5MB quota is exceeded
   *  - When the browser disables storage entirely
   * If save fails, the game still works for the current session — we just
   * lose progress on reload. Better than crashing.
   */
  function saveState() {
    try {
      const json = JSON.stringify(gameState);
      localStorage.setItem(STORAGE_KEY, json);
      return true;
    } catch (err) {
      console.warn('[Flag Quest] Could not save progress:', err);
      return false;
    }
  }

  /**
   * Load gameState from localStorage and replace the in-memory copy.
   * Returns true if a save was found and loaded, false if we used defaults.
   *
   * We MERGE the loaded data over the default state rather than replacing
   * it outright. That way, if a future version adds a new field (say,
   * `streak`), older saves automatically pick up the default value for
   * the new field instead of leaving it `undefined` and breaking
   * downstream code.
   */
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        // First-time player. Already initialized via makeDefaultState().
        return false;
      }

      const parsed = JSON.parse(raw);

      // Defensive: if someone tampers with localStorage and breaks the
      // shape, fall back to defaults rather than crashing.
      if (typeof parsed !== 'object' || parsed === null) {
        console.warn('[Flag Quest] Corrupted save data, resetting.');
        return false;
      }

      // Build a fresh defaults object once per call. This is the base
      // we merge the parsed save data into. Using makeDefaultState()
      // (factory) instead of a shared object guarantees fresh arrays —
      // see the long comment by makeDefaultState's definition for why.
      const defaults = makeDefaultState();

      gameState = {
        ...defaults,
        ...parsed,
        // Force these to be arrays even if the save somehow has them as
        // null/undefined/string. Prevents .includes() / .push() crashes later.
        unlockedLevels:  Array.isArray(parsed.unlockedLevels)
                            ? parsed.unlockedLevels
                            : defaults.unlockedLevels,
        collectedStamps: Array.isArray(parsed.collectedStamps)
                            ? parsed.collectedStamps
                            : defaults.collectedStamps
      };

      return true;
    } catch (err) {
      console.warn('[Flag Quest] Could not load progress:', err);
      gameState = makeDefaultState();
      return false;
    }
  }

  /**
   * Wipe all progress. Useful for a "Reset" button in settings, or for
   * debugging during development. Call from the console: Game.resetState()
   */
  function resetState() {
    gameState = makeDefaultState();
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (err) {
      console.warn('[Flag Quest] Could not clear save:', err);
    }
  }


  /* ------------------------------------------------------------------
     4. MUTATION HELPERS
     ------------------------------------------------------------------
     Every helper auto-saves so callers never have to remember to.
     They also return the new value (or a boolean) so UI code can
     react — e.g. show a "+50 XP" animation only if XP actually changed.
     ------------------------------------------------------------------ */

  /**
   * Add XP. Returns the new total.
   * Negative amounts are ignored — XP only goes up in this game.
   */
  function addXP(amount) {
    if (typeof amount !== 'number' || amount <= 0) return gameState.xp;
    gameState.xp += amount;
    gameState.lastPlayed = Date.now();
    saveState();
    return gameState.xp;
  }

  /**
   * Unlock a level by ID (e.g. "asia", "europe").
   * Returns true if this was a NEW unlock (caller can trigger celebration),
   * false if the level was already unlocked.
   */
  function unlockLevel(levelId) {
    if (!levelId || gameState.unlockedLevels.includes(levelId)) {
      return false;
    }
    gameState.unlockedLevels.push(levelId);
    saveState();
    return true;
  }

  function isLevelUnlocked(levelId) {
    return gameState.unlockedLevels.includes(levelId);
  }

  /**
   * Collect a country stamp (e.g. "FR", "JP").
   * Returns true if newly collected — UI uses this to fire the unlock
   * animation defined in style.css (.animate-unlock).
   */
  function collectStamp(countryCode) {
    if (!countryCode || gameState.collectedStamps.includes(countryCode)) {
      return false;
    }
    gameState.collectedStamps.push(countryCode);
    saveState();
    return true;
  }

  function hasStamp(countryCode) {
    return gameState.collectedStamps.includes(countryCode);
  }


  /* ------------------------------------------------------------------
     5. PUBLIC API
     ------------------------------------------------------------------
     Exposed on window.Game. Using a namespace (rather than dumping
     everything on window) keeps the global scope clean and makes it
     obvious in other files where state lives: Game.gameState, Game.addXP, etc.
     ------------------------------------------------------------------ */

  window.Game = {
    // Direct read access — fine for reads, but use helpers for writes
    // so persistence stays automatic.
    get gameState() { return gameState; },

    // Persistence
    saveState,
    loadState,
    resetState,

    // Mutations
    addXP,
    unlockLevel,
    isLevelUnlocked,
    collectStamp,
    hasStamp
  };


  /* ------------------------------------------------------------------
     6. AUTO-LOAD ON SCRIPT LOAD
     ------------------------------------------------------------------
     Runs immediately so by the time the rest of the app initializes,
     gameState already reflects saved progress. Place this <script> tag
     BEFORE any UI scripts in index.html.
     ------------------------------------------------------------------ */

  loadState();
})();
