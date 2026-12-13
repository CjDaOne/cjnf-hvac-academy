import { describe, expect, it } from 'vitest';
import { curriculumData } from './curriculum';
import { courseConfig } from '../config/course.config';

describe('Fortis HVACR Curriculum & Config Integrity', () => {
  it('enforces a valid, URL-safe courseSlug namespace and valid scoring bounds', () => {
    expect(courseConfig.courseSlug).toMatch(/^[a-z0-9-]+$/);
    expect(courseConfig.scoring.minScore).toBeLessThan(courseConfig.scoring.maxScore);
    expect(courseConfig.scoring.passingScore).toBeGreaterThanOrEqual(courseConfig.scoring.minScore);
    expect(courseConfig.scoring.passingScore).toBeLessThanOrEqual(courseConfig.scoring.maxScore);
  });

  it('ensures module weights sum to 100%', () => {
    const totalWeight = curriculumData.modules.reduce((sum, m) => sum + m.weightPercent, 0);
    expect(totalWeight).toBe(100);
  });

  it('ensures every module, lab, task, and question has unique IDs and sourceRefs', () => {
    const ids = new Set<string>();

    for (const mod of curriculumData.modules) {
      expect(ids.has(mod.id)).toBe(false);
      ids.add(mod.id);
      expect(mod.sourceRef.trim().length).toBeGreaterThan(0);
    }

    for (const lab of curriculumData.labs) {
      expect(ids.has(lab.id)).toBe(false);
      ids.add(lab.id);
      expect(lab.sourceRef.trim().length).toBeGreaterThan(0);
      expect(lab.tasks.length).toBeGreaterThan(0);
      for (const task of lab.tasks) {
        expect(ids.has(task.id)).toBe(false);
        ids.add(task.id);
      }
    }

    for (const q of curriculumData.questions) {
      expect(ids.has(q.id)).toBe(false);
      ids.add(q.id);
      expect(q.sourceRef.trim().length).toBeGreaterThan(0);
      expect(q.options.length).toBeGreaterThanOrEqual(2);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThan(q.options.length);
    }
  });
});
