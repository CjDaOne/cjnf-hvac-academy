import { ExamQuestion, ScoringConfig } from '../config/course.schema';

export function shuffleQuestions<T>(items: T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export interface ExamResult {
  rawCorrect: number;
  totalQuestions: number;
  score: number;
  passed: boolean;
}

export function calculateExamScore(
  questions: ExamQuestion[],
  answers: Record<string, number>,
  config: ScoringConfig
): ExamResult {
  let earnedWeight = 0;
  let totalWeight = 0;
  let rawCorrect = 0;

  for (const q of questions) {
    const w = q.weight ?? 1;
    totalWeight += w;
    if (answers[q.id] === q.correctIndex) {
      rawCorrect += 1;
      earnedWeight += w;
    }
  }

  const ratio = totalWeight === 0 ? 0 : earnedWeight / totalWeight;
  const span = config.maxScore - config.minScore;
  const score = Math.round(config.minScore + ratio * span);

  return {
    rawCorrect,
    totalQuestions: questions.length,
    score,
    passed: score >= config.passingScore,
  };
}
