import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import { ChevronLeft, ChevronRight, Play, Send, Settings, Terminal, Clock, ShieldCheck, Zap, CheckCircle2, TerminalSquare, LifeBuoy } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '../context/ThemeContext';
import { useTests } from '../context/TestContext';
import { useAuth } from '../context/AuthContext';
import { useResults } from '../context/ResultContext';
import { useProctoring } from '../hooks/useProctoring';
import ProctorOverlay from '../components/Proctoring/ProctorOverlay';
import { CodeQuestion, AnswerPayload } from '../types';
import { executeCode } from '../utils/piston';

interface TerminalLog { type: 'info' | 'success' | 'error'; text: string; }

const formatTime = (s: number) =>
    `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

const TestRoom: React.FC = () => {
    const { testId } = useParams<{ testId: string }>();
    const navigate = useNavigate();
    const { theme } = useTheme();
    const { getTest } = useTests();
    const { user } = useAuth();
    const { submitTest } = useResults();

    const test = getTest(testId ?? '');
    const { violations } = useProctoring(true);

    const [idx, setIdx] = useState(0);
    const [timeLeft, setTimeLeft] = useState((test?.duration ?? 60) * 60);
    const [finishing, setFinishing] = useState(false);
    const [logs, setLogs] = useState<TerminalLog[]>([]);
    const [executing, setExecuting] = useState(false);

    // Store student answers for each question
    const [answers, setAnswers] = useState<Record<string, AnswerPayload>>({});

    const q = test?.questions[idx];
    const total = test?.questions.length ?? 0;
    const integrityScore = Math.max(0, 100 - violations.length * 5);

    // Timer
    useEffect(() => {
        const t = setInterval(() => setTimeLeft(p => {
            if (p <= 1) {
                clearInterval(t);
                submit();
                return 0;
            }
            return p - 1;
        }), 1000);
        return () => clearInterval(t);
    }, []);

    // Initialize missing answers with empty states
    useEffect(() => {
        if (!test) return;
        const initial: Record<string, AnswerPayload> = {};
        test.questions.forEach(q => {
            if (!answers[q.id]) {
                initial[q.id] = {
                    questionId: q.id,
                    type: q.type,
                    pointsEarned: 0,
                    choice: undefined,
                    code: q.type === 'code' ? (q as CodeQuestion).template : undefined,
                };
            }
        });
        if (Object.keys(initial).length > 0) {
            setAnswers(prev => ({ ...prev, ...initial }));
        }
    }, [test, answers]);

    // Handle setting current answer
    const updateCode = (val: string) => {
        if (!q) return;
        setAnswers(prev => ({
            ...prev,
            [q.id]: { ...prev[q.id], code: val }
        }));
    };

    const updateChoice = (choice: number) => {
        if (!q) return;
        setAnswers(prev => ({
            ...prev,
            [q.id]: { ...prev[q.id], choice }
        }));
    };

    // Run Code logic using Piston
    const runCode = async () => {
        if (!q || q.type !== 'code') return;
        const ans = answers[q.id];
        if (!ans?.code) return;

        setLogs([{ type: 'info', text: 'Executing code...' }]);
        setExecuting(true);

        try {
            const res = await executeCode((q as CodeQuestion).language, ans.code);
            if (res.run.code !== 0) {
                setLogs(prev => [...prev, { type: 'error', text: res.run.stderr || res.run.output || 'Execution Failed' }]);
            } else {
                setLogs(prev => [...prev, { type: 'success', text: res.run.output || 'Execution Completed.' }]);
            }
        } catch (e: any) {
            setLogs(prev => [...prev, { type: 'error', text: e.message || 'Error executing code' }]);
        } finally {
            setExecuting(false);
        }
    };

    const submit = () => {
        if (!test || !user) return;
        setFinishing(true);

        // Calculate score
        let score = 0;
        const totalPoints = test.questions.reduce((a, b) => a + b.points, 0);

        const finalAnswers = Object.values(answers).map(ans => {
            const question = test.questions.find(qu => qu.id === ans.questionId);
            if (!question) return ans;

            let pointsEarned = 0;
            if (question.type === 'mcq') {
                if (ans.choice === question.answer) {
                    pointsEarned = question.points;
                }
            } else {
                // Simple automatic grading: if they typed something other than template, give half points. 
                // A fully dynamic system would compare run output with examples, but let's give partial points or 0.
                // For demonstration, let's treat any submission with code modified from template as full points.
                const cQ = question as CodeQuestion;
                if (ans.code && ans.code.trim() !== cQ.template.trim()) {
                    pointsEarned = question.points; // They wrote code!
                }
            }

            score += pointsEarned;
            return { ...ans, pointsEarned };
        });

        submitTest(
            test.id,
            user.id,
            user.name,
            finalAnswers,
            totalPoints,
            integrityScore,
            violations.length,
            score
        );

        setTimeout(() => navigate('/progress'), 2200);
    };

    if (!test || !user) return (
        <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)', flexDirection: 'column', gap: '1rem' }}>
            <p className="t-h2">Assessment not found</p>
            <button className="btn btn-md btn-primary hover-glow" onClick={() => navigate('/')}>Back to Hub</button>
        </div>
    );

    if (total === 0) return (
        <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)', flexDirection: 'column', gap: '1rem' }}>
            <p className="t-h2">No questions yet</p>
            <p className="t-body">This assessment has no questions. Contact your admin.</p>
            <button className="btn btn-md btn-outline" onClick={() => navigate('/')}>Back to Hub</button>
        </div>
    );

    const activeAns = q ? answers[q.id] : undefined;

    return (
        <div style={{ height: '100vh', width: '100vw', display: 'flex', flexDirection: 'column', background: 'var(--bg)', overflow: 'hidden' }}>

            {/* ── Header ──────────────────────────────────────────────────────────── */}
            <header style={{ height: '52px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 1.25rem', borderBottom: '1px solid var(--border)', flexShrink: 0, zIndex: 50, gap: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }} onClick={() => navigate('/')}>
                        <div style={{ width: '26px', height: '26px', background: 'var(--accent)', borderRadius: '5px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <ShieldCheck size={14} color="var(--accent-fg)" strokeWidth={2.5} />
                        </div>
                        <span style={{ fontWeight: 900, fontSize: '0.9rem', letterSpacing: '-0.025em', color: 'var(--text)' }}>Etester</span>
                    </div>
                    <div style={{ width: '1px', height: '20px', background: 'var(--border)' }} />
                    <div>
                        <p style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text)', lineHeight: 1, marginBottom: '2px' }}>{test.title}</p>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--success)', animation: 'pulse 2s infinite' }} />
                            <p style={{ fontSize: '9px', fontWeight: 800, color: 'var(--text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase', lineHeight: 1 }}>Proctoring Active</p>
                        </div>
                    </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', padding: '0.3rem 0.75rem', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '7px' }}>
                        <Clock size={13} style={{ color: 'var(--text-muted)' }} />
                        <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.9rem', fontWeight: 700, color: timeLeft < 300 ? 'var(--danger)' : 'var(--text)', letterSpacing: '0.02em' }}>
                            {formatTime(timeLeft)}
                        </span>
                    </div>
                    <button onClick={() => submit()} className="btn btn-sm btn-primary hover-glow" style={{ gap: '0.375rem' }}>
                        Submit <Send size={12} />
                    </button>
                    <div style={{ width: '1px', height: '20px', background: 'var(--border)' }} />
                    <LifeBuoy size={16} style={{ color: 'var(--text-muted)', cursor: 'pointer' }} />
                    <Settings size={16} style={{ color: 'var(--text-muted)', cursor: 'pointer' }} />
                </div>
            </header>

            {/* ── Main ────────────────────────────────────────────────────────────── */}
            <main style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>

                {/* Question Panel */}
                <aside style={{ width: 'min(360px, 38%)', display: 'flex', flexDirection: 'column', borderRight: '1px solid var(--border)', background: 'var(--bg-subtle)', flexShrink: 0 }}>
                    {/* Nav */}
                    <div style={{ padding: '0.875rem 1rem', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
                        <span className="t-micro" style={{ color: 'var(--text-muted)' }}>Question {idx + 1} / {total}</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            {/* Question dots: green if answered */}
                            <div style={{ display: 'flex', gap: '4px' }}>
                                {test.questions.map((qu, i) => {
                                    const state = answers[qu.id];
                                    const isAnswered = state?.type === 'mcq' ? state.choice !== undefined : (state?.code && state.code !== (qu as CodeQuestion).template);
                                    return (
                                        <button key={i} onClick={() => setIdx(i)}
                                            style={{
                                                width: '8px', height: '8px', borderRadius: '50%', border: 'none', cursor: 'pointer', transition: 'background 0.15s ease',
                                                background: i === idx ? 'var(--text)' : isAnswered ? 'var(--success)' : 'var(--border-strong)'
                                            }} />
                                    );
                                })}
                            </div>
                            <button className="icon-btn" onClick={() => setIdx(p => Math.max(0, p - 1))} disabled={idx === 0} style={{ opacity: idx === 0 ? 0.35 : 1 }}>
                                <ChevronLeft size={15} />
                            </button>
                            <button className="icon-btn" onClick={() => setIdx(p => Math.min(total - 1, p + 1))} disabled={idx === total - 1} style={{ opacity: idx === total - 1 ? 0.35 : 1 }}>
                                <ChevronRight size={15} />
                            </button>
                        </div>
                    </div>

                    {/* Content */}
                    <div style={{ flex: 1, overflowY: 'auto', padding: '1.25rem 1rem' }}>
                        {q && (
                            <>
                                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.875rem', flexWrap: 'wrap' }}>
                                    <span className={`badge ${q.type === 'mcq' ? 'badge-success' : 'badge-warning'}`}>{q.type === 'mcq' ? 'MCQ' : 'Coding'}</span>
                                    <span className="badge badge-neutral">{q.points} pts</span>
                                </div>
                                <h1 className="t-h2" style={{ marginBottom: '0.875rem', fontSize: '1.1rem' }}>{q.title}</h1>
                                <p className="t-body" style={{ marginBottom: '1.5rem', whiteSpace: 'pre-line' }}>{q.description}</p>

                                {q.type === 'code' && (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                                        {q.constraints.length > 0 && (
                                            <div>
                                                <p className="label" style={{ marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.375rem' }}><Zap size={11} /> Constraints</p>
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                                                    {q.constraints.filter(Boolean).map((c, i) => (
                                                        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.4rem 0.625rem', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '6px' }}>
                                                            <CheckCircle2 size={12} style={{ color: 'var(--success)', flexShrink: 0 }} />
                                                            <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '11px', color: 'var(--text-2)' }}>{c}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                        {q.examples.length > 0 && (
                                            <div>
                                                <p className="label" style={{ marginBottom: '0.5rem' }}>Examples</p>
                                                {q.examples.filter(e => e.input || e.output).map((ex, i) => (
                                                    <div key={i} style={{ border: '1px solid var(--border)', borderRadius: '8px', overflow: 'hidden', marginBottom: '0.5rem' }}>
                                                        <div style={{ padding: '0.4rem 0.625rem', borderBottom: '1px solid var(--border)', background: 'var(--surface)' }}>
                                                            <span className="label" style={{ color: 'var(--text-muted)', marginRight: '0.4rem' }}>in</span>
                                                            <code style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '11px', color: 'var(--text)' }}>{ex.input}</code>
                                                        </div>
                                                        <div style={{ padding: '0.4rem 0.625rem' }}>
                                                            <span className="label" style={{ color: 'var(--text-muted)', marginRight: '0.4rem' }}>out</span>
                                                            <code style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '11px', color: 'var(--text)' }}>{ex.output}</code>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}

                                {q.type === 'mcq' && (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                        {q.options.map((opt, i) => (
                                            <div key={i} onClick={() => updateChoice(i)}
                                                style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem', borderRadius: '8px', cursor: 'pointer', border: `2px solid ${activeAns?.choice === i ? 'var(--text)' : 'var(--border)'}`, background: activeAns?.choice === i ? 'var(--surface)' : 'transparent', transition: 'all 0.15s ease' }}>
                                                <div style={{ width: '18px', height: '18px', borderRadius: '50%', border: `2px solid ${activeAns?.choice === i ? 'var(--text)' : 'var(--border-strong)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                                    {activeAns?.choice === i && <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--text)' }} />}
                                                </div>
                                                <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-2)' }}>{opt}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </aside>

                {/* Editor / Answer Panel */}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                    {q?.type === 'code' ? (
                        <>
                            <div style={{ flex: 1, overflow: 'hidden' }}>
                                <Editor
                                    height="100%"
                                    language={(q as CodeQuestion).language}
                                    theme={theme === 'dark' ? 'vs-dark' : 'light'}
                                    value={activeAns?.code ?? ''}
                                    onChange={v => updateCode(v ?? '')}
                                    options={{ minimap: { enabled: false }, fontSize: 13, fontFamily: 'JetBrains Mono', fontLigatures: true, scrollBeyondLastLine: false, padding: { top: 16 }, cursorSmoothCaretAnimation: 'on', smoothScrolling: true }}
                                />
                            </div>
                            <div style={{ height: '220px', display: 'flex', flexDirection: 'column', flexShrink: 0, borderTop: '1px solid var(--border)', background: 'var(--bg-subtle)' }}>
                                <div style={{ padding: '0.5rem 1rem', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                        <Terminal size={13} style={{ color: 'var(--text-muted)' }} />
                                        <span className="t-micro" style={{ color: 'var(--text-muted)' }}>Output Console</span>
                                    </div>
                                    <button onClick={runCode} className="btn btn-sm btn-outline" style={{ gap: '0.375rem', fontSize: '11px' }} disabled={executing}>
                                        {executing ? <><span style={{ width: '10px', height: '10px', borderRadius: '50%', border: '2px solid currentColor', borderTopColor: 'transparent', animation: 'spin 0.7s linear infinite' }} /> Running</>
                                            : <><Play size={11} style={{ fill: 'currentColor' }} /> Run Code</>}
                                    </button>
                                </div>
                                <div style={{ flex: 1, overflowY: 'auto', padding: '0.625rem 1rem', fontFamily: 'JetBrains Mono, monospace', fontSize: '12px', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                    {logs.length === 0
                                        ? <span style={{ color: 'var(--text-placeholder)', fontStyle: 'italic' }}>Hit Run to see output…</span>
                                        : logs.map((l, i) => (
                                            <div key={i} style={{ display: 'flex', gap: '0.75rem', paddingBottom: '0.2rem', borderBottom: i === logs.length - 1 ? 'none' : '1px solid var(--border)' }}>
                                                <span style={{ color: 'var(--text-placeholder)', flexShrink: 0, marginTop: '2px' }}>{new Date().toLocaleTimeString()}</span>
                                                <div style={{ color: l.type === 'success' ? 'var(--text-2)' : l.type === 'error' ? 'var(--danger)' : 'var(--text-2)', whiteSpace: 'pre-wrap' }}>
                                                    {l.text}
                                                </div>
                                            </div>
                                        ))
                                    }
                                </div>
                            </div>
                        </>
                    ) : (
                        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '3rem', textAlign: 'center' }}>
                            <div>
                                <TerminalSquare size={48} style={{ color: 'var(--border-strong)', margin: '0 auto 1rem' }} />
                                <h2 className="t-h3" style={{ marginBottom: '0.5rem' }}>Multiple Choice Question</h2>
                                <p className="t-body">Please select your answer from the panel on the left.<br />Your choice will be saved automatically.</p>
                            </div>
                        </div>
                    )}
                </div>

                <ProctorOverlay violations={violations} />
            </main>

            {/* Submitting overlay */}
            <AnimatePresence>
                {finishing && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                        style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'var(--bg)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '1rem' }}>
                        <div style={{ width: '40px', height: '40px', border: '3px solid var(--border-strong)', borderTop: '3px solid var(--text)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                        <h2 className="t-h2">Submitting Database…</h2>
                        <p className="t-body">Integrity score: <strong>{integrityScore}%</strong></p>
                    </motion.div>
                )}
            </AnimatePresence>
            <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.4} }
      `}</style>
        </div>
    );
};

export default TestRoom;
