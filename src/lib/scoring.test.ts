import { describe, expect, it } from 'vitest';
import { calculateExamScore } from './scoring';
import { ExamQuestion } from '../config/course.schema';

const sampleQuestions: ExamQuestion[] = [
  { id: '1', domainCode: 'D1', prompt: 'Q1', options: ['A', 'B'], correctIndex: 0, explanation: 'E1', sourceRef: 'Ref 1' },
  { id: '2', domainCode: 'D1', prompt: 'Q2', options: ['A', 'B'], correctIndex: 1, explanation: 'E2', sourceRef: 'Ref 2' },
];

describe('Exam Scoring Engine', () => {
  it('computes scaled 100-900 scores accurately', () => {
    const res = calculateExamScore(sampleQuestions, { '1': 0, '2': 0 }, {
      mode: 'scaled-100-900',
      minScore: 100,
      maxScore: 900,
      passingScore: 750,
    });
    expect(res.score).toBe(500);
    expect(res.passed).toBe(false);
  });

  it('computes percentage pass-fail scores accurately', () => {
    const res = calculateExamScore(sampleQuestions, { '1': 0, '2': 1 }, {
      mode: 'percentage',
      minScore: 0,
      maxScore: 100,
      passingScore: 70,
    });
    expect(res.score).toBe(100);
    expect(res.passed).toBe(true);
  });
});
