import { supabase } from './supabaseClient';

export interface LearnerProgressState {
  completedTaskIds: string[];
  examHistory: { date: string; score: number; passed: boolean }[];
  updatedAt: string;
}

export const defaultProgressState = (): LearnerProgressState => ({
  completedTaskIds: [],
  examHistory: [],
  updatedAt: new Date(0).toISOString(),
});

export function getStorageKey(courseSlug: string): string {
  return `cjnf_academy_progress_${courseSlug}`;
}

export function loadLocalProgress(courseSlug: string): LearnerProgressState {
  try {
    const raw = localStorage.getItem(getStorageKey(courseSlug));
    if (!raw) return defaultProgressState();
    const parsed = JSON.parse(raw) as Partial<LearnerProgressState>;
    return {
      completedTaskIds: Array.isArray(parsed.completedTaskIds) ? parsed.completedTaskIds : [],
      examHistory: Array.isArray(parsed.examHistory) ? parsed.examHistory : [],
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return defaultProgressState();
  }
}

export function saveLocalProgress(courseSlug: string, state: LearnerProgressState): void {
  localStorage.setItem(getStorageKey(courseSlug), JSON.stringify(state));
}

export async function pullCloudProgress(courseSlug: string): Promise<LearnerProgressState | null> {
  if (!supabase) return null;
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return null;

  const { data, error } = await supabase
    .from('learner_course_progress')
    .select('progress_json, updated_at')
    .eq('user_id', userData.user.id)
    .eq('course_slug', courseSlug)
    .maybeSingle();

  if (error || !data) return null;
  const remote = data.progress_json as Partial<LearnerProgressState>;
  return {
    completedTaskIds: Array.isArray(remote.completedTaskIds) ? remote.completedTaskIds : [],
    examHistory: Array.isArray(remote.examHistory) ? remote.examHistory : [],
    updatedAt: data.updated_at,
  };
}

export async function pushCloudProgress(
  courseSlug: string,
  state: LearnerProgressState
): Promise<void> {
  if (!supabase) return;
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return;

  await supabase.from('learner_course_progress').upsert(
    {
      user_id: userData.user.id,
      course_slug: courseSlug,
      progress_json: state,
      updated_at: state.updatedAt,
    },
    { onConflict: 'user_id,course_slug' }
  );
}
