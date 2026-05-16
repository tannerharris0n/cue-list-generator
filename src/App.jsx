import { useState, useEffect, createContext, useContext } from 'react';
import { Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';
import { fetchConfig, checkAuth, login, logout, getServerConfig, getByoKey } from './api';
import { THEMES, getStoredTheme, setStoredTheme, fonts, baseStyles } from './theme';
import CueListGenerator from './CueListGenerator';
import Settings from './Settings';

// ── THEME CONTEXT ────────────────────────────────────────────
const ThemeContext = createContext({ theme: THEMES.dark, themeName: 'dark', setThemeName: () => {} });
export function useTheme() { return useContext(ThemeContext); }

function ThemeProvider({ children }) {
  const [themeName, setNameState] = useState(getStoredTheme());
  const setThemeName = (n) => { setNameState(n); setStoredTheme(n); };
  const T = THEMES[themeName] || THEMES.dark;
  return (
    <ThemeContext.Provider value={{ theme: T, themeName, setThemeName }}>
      <style>{baseStyles(T)}</style>
      {children}
    </ThemeContext.Provider>
  );
}

// ── LOGIN ────────────────────────────────────────────────────
function LoginGate({ onLogin }) {
  const { theme: T } = useTheme();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [attempts, setAttempts] = useState(0);

  const handleSubmit = async () => {
    if (!password || loading) return;
    setLoading(true); setError('');
    const result = await login(password);
    setLoading(false);
    if (result.ok) onLogin();
    else { setAttempts(a => a + 1); setError(result.error); setPassword(''); }
  };

  return (
    <div style={{ background: T.bg, minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: fonts.body, padding: '20px' }}>
      <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: '16px', padding: '44px 36px', width: '380px', maxWidth: '100%', textAlign: 'center', boxShadow: '0 4px 24px rgba(0,0,0,0.18)' }}>
        <div style={{ fontSize: '28px', marginBottom: '14px' }}>🎚️</div>
        <h1 style={{ fontSize: '20px', fontWeight: '600', color: T.text, margin: '0 0 6px', letterSpacing: '-0.2px' }}>Cue List Generator</h1>
        <p style={{ fontSize: '13px', color: T.textDim, margin: '0 0 28px', lineHeight: '1.5' }}>Private instance. Enter password to continue.</p>
        <input
          type="password" value={password} onChange={e => setPassword(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSubmit()}
          placeholder="Password" autoFocus disabled={attempts >= 5}
          style={{ width: '100%', padding: '12px 14px', background: T.bg, border: `1px solid ${error ? T.red : T.border}`, borderRadius: '10px', color: T.text, fontSize: '14px', fontFamily: fonts.body, marginBottom: '12px' }}
        />
        <button onClick={handleSubmit} disabled={loading || !password || attempts >= 5}
          style={{
            width: '100%', padding: '12px', background: attempts >= 5 ? T.textFaint : T.accent,
            color: T.textInverse, border: 'none', borderRadius: '10px', fontSize: '14px',
            fontWeight: '600', fontFamily: fonts.body, cursor: attempts >= 5 ? 'not-allowed' : 'pointer',
          }}>
          {loading ? 'Verifying...' : attempts >= 5 ? 'Locked — try again later' : 'Sign in'}
        </button>
        {error && <p style={{ fontSize: '12px', color: T.red, marginTop: '12px' }}>{error}</p>}
      </div>
    </div>
  );
}

// ── NAV ──────────────────────────────────────────────────────
function Nav({ onLogout, gated }) {
  const { theme: T, themeName, setThemeName } = useTheme();
  const location = useLocation();
  const onSettings = location.pathname.startsWith('/settings');

  return (
    <div className="no-print" style={{
      background: T.surface, borderBottom: `1px solid ${T.border}`,
      padding: '0 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      height: '54px', position: 'sticky', top: 0, zIndex: 20,
    }}>
      <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <span style={{
          width: '26px', height: '26px', borderRadius: '6px',
          background: T.accent, display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '14px',
        }}>🎚️</span>
        <span style={{ fontSize: '15px', fontWeight: '700', color: T.text, letterSpacing: '-0.2px' }}>Cue List Generator</span>
        <span style={{
          fontSize: '10px', color: T.textFaint, fontFamily: fonts.mono,
          padding: '2px 6px', border: `1px solid ${T.border}`, borderRadius: '4px',
          letterSpacing: '0.3px',
        }}>BETA</span>
      </Link>
      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
        <button onClick={() => setThemeName(themeName === 'dark' ? 'light' : 'dark')}
          title={themeName === 'dark' ? 'Switch to light' : 'Switch to dark'}
          style={{
            background: T.surfaceAlt, border: `1px solid ${T.border}`, color: T.textDim,
            padding: '6px 10px', fontSize: '13px', borderRadius: '8px', cursor: 'pointer',
          }}>{themeName === 'dark' ? '☀' : '☾'}</button>
        <Link to="/settings" style={{
          background: onSettings ? T.accentDim : T.surfaceAlt,
          border: `1px solid ${onSettings ? T.accentBorder : T.border}`,
          color: onSettings ? T.accent : T.textDim,
          padding: '6px 12px', fontSize: '13px', borderRadius: '8px',
          fontFamily: fonts.body, fontWeight: '500',
        }}>Settings</Link>
        {gated && (
          <button onClick={onLogout} style={{
            background: T.surfaceAlt, border: `1px solid ${T.border}`, color: T.textDim,
            padding: '6px 12px', fontSize: '13px', fontFamily: fonts.body, borderRadius: '8px',
            cursor: 'pointer', fontWeight: '500',
          }}>Sign out</button>
        )}
      </div>
    </div>
  );
}

// ── SHELL ────────────────────────────────────────────────────
function AppShell({ onLogout, gated }) {
  const { theme: T } = useTheme();
  return (
    <div style={{ background: T.bg, minHeight: '100vh', fontFamily: fonts.body, color: T.text }}>
      <Nav onLogout={onLogout} gated={gated} />
      <Routes>
        <Route path="/" element={<CueListGenerator />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </div>
  );
}

function Loading() {
  const { theme: T } = useTheme();
  return (
    <div style={{ background: T.bg, minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: '28px', height: '28px', border: `3px solid ${T.border}`, borderTop: `3px solid ${T.accent}`, borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
    </div>
  );
}

// ── ROOT ─────────────────────────────────────────────────────
function AppInner() {
  const [bootState, setBootState] = useState('loading'); // loading | needs-login | ready
  const [gated, setGated] = useState(false);

  useEffect(() => {
    (async () => {
      const cfg = await fetchConfig();
      setGated(cfg.gated);
      if (!cfg.gated) { setBootState('ready'); return; }
      const ok = await checkAuth();
      // If gated and no server key but user has BYO key, they can still proceed.
      // But auth-gated server endpoints will fail without login — if user has BYO,
      // they bypass /api/claude entirely so login is optional.
      if (ok) setBootState('ready');
      else if (getByoKey()) setBootState('ready'); // BYO bypass
      else setBootState('needs-login');
    })();
  }, []);

  if (bootState === 'loading') return <Loading />;
  if (bootState === 'needs-login') return <LoginGate onLogin={() => setBootState('ready')} />;
  return <AppShell gated={gated} onLogout={async () => { await logout(); setBootState('needs-login'); }} />;
}

export default function App() {
  return (
    <ThemeProvider>
      <AppInner />
    </ThemeProvider>
  );
}
