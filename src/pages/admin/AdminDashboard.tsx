import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Edit2, Trash2, Globe, EyeOff, BarChart2, BookOpen, Clock, ChevronRight, Shield } from 'lucide-react';
import Navbar from '../../components/Layout/Navbar';
import { useTests } from '../../context/TestContext';
import { Difficulty, Test } from '../../types';

const DIFF_BADGE: Record<Difficulty, string> = {
    Easy: 'badge-success',
    Medium: 'badge-warning',
    Hard: 'badge-danger',
};

// ─── Create Test Modal ────────────────────────────────────────────────────────
interface CreateModalProps { onClose: () => void; onCreate: (id: string) => void; }

const CreateModal: React.FC<CreateModalProps> = ({ onClose, onCreate }) => {
    const { createTest } = useTests();
    const [form, setForm] = useState({ title: '', description: '', duration: 60, difficulty: 'Medium' as Difficulty, tags: '' });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.title.trim()) return;
        const test = createTest({
            title: form.title.trim(),
            description: form.description.trim(),
            duration: form.duration,
            difficulty: form.difficulty,
            tags: form.tags.split(',').map(t => t.trim()).filter(Boolean),
        });
        onCreate(test.id);
    };

    return (
        <div style={{ position: 'fixed', inset: 0, zIndex: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)' }}>
            <div className="anim-fade-up" style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: '14px', width: '100%', maxWidth: '480px', boxShadow: 'var(--shadow-lg)' }}>
                <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <h2 className="t-h3">New Assessment</h2>
                    <button className="icon-btn" onClick={onClose}>✕</button>
                </div>
                <form onSubmit={handleSubmit} style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div>
                        <p className="label" style={{ marginBottom: '0.375rem' }}>Title *</p>
                        <input className="input" placeholder="e.g. Advanced SQL Queries" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required />
                    </div>
                    <div>
                        <p className="label" style={{ marginBottom: '0.375rem' }}>Description</p>
                        <textarea className="input" placeholder="Short summary of this assessment…" rows={2} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} style={{ resize: 'vertical', fontFamily: 'Manrope, sans-serif' }} />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                        <div>
                            <p className="label" style={{ marginBottom: '0.375rem' }}>Duration (min)</p>
                            <input className="input" type="number" min={5} max={360} value={form.duration} onChange={e => setForm(f => ({ ...f, duration: Number(e.target.value) }))} />
                        </div>
                        <div>
                            <p className="label" style={{ marginBottom: '0.375rem' }}>Difficulty</p>
                            <select className="input" value={form.difficulty} onChange={e => setForm(f => ({ ...f, difficulty: e.target.value as Difficulty }))}>
                                {(['Easy', 'Medium', 'Hard'] as Difficulty[]).map(d => <option key={d}>{d}</option>)}
                            </select>
                        </div>
                    </div>
                    <div>
                        <p className="label" style={{ marginBottom: '0.375rem' }}>Tags (comma-separated)</p>
                        <input className="input" placeholder="e.g. SQL, Database, Backend" value={form.tags} onChange={e => setForm(f => ({ ...f, tags: e.target.value }))} />
                    </div>
                    <div style={{ display: 'flex', gap: '0.75rem', paddingTop: '0.5rem' }}>
                        <button type="button" className="btn btn-md btn-ghost" style={{ flex: 1 }} onClick={onClose}>Cancel</button>
                        <button type="submit" className="btn btn-md btn-primary hover-glow" style={{ flex: 1 }}>Create & Edit</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

// ─── Test Row ─────────────────────────────────────────────────────────────────
interface TestRowProps { test: Test; onEdit: () => void; onDelete: () => void; onTogglePublish: () => void; }

const TestRow: React.FC<TestRowProps> = ({ test, onEdit, onDelete, onTogglePublish }) => (
    <div className="card hover-antigravity" style={{ padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', gap: '1rem', cursor: 'pointer' }} onClick={onEdit}>
        <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.3rem', flexWrap: 'wrap' }}>
                <span className="t-h3" style={{ color: 'var(--text)' }}>{test.title}</span>
                <span className={`badge ${DIFF_BADGE[test.difficulty]}`}>{test.difficulty}</span>
                <span className={`badge ${test.published ? 'badge-solid' : 'badge-neutral'}`}>{test.published ? 'Published' : 'Draft'}</span>
            </div>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                <span className="t-small" style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}><BookOpen size={12} />{test.questions.length} questions</span>
                <span className="t-small" style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}><Clock size={12} />{test.duration} min</span>
            </div>
        </div>
        <div style={{ display: 'flex', gap: '0.375rem', flexShrink: 0 }} onClick={e => e.stopPropagation()}>
            <button className="btn btn-sm btn-ghost" onClick={onTogglePublish} title={test.published ? 'Unpublish' : 'Publish'} style={{ gap: '0.3rem' }}>
                {test.published ? <EyeOff size={13} /> : <Globe size={13} />}
                <span className="desktop-only">{test.published ? 'Unpublish' : 'Publish'}</span>
            </button>
            <button className="btn btn-sm btn-ghost" onClick={onDelete} style={{ color: 'var(--danger)' }} title="Delete">
                <Trash2 size={13} />
            </button>
            <button className="btn btn-sm btn-outline" onClick={onEdit} style={{ gap: '0.3rem' }}>
                <Edit2 size={12} /> Edit
            </button>
        </div>
        <ChevronRight size={16} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
    </div>
);

