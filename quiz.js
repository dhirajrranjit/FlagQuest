/* ==========================================================================
   FLAG QUEST — Quiz Screen
   Loads 5 questions for the chosen level, handles answer feedback
   (green/red/shake/confetti), tracks results, and on completion calls
   Game.addXP / Game.collectStamp / Game.unlockLevel.

   Public API:
     QuizScreen.start(levelId)  — begin a fresh quiz
     QuizScreen.render()        — re-render current state (rarely needed)
   ========================================================================== */

(function () {
  'use strict';

  /* ------------------------------------------------------------------
     1. CONSTANTS
     ------------------------------------------------------------------ */

  const QUESTIONS_PER_QUIZ = 5;
  const XP_PER_CORRECT     = 10;     // 50 XP max per quiz — feels generous
  const FEEDBACK_DELAY_MS  = 1200;   // How long green/red flash lingers

  // Level ID → continent display name for the header.
  // Could read from home.js's LEVELS array, but duplicating it here keeps
  // quiz.js independent — you could load the quiz screen first, no problem.
  const LEVEL_NAMES = {
    'africa':         'Africa',
    'europe':         'Europe',
    'asia':           'Asia',
    'north-america':  'North America',
    'south-america':  'South America',
    'oceania':        'Oceania',
    'antarctica':     'Antarctica'
  };


  /* ------------------------------------------------------------------
     2. QUIZ STATE
     ------------------------------------------------------------------
     Local to this module — separate from gameState because it's
     transient. Reset on every start().
     ------------------------------------------------------------------ */

  let quiz = null;

  function makeQuizState(levelId, questions) {
    return {
      levelId,
      questions,           // [{ correct: {code,name}, options: [...] }, ...]
      currentIndex:    0,
      correctCount:    0,
      collectedCodes:  [], // Country codes the player got right → stamps
      answered:        false,  // Has the current question been answered?
      complete:        false
    };
  }


  /* ------------------------------------------------------------------
     3. QUIZ GENERATION
     ------------------------------------------------------------------
     Pick N random countries as "correct" answers, then for each, build
     a 4-option set with 3 wrong answers from the same continent.
     Same-continent distractors are important — showing France's flag
     with three African options as wrong choices would be too easy.
     ------------------------------------------------------------------ */

  function shuffle(array) {
    // Fisher-Yates. Operates on a copy so the source list isn't mutated.
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function buildQuestions(levelId) {
    const pool = QuizData.getCountries(levelId);

    // Defensive fallback: if level has fewer than 4 countries, we can't
    // build proper 4-option questions. Shouldn't happen with current data
    // but worth guarding so future edits don't crash mid-game.
    if (pool.length < 4) {
      console.warn(`[Quiz] Not enough countries for ${levelId}`);
      return [];
    }

    const questionCount = Math.min(QUESTIONS_PER_QUIZ, pool.length);
    const correctAnswers = shuffle(pool).slice(0, questionCount);

    return correctAnswers.map(correct => {
      // 3 distractors from the same continent, excluding the correct one
      const distractors = shuffle(pool.filter(c => c.code !== correct.code))
                              .slice(0, 3);
      const options = shuffle([correct, ...distractors]);
      return { correct, options };
    });
  }


  /* ------------------------------------------------------------------
     4. STYLES
     ------------------------------------------------------------------
     Scoped to .quiz-screen-content. Matches the design system from
     style.css — uses CSS vars throughout so it stays themeable.
     ------------------------------------------------------------------ */

  const STYLES = `
    .quiz-screen-content {
      display: flex;
      flex-direction: column;
      min-height: calc(100vh - var(--nav-height) - var(--safe-bottom));
      min-height: calc(100dvh - var(--nav-height) - var(--safe-bottom));
      gap: var(--space-4);
    }

    /* ---------- Quiz Header (progress + close) ---------- */
    .quiz-header {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      padding: var(--space-2) 0;
    }

    .quiz-close {
      width: 40px;
      height: 40px;
      border-radius: var(--radius-full);
      background: var(--color-bg-soft);
      box-shadow: var(--shadow-card);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 22px;
      color: var(--color-text-soft);
      flex-shrink: 0;
      transition: transform var(--duration-fast) var(--ease-bounce);
    }
    .quiz-close:active { transform: scale(0.92); }

    .quiz-progress-track {
      flex: 1;
      height: 14px;
      background: var(--color-bg-locked);
      border-radius: var(--radius-pill);
      overflow: hidden;
    }
    .quiz-progress-fill {
      height: 100%;
      background: var(--gradient-success);
      border-radius: var(--radius-pill);
      box-shadow: inset 0 -3px 0 rgba(0, 0, 0, 0.08),
                  inset 0 2px 0 rgba(255, 255, 255, 0.3);
      transition: width var(--duration-slow) var(--ease-out);
    }

    .quiz-progress-text {
      font-size: var(--font-size-sm);
      color: var(--color-text-soft);
      font-weight: var(--font-weight-black);
      min-width: 38px;
      text-align: right;
    }

    /* ---------- Question Card ---------- */
    .quiz-question {
      flex: 0 0 auto;
      text-align: center;
      padding: var(--space-2) 0;
    }
    .quiz-prompt {
      font-size: var(--font-size-md);
      color: var(--color-text-soft);
      font-weight: var(--font-weight-bold);
      margin-bottom: var(--space-4);
    }

    .flag-card {
      background: var(--color-bg-soft);
      border-radius: var(--radius-2xl);
      padding: var(--space-6);
      box-shadow: var(--shadow-card);
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto;
      max-width: 280px;
      aspect-ratio: 3 / 2;
      overflow: hidden;
    }
    .flag-card img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      border-radius: var(--radius-md);
      /* Subtle border to define flags with white in them (Japan, etc.) */
      box-shadow: 0 0 0 1px var(--color-border);
    }

    /* ---------- Answer Buttons ---------- */
    .quiz-options {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
      padding-top: var(--space-2);
      margin-top: auto; /* Push to bottom of flex container */
    }

    .quiz-option {
      width: 100%;
      padding: var(--space-4) var(--space-5);
      background: var(--color-bg-soft);
      border: 2px solid var(--color-border);
      border-bottom-width: 4px;       /* Pressable look */
      border-radius: var(--radius-lg);
      font-size: var(--font-size-md);
      font-weight: var(--font-weight-black);
      color: var(--color-text);
      cursor: pointer;
      text-align: center;
      transition: transform var(--duration-fast) var(--ease-bounce),
                  background var(--duration-fast),
                  border-color var(--duration-fast);
    }

    .quiz-option:not(:disabled):active {
      transform: translateY(2px);
      border-bottom-width: 2px;
    }

    /* Selected (during the answered-but-pre-next phase) */
    .quiz-option.selected {
      border-color: var(--color-action);
      background: var(--color-action-light);
    }

    /* Correct answer reveal — green flash */
    .quiz-option.correct {
      background: var(--color-success-light);
      border-color: var(--color-success);
      color: var(--color-success-dark);
    }

    /* Wrong answer — red flash */
    .quiz-option.wrong {
      background: var(--color-error-light);
      border-color: var(--color-error);
      color: var(--color-error-dark);
    }

    /* Disabled state — fade non-selected wrong answers */
    .quiz-option:disabled {
      cursor: default;
    }
    .quiz-option:disabled:not(.correct):not(.wrong):not(.selected) {
      opacity: 0.5;
    }

    /* ---------- Feedback Banner ---------- */
    .quiz-feedback {
      position: fixed;
      bottom: calc(var(--nav-height) + var(--safe-bottom) + var(--space-4));
      left: 50%;
      transform: translateX(-50%);
      width: calc(100% - var(--space-8));
      max-width: 420px;
      padding: var(--space-4) var(--space-5);
      border-radius: var(--radius-xl);
      font-weight: var(--font-weight-black);
      font-size: var(--font-size-md);
      box-shadow: var(--shadow-lg);
      z-index: 50;
      display: flex;
      align-items: center;
      gap: var(--space-3);
      animation: slideUp var(--duration-normal) var(--ease-bounce);
    }
    .quiz-feedback--correct {
      background: var(--color-success);
      color: var(--color-text-inverse);
    }
    .quiz-feedback--wrong {
      background: var(--color-error);
      color: var(--color-text-inverse);
    }
    .quiz-feedback-emoji { font-size: 32px; }
    .quiz-feedback-text  { flex: 1; }
  `;


  /* ------------------------------------------------------------------
     5. RENDER: Question
     ------------------------------------------------------------------ */

  function renderQuestion() {
    if (!quiz || quiz.complete) return '';

    const q = quiz.questions[quiz.currentIndex];
    const progressPercent = ((quiz.currentIndex) / quiz.questions.length) * 100;

    const options = q.options.map(opt => `
      <button
        class="quiz-option"
        data-code="${opt.code}"
        data-correct="${opt.code === q.correct.code ? 'true' : 'false'}"
      >
        ${opt.name}
      </button>
    `).join('');

    return `
      <div class="quiz-screen-content">
        <header class="quiz-header">
          <button class="quiz-close" aria-label="Quit quiz" data-action="quit">✕</button>
          <div class="quiz-progress-track" aria-label="Quiz progress">
            <div class="quiz-progress-fill" style="width: ${progressPercent}%"></div>
          </div>
          <span class="quiz-progress-text">${quiz.currentIndex + 1}/${quiz.questions.length}</span>
        </header>

        <div class="quiz-question">
          <p class="quiz-prompt">Which country's flag is this?</p>
          <div class="flag-card">
            <img
              src="${QuizData.flagUrl(q.correct.code)}"
              alt="Flag to identify"
              draggable="false"
            />
          </div>
        </div>

        <div class="quiz-options" role="group" aria-label="Answer choices">
          ${options}
        </div>
      </div>
    `;
  }


  /* ------------------------------------------------------------------
     6. RENDER: Level Complete Screen
     ------------------------------------------------------------------
     Shown when all 5 questions are done. Calls Game helpers, fires
     confetti, and offers a button back to home.
     ------------------------------------------------------------------ */

  function renderComplete() {
    const total = quiz.questions.length;
    const correct = quiz.correctCount;
    const xpEarned = correct * XP_PER_CORRECT;
    const perfect = correct === total;

    // Mascot reaction scales with score
    const mascot = perfect ? '🎉' : correct >= 3 ? '🌟' : correct >= 1 ? '👍' : '💪';
    const headline = perfect ? 'Perfect!'
                  : correct >= 3 ? 'Great Job!'
                  : correct >= 1 ? 'Nice Try!'
                  : "Let's Try Again!";

    return `
      <div class="quiz-screen-content quiz-complete">
        <style>
          .quiz-complete {
            align-items: center;
            justify-content: center;
            text-align: center;
            gap: var(--space-6);
            padding: var(--space-6) var(--space-4);
          }
          .complete-mascot {
            font-size: 96px;
            animation: bounce 800ms var(--ease-bounce);
          }
          .complete-headline {
            font-size: var(--font-size-hero);
            color: var(--color-success);
            margin: 0;
          }
          .complete-stats {
            display: flex;
            gap: var(--space-3);
            margin-top: var(--space-4);
          }
          .complete-stat {
            background: var(--color-bg-soft);
            border-radius: var(--radius-xl);
            padding: var(--space-4) var(--space-5);
            box-shadow: var(--shadow-card);
            min-width: 110px;
          }
          .complete-stat-value {
            font-size: var(--font-size-2xl);
            font-weight: var(--font-weight-black);
            color: var(--color-gold);
          }
          .complete-stat-label {
            font-size: var(--font-size-sm);
            color: var(--color-text-soft);
          }
          .complete-button {
            margin-top: var(--space-8);
            padding: var(--space-4) var(--space-10);
            background: var(--color-success);
            color: var(--color-text-inverse);
            border-radius: var(--radius-xl);
            font-size: var(--font-size-md);
            font-weight: var(--font-weight-black);
            box-shadow: var(--shadow-btn-success);
            text-transform: uppercase;
            letter-spacing: 0.05em;
            transition: transform var(--duration-fast) var(--ease-bounce);
          }
          .complete-button:active {
            transform: translateY(4px);
            box-shadow: 0 0 0 var(--color-success-dark);
          }
        </style>

        <div class="complete-mascot animate-bounce">${mascot}</div>
        <h1 class="complete-headline">${headline}</h1>

        <div class="complete-stats">
          <div class="complete-stat">
            <div class="complete-stat-value">+${xpEarned}</div>
            <div class="complete-stat-label">XP Earned</div>
          </div>
          <div class="complete-stat">
            <div class="complete-stat-value">${correct}/${total}</div>
            <div class="complete-stat-label">Correct</div>
          </div>
          <div class="complete-stat">
            <div class="complete-stat-value">${quiz.collectedCodes.length}</div>
            <div class="complete-stat-label">Stamps</div>
          </div>
        </div>

        <button class="complete-button" data-action="finish">
          Continue
        </button>
      </div>
    `;
  }


  /* ------------------------------------------------------------------
     7. CONFETTI
     ------------------------------------------------------------------
     Generates N confetti pieces with randomized horizontal positions,
     delays, colors, and shapes. Cleans itself up after the animation.
     Pure DOM, no canvas — much lighter for a kids' PWA.
     ------------------------------------------------------------------ */

  function fireConfetti(count = 60) {
    const container = document.createElement('div');
    container.className = 'confetti-container';

    const colors = ['c1', 'c2', 'c3', 'c4', 'c5'];
    for (let i = 0; i < count; i++) {
      const piece = document.createElement('div');
      piece.className = `confetti-piece ${colors[i % colors.length]}`;
      // Random horizontal start, random fall delay so they don't all
      // land at the same instant — looks more organic.
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.animationDelay = `${Math.random() * 0.4}s`;
      piece.style.animationDuration = `${2.5 + Math.random() * 1.5}s`;
      // Half rectangles, half circles for visual variety
      if (Math.random() > 0.5) piece.style.borderRadius = '50%';
      container.appendChild(piece);
    }

    document.body.appendChild(container);
    // Confetti animation maxes around 4s. Clean up at 4.5s to be safe.
    setTimeout(() => container.remove(), 4500);
  }


  /* ------------------------------------------------------------------
     8. ANSWER HANDLING
     ------------------------------------------------------------------ */

  function handleAnswer(button) {
    if (!quiz || quiz.answered) return; // Already locked in
    quiz.answered = true;

    const isCorrect = button.dataset.correct === 'true';
    const q = quiz.questions[quiz.currentIndex];
    const allOptions = document.querySelectorAll('.quiz-option');

    // Disable all options + reveal correct/wrong on relevant ones
    allOptions.forEach(opt => {
      opt.disabled = true;
      const optIsCorrect = opt.dataset.correct === 'true';
      if (optIsCorrect) opt.classList.add('correct');
      if (opt === button && !isCorrect) opt.classList.add('wrong');
    });

    if (isCorrect) {
      quiz.correctCount++;
      quiz.collectedCodes.push(q.correct.code);
      showFeedback(true, q.correct.name);
      // Confetti burst — small enough to not be overwhelming per question.
      // Big celebration confetti happens at level complete.
      fireConfetti(30);
    } else {
      // Shake the wrong button for tactile feedback
      button.classList.add('animate-shake');
      showFeedback(false, q.correct.name);
    }

    // Auto-advance after the feedback delay so kids don't have to find
    // a "Next" button mid-flow. Removes friction from the loop.
    setTimeout(advance, FEEDBACK_DELAY_MS);
  }

  function showFeedback(isCorrect, correctName) {
    const banner = document.createElement('div');
    banner.className = `quiz-feedback quiz-feedback--${isCorrect ? 'correct' : 'wrong'}`;
    banner.innerHTML = `
      <span class="quiz-feedback-emoji">${isCorrect ? '🎉' : '🤔'}</span>
      <span class="quiz-feedback-text">
        ${isCorrect ? 'Correct!' : `It was ${correctName}`}
      </span>
    `;
    document.body.appendChild(banner);
    // Remove just before the next question renders so it doesn't pile up
    setTimeout(() => banner.remove(), FEEDBACK_DELAY_MS - 100);
  }

  function advance() {
    if (!quiz) return;
    quiz.currentIndex++;
    quiz.answered = false;

    if (quiz.currentIndex >= quiz.questions.length) {
      finishQuiz();
    } else {
      renderInto(renderQuestion());
    }
  }


  /* ------------------------------------------------------------------
     9. FINISH: hand results to game state
     ------------------------------------------------------------------ */

  function finishQuiz() {
    quiz.complete = true;

    const xpEarned = quiz.correctCount * XP_PER_CORRECT;
    const order = Object.keys(LEVEL_NAMES);
    const idx   = order.indexOf(quiz.levelId);
    const nextLevelId = (idx >= 0 && idx < order.length - 1) ? order[idx + 1] : null;

    // Was the continent already completed BEFORE this quiz? We need to
    // capture that snapshot now, before unlockLevel() flips the state.
    // continentJustCompleted = "this round transitioned the level from
    //  not-yet-completed to completed" — that's the milestone moment.
    const wasAlreadyCompleted = nextLevelId
      ? Game.gameState.unlockedLevels.includes(nextLevelId)
      : false;

    // Apply state changes
    if (xpEarned > 0) Game.addXP(xpEarned);
    quiz.collectedCodes.forEach(code => Game.collectStamp(code));

    // Unlock next only on score > 0 (see prior reasoning in code review)
    let didUnlockNext = false;
    if (quiz.correctCount > 0 && nextLevelId) {
      didUnlockNext = Game.unlockLevel(nextLevelId);
    }

    // The "you mastered this continent!" badge fires when the player
    // either just unlocked the next continent OR cleared a perfect run
    // on a continent they hadn't completed before.
    const continentJustCompleted = didUnlockNext || (!wasAlreadyCompleted && quiz.correctCount === quiz.questions.length);

    // Hand off to the modal. We send the data it needs rather than
    // letting it read gameState — keeps the modal a pure view of these
    // particular results, not coupled to global state shape.
    if (window.LevelComplete) {
      LevelComplete.show({
        levelId:                quiz.levelId,
        correct:                quiz.correctCount,
        total:                  quiz.questions.length,
        xpEarned:               xpEarned,
        stampsEarned:           [...quiz.collectedCodes],
        continentJustCompleted: continentJustCompleted,
        nextLevelId:            didUnlockNext ? nextLevelId : null
      });
    }

    // Quiz module's job is done. Clear local state so the next visit
    // to quiz-screen starts fresh (the MutationObserver in init() will
    // see quiz.complete and call start() again).
    // We don't navigate away here — the modal owns that transition.
  }


  /* ------------------------------------------------------------------
     10. EVENT DELEGATION
     ------------------------------------------------------------------ */

  function handleScreenClick(event) {
    // Quit button → back to home, no progress saved this round
    const closeBtn = event.target.closest('[data-action="quit"]');
    if (closeBtn) {
      quiz = null;
      window.navigate('home-screen');
      return;
    }

    // Continue button on complete screen → re-render home (with new XP/unlocks)
    const finishBtn = event.target.closest('[data-action="finish"]');
    if (finishBtn) {
      quiz = null;
      if (window.HomeScreen) HomeScreen.render();
      window.navigate('home-screen');
      return;
    }

    // Answer button
    const optBtn = event.target.closest('.quiz-option');
    if (optBtn && !optBtn.disabled) {
      handleAnswer(optBtn);
    }
  }


  /* ------------------------------------------------------------------
     11. RENDERING SHELL
     ------------------------------------------------------------------ */

  function renderInto(html) {
    const screen = document.getElementById('quiz-screen');
    if (!screen) return;
    screen.innerHTML = `<style>${STYLES}</style>${html}`;
  }

  /**
   * Public entry: start a fresh quiz for the given level.
   * If no levelId is given, falls back to sessionStorage (set by home.js
   * when a level is tapped) or defaults to africa.
   */
  function start(levelId) {
    const id = levelId
            || sessionStorage.getItem('flagquest_currentLevel')
            || 'africa';

    const questions = buildQuestions(id);
    if (questions.length === 0) {
      renderInto(`
        <div class="quiz-screen-content" style="text-align:center;padding:var(--space-10);">
          <h2>Coming soon!</h2>
          <p>This continent isn't ready yet.</p>
          <button class="complete-button" data-action="quit"
            style="margin-top:var(--space-6);padding:var(--space-4) var(--space-8);
                   background:var(--color-action);color:#fff;border-radius:var(--radius-xl);
                   font-weight:var(--font-weight-black);box-shadow:var(--shadow-btn-action);">
            Back to Map
          </button>
        </div>
      `);
      return;
    }

    quiz = makeQuizState(id, questions);
    renderInto(renderQuestion());
  }


  /* ------------------------------------------------------------------
     12. EXPOSE & WIRE UP
     ------------------------------------------------------------------
     We attach a single delegated click listener to #quiz-screen once.
     Renders just swap innerHTML; the listener stays attached because
     it's on the parent.
     ------------------------------------------------------------------ */

  function init() {
    const screen = document.getElementById('quiz-screen');
    if (!screen) return;
    screen.addEventListener('click', handleScreenClick);

    // Auto-start a new quiz whenever the quiz-screen becomes visible
    // (home.js calls window.navigate('quiz-screen') on level tap, but
    // navigation is decoupled from quiz logic — so we watch class changes).
    // MutationObserver is the right tool here: cheap, no polling, fires
    // exactly when classList changes.
    const observer = new MutationObserver(() => {
      const justBecameVisible = !screen.classList.contains('hidden');
      // Start fresh only if there's no active quiz (or it's complete).
      // Otherwise tab-switching mid-quiz would wipe progress.
      if (justBecameVisible && (!quiz || quiz.complete)) {
        start();
      }
    });
    observer.observe(screen, { attributes: true, attributeFilter: ['class'] });
  }

  window.QuizScreen = {
    start,
    render: () => quiz && !quiz.complete && renderInto(renderQuestion())
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
