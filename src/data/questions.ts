import type { Question } from '../types';
import { CHAPTERS, CHEAT_SHEET_SUMMARY, COURSE_INFO } from './chapters';
import { MCQ_QUESTIONS } from './mcqQuestions';
import { SHORT_QUESTIONS } from './shortQuestions';
import { TF_QUESTIONS } from './tfQuestions';

export { CHAPTERS, CHEAT_SHEET_SUMMARY, COURSE_INFO, MCQ_QUESTIONS, SHORT_QUESTIONS, TF_QUESTIONS };

export const ALL_QUESTIONS: Question[] = [
  ...TF_QUESTIONS,
  ...MCQ_QUESTIONS,
  ...SHORT_QUESTIONS,
];

export const QUESTION_MAP: Record<string, Question> = Object.fromEntries(
  ALL_QUESTIONS.map((q) => [q.id, q])
);

export const COUNTS_BY_CHAPTER = CHAPTERS.reduce<
  Record<string, { total: number; tf: number; mcq: number; short: number }>
>((acc, ch) => {
  const qs = ALL_QUESTIONS.filter((q) => q.chapterId === ch.id);
  acc[ch.id] = {
    total: qs.length,
    tf: qs.filter((q) => q.type === 'tf').length,
    mcq: qs.filter((q) => q.type === 'mcq').length,
    short: qs.filter((q) => q.type === 'short').length,
  };
  return acc;
}, {});