// ─── Main Admin Dashboard ─────────────────────────────────────────────────────
const AdminDashboard: React.FC = () => {
    const navigate = useNavigate();
    const { tests, deleteTest, publishTest, unpublishTest } = useTests();
    const [showCreate, setShowCreate] = useState(false);

    const published = tests.filter(t => t.published).length;
    const totalQ = tests.reduce((acc, t) => acc + t.questions.length, 0);

    return (
        <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
            <Navbar />
            <main className="container" style={{ paddingTop: '1.5rem', paddingBottom: '4rem' }}>

                {/* Header */}
                <div className="anim-fade-up" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                            <div style={{ width: '24px', height: '24px', background: 'var(--accent)', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <Shield size={13} color="var(--accent-fg)" strokeWidth={2.5} />
                            </div>
                            <span className="t-micro" style={{ color: 'var(--text-muted)' }}>Admin Panel</span>
                        </div>
                        <h1 className="t-h1">Assessments</h1>
                    </div>
                    <button className="btn btn-md btn-primary hover-glow" style={{ gap: '0.5rem' }} onClick={() => setShowCreate(true)}>
                        <Plus size={16} /> New Assessment
                    </button>
                </div>

                {/* Stats */}
                <div className="anim-fade-up" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.625rem', marginBottom: '1.5rem' }}>
                    {[
                        { icon: BookOpen, label: 'Total Tests', value: String(tests.length) },
                        { icon: Globe, label: 'Published', value: String(published) },
                        { icon: BarChart2, label: 'Total Questions', value: String(totalQ) },
                    ].map(({ icon: Icon, label, value }) => (
                        <div key={label} className="card hover-antigravity" style={{ padding: '0.875rem 1rem', display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                            <div style={{ width: '32px', height: '32px', borderRadius: '7px', background: 'var(--surface-raised)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                <Icon size={15} style={{ color: 'var(--text-2)' }} />
                            </div>
                            <div>
                                <p className="t-micro" style={{ color: 'var(--text-muted)', marginBottom: '2px' }}>{label}</p>
                                <p style={{ fontWeight: 900, fontSize: '1.3rem', letterSpacing: '-0.03em', color: 'var(--text)', lineHeight: 1 }}>{value}</p>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Tests list */}
                <div className="anim-fade-up" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <p className="label" style={{ color: 'var(--text-muted)', marginBottom: '0.375rem' }}>{tests.length} assessment{tests.length !== 1 ? 's' : ''}</p>
                    {tests.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '4rem 1rem', color: 'var(--text-muted)' }}>
                            <BookOpen size={48} className="antigravity" style={{ margin: '0 auto 1rem', color: 'var(--accent)', opacity: 0.8 }} />
                            <p className="t-h3">No assessments yet</p>
                            <p className="t-body" style={{ margin: '0.5rem 0 1.5rem' }}>Create your first assessment to get started.</p>
                            <button className="btn btn-md btn-primary hover-glow" onClick={() => setShowCreate(true)}>Create Assessment</button>
                        </div>
                    ) : (
                        tests.map(test => (
                            <TestRow
                                key={test.id}
                                test={test}
                                onEdit={() => navigate(`/admin/test/${test.id}`)}
                                onDelete={() => { if (confirm(`Delete "${test.title}"?`)) deleteTest(test.id); }}
                                onTogglePublish={() => test.published ? unpublishTest(test.id) : publishTest(test.id)}
                            />
                        ))
                    )}
                </div>
            </main>

            {showCreate && (
                <CreateModal
                    onClose={() => setShowCreate(false)}
                    onCreate={(id) => { setShowCreate(false); navigate(`/admin/test/${id}`); }}
                />
            )}

            <style>{`@media(max-width:767px){.desktop-only{display:none}}`}</style>
        </div>
    );
};

export default AdminDashboard;
