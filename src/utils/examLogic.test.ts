import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_QUESTIONS,
  MCQ_QUESTIONS,
  SHORT_QUESTIONS,
  TF_QUESTIONS,
  CHAPTERS,
} from '../data/questions';
import {
  EXAM_COMPOSITION,
  EXAM_DURATION_SECONDS,
  calculateSessionScore,
  createExamSession,
  evaluateTimerWarning,
  filterQuestions,
  formatClock,
  generateExamQuestionIds,
  getRemainingSeconds,
  shouldCelebrateConfetti,
} from './examLogic';

function createSeededRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

test('question bank has exact verified counts and unique IDs', () => {
  assert.equal(TF_QUESTIONS.length, 49);
  assert.equal(MCQ_QUESTIONS.length, 49);
  assert.equal(SHORT_QUESTIONS.length, 20);
  assert.equal(ALL_QUESTIONS.length, 118);

  const ids = new Set(ALL_QUESTIONS.map((q) => q.id));
  assert.equal(ids.size, 118);

  const tfFalse = TF_QUESTIONS.filter((q) => q.answer === false).length;
  const tfTrue = TF_QUESTIONS.filter((q) => q.answer === true).length;
  assert.equal(tfTrue, 32);
  assert.equal(tfFalse, 17);

  const validChapters = new Set(CHAPTERS.map((c) => c.id));
  for (const q of ALL_QUESTIONS) {
    assert.ok(validChapters.has(q.chapterId), `Invalid chapter on ${q.id}`);
    assert.ok(q.questionEn.length > 0, `Empty EN question on ${q.id}`);
    assert.ok(q.questionAr.length > 0, `Empty AR question on ${q.id}`);
  }

  const diagramQuestions = SHORT_QUESTIONS.filter((q) => Boolean(q.diagramId));
  assert.equal(diagramQuestions.length, 6);
});

test('exam generation produces 20 MCQ + 20 T/F + 4 Short Answer = 44 unique questions', () => {
  const rng = createSeededRng(42);
  const ids = generateExamQuestionIds(ALL_QUESTIONS, rng);
  assert.equal(ids.length, EXAM_COMPOSITION.mcq + EXAM_COMPOSITION.tf + EXAM_COMPOSITION.short);
  assert.equal(new Set(ids).size, 44);

  const byType = (prefix: string) => ids.filter((id) => id.startsWith(prefix)).length;
  assert.equal(byType('MCQ-'), 20);
  assert.equal(byType('TF-'), 20);
  assert.equal(byType('SA-'), 4);
});

test('exam session initializes 120-minute countdown timer and preserves state', () => {
  const now = 1_700_000_000_000;
  const session = createExamSession(now, createSeededRng(7));
  assert.equal(session.durationSeconds, EXAM_DURATION_SECONDS);
  assert.equal(session.durationSeconds, 7200);
  assert.equal(getRemainingSeconds(session.endsAt, now), 7200);
  assert.equal(getRemainingSeconds(session.endsAt, now + 90_000), 7110);
  assert.equal(formatClock(7200), '02:00:00');
  assert.equal(formatClock(300), '05:00');
  assert.equal(formatClock(0), '00:00');
});

test('timer warning thresholds fire once at 30 minutes and 5 minutes', () => {
  assert.equal(evaluateTimerWarning(1801, { thirtyMin: false, fiveMin: false }), null);
  assert.equal(evaluateTimerWarning(1800, { thirtyMin: false, fiveMin: false }), 'thirty');
  assert.equal(evaluateTimerWarning(1799, { thirtyMin: true, fiveMin: false }), null);
  assert.equal(evaluateTimerWarning(300, { thirtyMin: true, fiveMin: false }), 'five');
  assert.equal(evaluateTimerWarning(299, { thirtyMin: true, fiveMin: true }), null);
  assert.equal(evaluateTimerWarning(0, { thirtyMin: true, fiveMin: true }), null);
});

test('scoring calculates objective, short self-grading, chapter breakdowns, and confetti', () => {
  const ids = ['TF-Q2', 'TF-Q3', 'MCQ-Q2', 'SA-Q1'];
  const initial = calculateSessionScore(ids, {
    'TF-Q2': { tfAnswer: false }, // correct (1)
    'TF-Q3': { tfAnswer: false }, // wrong (0)
    'MCQ-Q2': { mcqAnswer: 'C' }, // correct (1)
    'SA-Q1': { shortText: 'CIA Triad protects data.' }, // pending
  });

  assert.equal(initial.objectiveEarned, 2);
  assert.equal(initial.objectiveTotal, 3);
  assert.equal(initial.shortPending, 1);
  assert.equal(initial.percentage, 67);
  assert.deepEqual(initial.mistakeIds, ['TF-Q3']);
  assert.equal(shouldCelebrateConfetti(initial), false);

  const afterGrade = calculateSessionScore(ids, {
    'TF-Q2': { tfAnswer: false },
    'TF-Q3': { tfAnswer: true },
    'MCQ-Q2': { mcqAnswer: 'C' },
    'SA-Q1': { shortText: 'CIA Triad', selfGrade: 'correct' },
  });

  assert.equal(afterGrade.earned, 4);
  assert.equal(afterGrade.total, 4);
  assert.equal(afterGrade.shortPending, 0);
  assert.equal(afterGrade.percentage, 100);
  assert.equal(afterGrade.mistakeIds.length, 0);
  assert.equal(shouldCelebrateConfetti(afterGrade), true);

  const partialGrade = calculateSessionScore(['SA-Q1'], {
    'SA-Q1': { selfGrade: 'partial' },
  });
  assert.equal(partialGrade.earned, 0.5);
  assert.equal(partialGrade.percentage, 50);
  assert.deepEqual(partialGrade.mistakeIds, ['SA-Q1']);
});

test('study filtering matches bilingual search, diagrams, and bookmarks', () => {
  const arMatches = filterQuestions(ALL_QUESTIONS, { search: 'مصيدة' });
  assert.ok(arMatches.some((q) => q.id === 'TF-Q43'));

  const diagrams = filterQuestions(ALL_QUESTIONS, { diagramsOnly: true });
  assert.equal(diagrams.length, 6);

  const bookmarked = filterQuestions(ALL_QUESTIONS, {
    bookmarkedOnly: true,
    bookmarkedIds: ['MCQ-Q27', 'SA-Q18'],
  });
  assert.deepEqual(
    bookmarked.map((q) => q.id),
    ['MCQ-Q27', 'SA-Q18']
  );

  const flagged = filterQuestions(ALL_QUESTIONS, { flaggedNotesOnly: true });
  assert.ok(flagged.length >= 3);
});
