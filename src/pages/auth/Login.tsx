import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Shield, ShieldAlert, Eye, EyeOff, ArrowRight, Moon, Sun } from 'lucide-react';
import { useAuth, Role } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

const Login: React.FC = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { login } = useAuth();
    const { theme, toggle } = useTheme();

    const from = (location.state as { from?: { pathname: string } })?.from?.pathname;

    const [role, setRole] = useState<Role>('student');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPw, setShowPw] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        // Tiny delay so it feels real
        await new Promise(r => setTimeout(r, 600));
        const result = login(email, password, role);
        setLoading(false);
        if (!result.success) { setError(result.error ?? 'Login failed.'); return; }
        // Redirect: admin → /admin, student → /, or back to where they came from
        const dest = from && from !== '/login' ? from : (role === 'admin' ? '/admin' : '/');
        navigate(dest, { replace: true });
    };

    const fillDemo = () => {
        if (role === 'admin') { setEmail('admin@etester.com'); setPassword('admin123'); }
        else { setEmail(''); setPassword(''); }
    };

    return (
        <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', flexDirection: 'column' }}>
            {/* Top bar */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem 1.5rem', borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <div style={{ width: '26px', height: '26px', background: 'var(--accent)', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Shield size={14} color="var(--accent-fg)" strokeWidth={2.5} />
                    </div>
                    <span style={{ fontWeight: 900, fontSize: '0.95rem', letterSpacing: '-0.03em', color: 'var(--text)' }}>Etester</span>
                </div>
                <button className="icon-btn" onClick={toggle} aria-label="Toggle theme">
                    {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
                </button>
            </div>

            {/* Center content */}
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem 1rem' }}>
                <div className="anim-fade-up" style={{ width: '100%', maxWidth: '400px' }}>

                    {/* Role Selector */}
                    <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '2rem', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '10px', padding: '4px' }}>
                        {(['student', 'admin'] as Role[]).map(r => (
                            <button key={r} onClick={() => { setRole(r); setError(''); fillDemo(); }}
                                style={{
                                    flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
                                    padding: '0.625rem', borderRadius: '7px', border: 'none', cursor: 'pointer',
                                    fontFamily: 'Manrope, sans-serif', fontWeight: 700, fontSize: '0.875rem',
                                    background: role === r ? 'var(--accent)' : 'transparent',
                                    color: role === r ? 'var(--accent-fg)' : 'var(--text-muted)',
                                    transition: 'all 0.2s ease',
                                }}>
                                {r === 'admin' ? <ShieldAlert size={15} /> : <Shield size={15} />}
                                {r === 'admin' ? 'Admin' : 'Student'}
                            </button>
                        ))}
                    </div>

                    {/* Heading */}
                    <div style={{ marginBottom: '1.75rem' }}>
                        <h1 className="t-h1" style={{ marginBottom: '0.375rem' }}>
                            {role === 'admin' ? 'Admin Login' : 'Student Login'}
                        </h1>
                        <p className="t-body">
                            {role === 'admin'
                                ? 'Sign in to manage assessments and view results.'
                                : 'Sign in to access your proctored assessments.'}
                        </p>
                    </div>

                    {/* Form */}
                    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <div>
                            <label className="label" htmlFor="email" style={{ display: 'block', marginBottom: '0.375rem' }}>Email</label>
                            <input id="email" type="email" className="input" placeholder="you@example.com"
                                value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" autoFocus />
                        </div>

                        <div>
                            <label className="label" htmlFor="password" style={{ display: 'block', marginBottom: '0.375rem' }}>Password</label>
                            <div style={{ position: 'relative' }}>
                                <input id="password" type={showPw ? 'text' : 'password'} className="input"
                                    placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)}
                                    required autoComplete="current-password" style={{ paddingRight: '2.75rem' }} />
                                <button type="button" onClick={() => setShowPw(p => !p)}
                                    style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 0, display: 'flex' }}>
                                    {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>
                        </div>

                        {error && (
                            <div style={{ padding: '0.625rem 0.875rem', background: 'var(--danger-bg)', border: '1px solid var(--danger)', borderRadius: '7px', fontSize: '13px', fontWeight: 600, color: 'var(--danger)' }}>
                                {error}
                            </div>
                        )}

                        <button type="submit" className="btn btn-lg btn-primary hover-glow" style={{ width: '100%', marginTop: '0.25rem', gap: '0.5rem' }} disabled={loading}>
                            {loading ? (
                                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <span style={{ width: '16px', height: '16px', borderRadius: '50%', border: '2px solid var(--accent-fg)', borderTopColor: 'transparent', animation: 'spin 0.7s linear infinite', display: 'inline-block' }} />
                                    Signing in…
                                </span>
                            ) : (
                                <><span>Sign In</span><ArrowRight size={16} /></>
                            )}
                        </button>
                    </form>

                    {/* Demo hint */}
                    {role === 'admin' && (
                        <div style={{ marginTop: '1rem', padding: '0.625rem 0.875rem', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '7px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600 }}>
                            Demo admin — <span style={{ fontFamily: 'JetBrains Mono, monospace', color: 'var(--text-2)' }}>admin@etester.com</span> / <span style={{ fontFamily: 'JetBrains Mono, monospace', color: 'var(--text-2)' }}>admin123</span>
                        </div>
                    )}

                    {/* Switch to signup */}
                    <p className="t-small" style={{ textAlign: 'center', color: 'var(--text-muted)', marginTop: '1.5rem' }}>
                        Don't have an account?{' '}
                        <Link to="/signup" style={{ color: 'var(--text)', fontWeight: 700, textDecoration: 'none' }}>
                            Create one
                        </Link>
                    </p>
                </div>
            </div>

            <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        </div>
    );
};

export default Login;
