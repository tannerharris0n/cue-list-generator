import { useState } from 'react';
import { useTheme } from './App';
import { fonts } from './theme';
import { getByoKey, setByoKey, getModel, setModel, getServerConfig } from './api';

const MODELS = [
  { id: 'claude-sonnet-4-20250514', label: 'Claude Sonnet 4', hint: 'recommended — balanced quality and speed' },
  { id: 'claude-opus-4-20250514', label: 'Claude Opus 4', hint: 'highest quality, slower, more expensive' },
  { id: 'claude-3-5-haiku-latest', label: 'Claude Haiku 3.5', hint: 'fastest, cheapest, less detail' },
];

export default function Settings() {
  const { theme: T, themeName, setThemeName } = useTheme();
  const [key, setKey] = useState(getByoKey());
  const [model, setModelState] = useState(getModel());
  const [saved, setSaved] = useState('');
  const cfg = getServerConfig();

  const saveKey = () => {
    setByoKey(key.trim());
    setSaved('key');
    setTimeout(() => setSaved(''), 1600);
  };
  const clearKey = () => {
    setByoKey('');
    setKey('');
    setSaved('cleared');
    setTimeout(() => setSaved(''), 1600);
  };
  const saveModel = (m) => {
    setModelState(m);
    setModel(m);
    setSaved('model');
    setTimeout(() => setSaved(''), 1600);
  };

  const section = {
    background: T.surface, border: `1px solid ${T.border}`,
    borderRadius: '14px', padding: '24px 26px', marginBottom: '16px',
  };
  const label = {
    fontSize: '11px', fontWeight: '600', color: T.textDim,
    letterSpacing: '0.6px', textTransform: 'uppercase',
    fontFamily: fonts.mono, marginBottom: '6px',
  };
  const input = {
    width: '100%', padding: '12px 14px',
    background: T.bg, border: `1px solid ${T.border}`,
    borderRadius: '10px', color: T.text, fontSize: '13px',
    fontFamily: fonts.mono,
  };

  return (
    <div style={{ maxWidth: '760px', margin: '0 auto', padding: '40px 24px 80px' }}>
      <h1 style={{ fontSize: '22px', fontWeight: '600', color: T.text, margin: '0 0 6px' }}>Settings</h1>
      <p style={{ fontSize: '13px', color: T.textDim, margin: '0 0 24px' }}>
        Mode: <span style={{ fontFamily: fonts.mono, color: T.accent }}>
          {cfg.gated ? 'gated' : 'open'}
        </span>
        {' · '}server key: <span style={{ fontFamily: fonts.mono, color: cfg.serverHasKey ? T.green : T.amber }}>
          {cfg.serverHasKey ? 'configured' : 'not configured'}
        </span>
      </p>

      {/* Appearance */}
      <div style={section}>
        <div style={{ ...label, marginBottom: '12px' }}>Appearance</div>
        <p style={{ fontSize: '13px', color: T.textBody, margin: '0 0 14px', lineHeight: '1.55' }}>
          Dark mode is default (you probably work in a booth). Light mode is here for daytime planning.
          Print view always forces light regardless of this setting.
        </p>
        <div style={{ display: 'flex', gap: '8px' }}>
          {['dark', 'light'].map(n => (
            <button key={n} onClick={() => setThemeName(n)}
              style={{
                padding: '10px 18px',
                background: themeName === n ? T.accent : T.surfaceAlt,
                color: themeName === n ? T.textInverse : T.textDim,
                border: `1px solid ${themeName === n ? T.accent : T.border}`,
                borderRadius: '8px', fontSize: '13px', fontWeight: '600',
                cursor: 'pointer', textTransform: 'capitalize',
              }}>{n}</button>
          ))}
        </div>
      </div>

      {/* Model */}
      <div style={section}>
        <div style={{ ...label, marginBottom: '12px' }}>Model</div>
        <p style={{ fontSize: '13px', color: T.textBody, margin: '0 0 14px', lineHeight: '1.55' }}>
          Sonnet 4 is the recommended pick for cue stack generation. Opus 4 is noticeably better at long,
          tightly-scripted theatre rigs but costs more and runs slower.
        </p>
        <div style={{ display: 'grid', gap: '8px' }}>
          {MODELS.map(m => {
            const active = m.id === model;
            return (
              <button key={m.id} onClick={() => saveModel(m.id)}
                style={{
                  textAlign: 'left',
                  padding: '12px 14px',
                  background: active ? T.accentDim : T.surfaceAlt,
                  border: `1px solid ${active ? T.accentBorder : T.border}`,
                  color: T.text, borderRadius: '10px', cursor: 'pointer',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px',
                }}>
                <div>
                  <div style={{ fontSize: '13px', fontWeight: '600', color: active ? T.accent : T.text }}>
                    {m.label}
                  </div>
                  <div style={{ fontSize: '11px', color: T.textDim, marginTop: '2px' }}>{m.hint}</div>
                </div>
                {active && <span style={{ fontSize: '11px', color: T.accent, fontFamily: fonts.mono }}>ACTIVE</span>}
              </button>
            );
          })}
        </div>
        {saved === 'model' && <p style={{ fontSize: '11px', color: T.green, marginTop: '8px' }}>Saved.</p>}
      </div>

      {/* BYO Key */}
      <div style={section}>
        <div style={{ ...label, marginBottom: '12px' }}>Bring your own Anthropic API key</div>
        <p style={{ fontSize: '13px', color: T.textBody, margin: '0 0 14px', lineHeight: '1.55' }}>
          Paste a key from{' '}
          <a href="https://console.anthropic.com/" target="_blank" rel="noopener noreferrer"
             style={{ color: T.accent, borderBottom: `1px dashed ${T.accentBorder}` }}>
            console.anthropic.com
          </a>{' '}
          to skip the server proxy entirely. The key is stored only in your browser's
          localStorage and sent directly to Anthropic. Use this if you're self-hosting,
          or if the public instance is rate-limited.
        </p>
        <input
          type="password" value={key}
          onChange={e => setKey(e.target.value)}
          placeholder="sk-ant-..."
          style={input}
        />
        <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
          <button onClick={saveKey} disabled={!key.trim()}
            style={{
              padding: '9px 16px', background: key.trim() ? T.accent : T.surfaceAlt,
              color: key.trim() ? T.textInverse : T.textFaint,
              border: 'none', borderRadius: '8px', fontSize: '13px', fontWeight: '600',
              cursor: key.trim() ? 'pointer' : 'not-allowed',
            }}>Save key</button>
          {getByoKey() && (
            <button onClick={clearKey} style={{
              padding: '9px 16px', background: T.surfaceAlt,
              border: `1px solid ${T.border}`, color: T.red,
              borderRadius: '8px', fontSize: '13px', fontWeight: '500', cursor: 'pointer',
            }}>Clear stored key</button>
          )}
        </div>
        {saved === 'key' && <p style={{ fontSize: '11px', color: T.green, marginTop: '8px' }}>Saved. Future requests will use your key.</p>}
        {saved === 'cleared' && <p style={{ fontSize: '11px', color: T.amber, marginTop: '8px' }}>Cleared. Reverting to server proxy.</p>}
      </div>

      {/* About */}
      <div style={section}>
        <div style={{ ...label, marginBottom: '12px' }}>About</div>
        <p style={{ fontSize: '13px', color: T.textBody, margin: '0 0 8px', lineHeight: '1.55' }}>
          Cue List Generator is an open-source tool for live event lighting designers. Built by
          Tanner Harrison at NW Lighting.
        </p>
        <p style={{ fontSize: '12px', color: T.textDim, margin: 0, lineHeight: '1.55' }}>
          The cue stack this tool generates is a starting point. The desk is still where the show
          comes alive.
        </p>
      </div>
    </div>
  );
}
