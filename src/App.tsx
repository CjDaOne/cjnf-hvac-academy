import React, { useEffect, useState } from 'react';
import { BookOpen, CheckSquare, ClipboardCheck, Cloud, Download, LogOut, Upload } from 'lucide-react';
import { courseConfig } from './config/course.config';
import { curriculumData } from './data/curriculum';
import { calculateExamScore, shuffleQuestions } from './lib/scoring';
import { supabase } from './lib/supabaseClient';
import {
  LearnerProgressState,
  loadLocalProgress,
  pullCloudProgress,
  pushCloudProgress,
  saveLocalProgress,
} from './lib/supabaseProgress';

type Tab = 'curriculum' | 'labs' | 'exam';

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('curriculum');
  const [progress, setProgress] = useState<LearnerProgressState>(() =>
    loadLocalProgress(courseConfig.courseSlug)
  );
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [authEmail, setAuthEmail] = useState('');
  const [authStatus, setAuthStatus] = useState('');

  // Exam state
  const [questions, setQuestions] = useState(() => shuffleQuestions(curriculumData.questions));
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    let isMounted = true;

    const syncFromCloud = async () => {
      const { data } = await supabase!.auth.getUser();
      if (!isMounted) return;
      if (data.user) {
        setUserEmail(data.user.email ?? 'Signed-in learner');
        const cloud = await pullCloudProgress(courseConfig.courseSlug);
        if (isMounted && cloud) {
          setProgress((prev) => {
            if (new Date(cloud.updatedAt).getTime() > new Date(prev.updatedAt).getTime()) {
              saveLocalProgress(courseConfig.courseSlug, cloud);
              return cloud;
            }
            return prev;
          });
        }
      } else {
        setUserEmail(null);
      }
    };

    void syncFromCloud();

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!isMounted) return;
      if (session?.user) {
        setUserEmail(session.user.email ?? 'Signed-in learner');
        void syncFromCloud();
      } else {
        setUserEmail(null);
      }
    });

    return () => {
      isMounted = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  const updateProgress = async (next: LearnerProgressState) => {
    setProgress(next);
    saveLocalProgress(courseConfig.courseSlug, next);
    await pushCloudProgress(courseConfig.courseSlug, next);
  };

  const toggleTask = (taskId: string) => {
    const exists = progress.completedTaskIds.includes(taskId);
    const completedTaskIds = exists
      ? progress.completedTaskIds.filter((id) => id !== taskId)
      : [...progress.completedTaskIds, taskId];

    void updateProgress({
      ...progress,
      completedTaskIds,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !authEmail.trim()) return;
    const { error } = await supabase.auth.signInWithOtp({
      email: authEmail.trim(),
      options: { emailRedirectTo: window.location.origin },
    });
    setAuthStatus(error ? error.message : 'Check your email for the sign-in link.');
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUserEmail(null);
    setAuthStatus('');
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(progress, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${courseConfig.courseSlug}-progress.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as LearnerProgressState;
        if (Array.isArray(parsed.completedTaskIds) && Array.isArray(parsed.examHistory)) {
          void updateProgress({ ...parsed, updatedAt: new Date().toISOString() });
        }
      } catch {
        alert('Invalid progress JSON file.');
      }
    };
    reader.readAsText(file);
  };

  const examResult = submitted
    ? calculateExamScore(questions, answers, courseConfig.scoring)
    : null;

  const submitExam = () => {
    const res = calculateExamScore(questions, answers, courseConfig.scoring);
    setSubmitted(true);
    void updateProgress({
      ...progress,
      examHistory: [
        ...progress.examHistory,
        { date: new Date().toISOString(), score: res.score, passed: res.passed },
      ],
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="min-h-screen max-w-5xl mx-auto px-4 py-8 space-y-6">
      <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <p className="text-xs uppercase tracking-wider text-cyan-400 font-semibold">
            {courseConfig.orgName} • {courseConfig.certificationCode}
          </p>
          <h1 className="text-2xl font-bold mt-1">{courseConfig.courseTitle}</h1>
          <p className="text-sm text-slate-400 mt-1">{courseConfig.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={exportJson}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-xs"
          >
            <Download className="w-3.5 h-3.5" /> Export JSON
          </button>
          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-xs cursor-pointer">
            <Upload className="w-3.5 h-3.5" /> Import JSON
            <input type="file" accept="application/json" onChange={importJson} className="hidden" />
          </label>
        </div>
      </header>

      {supabase && (
        <section className="bg-slate-900 border border-slate-800 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm">
            <Cloud className="w-4 h-4 text-cyan-400" />
            <span>
              {userEmail ? `Cloud Sync Active: ${userEmail}` : 'Sign in for cross-device Supabase sync:'}
            </span>
          </div>
          {userEmail ? (
            <button
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          ) : (
            <form onSubmit={handleMagicLink} className="flex items-center gap-2">
              <input
                type="email"
                placeholder="you@example.com"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                className="px-2.5 py-1 rounded bg-slate-950 border border-slate-700 text-sm"
              />
              <button
                type="submit"
                className="px-3 py-1 rounded bg-cyan-600 hover:bg-cyan-500 text-sm font-medium"
              >
                Send Link
              </button>
            </form>
          )}
          {authStatus && <p className="text-xs text-cyan-300">{authStatus}</p>}
        </section>
      )}

      <nav className="flex gap-2 border-b border-slate-800 pb-3">
        <button
          onClick={() => setActiveTab('curriculum')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded text-sm font-medium ${
            activeTab === 'curriculum' ? 'bg-cyan-600 text-white' : 'bg-slate-900 text-slate-300'
          }`}
        >
          <BookOpen className="w-4 h-4" /> Curriculum
        </button>
        <button
          onClick={() => setActiveTab('labs')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded text-sm font-medium ${
            activeTab === 'labs' ? 'bg-cyan-600 text-white' : 'bg-slate-900 text-slate-300'
          }`}
        >
          <CheckSquare className="w-4 h-4" /> {courseConfig.labSectionTitle}
        </button>
        <button
          onClick={() => setActiveTab('exam')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded text-sm font-medium ${
            activeTab === 'exam' ? 'bg-cyan-600 text-white' : 'bg-slate-900 text-slate-300'
          }`}
        >
          <ClipboardCheck className="w-4 h-4" /> Practice Exam
        </button>
      </nav>

      {activeTab === 'curriculum' && (
        <div className="space-y-4">
          {curriculumData.modules.map((mod) => (
            <article key={mod.id} className="bg-slate-900 border border-slate-800 rounded-lg p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-lg">
                  [{mod.domainCode}] {mod.title}
                </h2>
                <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-cyan-300">
                  {mod.weightPercent}% Weight
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">Source: {mod.sourceRef}</p>
              <ul className="list-disc list-inside text-sm text-slate-300 mt-3 space-y-1">
                {mod.keyTopics.map((topic, idx) => (
                  <li key={idx}>{topic}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      )}

      {activeTab === 'labs' && (
        <div className="space-y-4">
          {curriculumData.labs.map((lab) => (
            <details
              key={lab.id}
              open
              className="bg-slate-900 border border-slate-800 rounded-lg p-5 space-y-3"
            >
              <summary className="font-semibold text-lg cursor-pointer">
                {lab.title}{' '}
                <span className="text-xs uppercase text-cyan-400 ml-2">({lab.labType})</span>
              </summary>
              <p className="text-sm text-slate-300">{lab.objective}</p>
              <p className="text-xs text-slate-400">
                Tools: {lab.toolsRequired.join(', ')} • Source: {lab.sourceRef}
              </p>
              <div className="space-y-2 pt-2">
                {lab.tasks.map((task) => {
                  const checked = progress.completedTaskIds.includes(task.id);
                  return (
                    <label
                      key={task.id}
                      className="flex items-start gap-3 p-2.5 rounded bg-slate-950 border border-slate-800 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleTask(task.id)}
                        className="mt-1"
                      />
                      <div>
                        <p className={`text-sm ${checked ? 'line-through text-slate-500' : ''}`}>
                          {task.label}
                        </p>
                        {task.verificationNote && (
                          <p className="text-xs text-slate-400 mt-0.5">{task.verificationNote}</p>
                        )}
                      </div>
                    </label>
                  );
                })}
              </div>
            </details>
          ))}
        </div>
      )}

      {activeTab === 'exam' && (
        <div className="space-y-6">
          {questions.map((q, idx) => (
            <div key={q.id} className="bg-slate-900 border border-slate-800 rounded-lg p-5 space-y-3">
              <p className="font-medium">
                {idx + 1}. {q.prompt}
              </p>
              <div className="space-y-2">
                {q.options.map((opt, optIdx) => (
                  <label
                    key={optIdx}
                    className="flex items-center gap-2.5 text-sm p-2 rounded bg-slate-950 border border-slate-800 cursor-pointer"
                  >
                    <input
                      type="radio"
                      name={q.id}
                      disabled={submitted}
                      checked={answers[q.id] === optIdx}
                      onChange={() => setAnswers({ ...answers, [q.id]: optIdx })}
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
              {submitted && (
                <p className="text-xs text-cyan-300 pt-1">
                  {answers[q.id] === q.correctIndex ? 'Correct.' : 'Incorrect.'} {q.explanation} (
                  {q.sourceRef})
                </p>
              )}
            </div>
          ))}

          {!submitted ? (
            <button
              onClick={submitExam}
              className="px-5 py-2.5 rounded bg-cyan-600 hover:bg-cyan-500 font-medium text-sm"
            >
              Submit Exam
            </button>
          ) : (
            <div className="bg-slate-900 border border-cyan-700 rounded-lg p-5 flex items-center justify-between">
              <div>
                <p className="font-semibold text-lg">
                  Score: {examResult?.score} / {courseConfig.scoring.maxScore} (
                  {examResult?.passed ? 'PASS' : 'FAIL'})
                </p>
                <p className="text-xs text-slate-400">
                  {examResult?.rawCorrect} of {examResult?.totalQuestions} correct • Passing threshold:{' '}
                  {courseConfig.scoring.passingScore}
                </p>
              </div>
              <button
                onClick={() => {
                  setQuestions(shuffleQuestions(curriculumData.questions));
                  setAnswers({});
                  setSubmitted(false);
                }}
                className="px-4 py-2 rounded bg-slate-800 hover:bg-slate-700 text-sm"
              >
                Retake Exam
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
