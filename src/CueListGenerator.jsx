// ╔══════════════════════════════════════════════════════════════╗
// ║  CUE LIST GENERATOR v1.0                                     ║
// ║                                                              ║
// ║  Console-family-aware starter cue stacks for working LDs.    ║
// ║  Input: event timeline + rig + look intent + console.        ║
// ║  Output: numbered cue list, group/palette suggestions,       ║
// ║  pre-show checklist, run notes, optional safety cues, and    ║
// ║  console-specific syntax hints. Printable cue sheet via      ║
// ║  window.print() with print-only CSS.                         ║
// ║                                                              ║
// ║  History: last 25 in localStorage. No backend persistence.   ║
// ╚══════════════════════════════════════════════════════════════╝

import { useState, useEffect, useRef, useMemo } from 'react';
import { useTheme } from './App';
import { fonts } from './theme';
import { callClaude } from './api';

// ─── EVENT TYPES ──────────────────────────────────────────────
const EVENT_TYPES = [
  'Corporate keynote',
  'Concert',
  'Theatre',
  'Wedding',
  'Worship service',
  'Conference panel',
  'Awards show',
  'Fashion show',
  'Sports broadcast',
  'Dance recital',
];

// ─── CONSOLE FAMILIES ─────────────────────────────────────────
// Each entry drives prompt guidance for cue numbering, terminology,
// and command syntax hints. `numberingHint` is shown beneath the
// chip and embedded in the system prompt as an example.
const CONSOLES = [
  {
    id: 'eos',
    label: 'ETC Eos family',
    sublabel: 'Eos, Ti, Element, Gio',
    numberingHint: '1, 1.5, 2, 2.5 (decimals OK)',
    terms: 'cues, palettes (intensity / color / focus / beam), groups, magic sheets, sub bumps',
    syntaxExample: 'Group 1 + Group 5 At Color Palette 3 Time 5 Enter',
  },
  {
    id: 'colorsource',
    label: 'ETC ColorSource',
    sublabel: 'AV / smaller rigs',
    numberingHint: '1, 2, 3 (whole numbers preferred)',
    terms: 'cues, presets, groups, faders',
    syntaxExample: 'Group 1 At Full Enter',
  },
  {
    id: 'ma2',
    label: 'MA2',
    sublabel: 'grandMA2 / onPC',
    numberingHint: '1, 2, 3 (cue list executor)',
    terms: 'sequences, executors, presets (PoolType.PoolNumber), groups, view buttons',
    syntaxExample: 'Group 1 At Preset 4.3 Fade 5',
  },
  {
    id: 'ma3',
    label: 'MA3',
    sublabel: 'grandMA3',
    numberingHint: '1, 2, 3 (sequence + cue)',
    terms: 'sequences, cues, presets (PoolType.PoolNumber), groups, phasers',
    syntaxExample: 'Group 1 At Preset Color 3 Fade 5',
  },
  {
    id: 'avolites',
    label: 'Avolites',
    sublabel: 'Diamond, Tiger, Quartz',
    numberingHint: '1, 2, 3 (cuelist > cue)',
    terms: 'palettes, playbacks, cuelists, key macros',
    syntaxExample: 'Group "FOH Movers" @ Color Palette "Amber" Fade 5',
  },
  {
    id: 'hog4',
    label: 'Hog 4',
    sublabel: 'High End Systems',
    numberingHint: '1/1, 1/2, 1/3 (list/cue)',
    terms: 'palettes, cuelists, scenes, comments',
    syntaxExample: 'Group 1 Color Palette 3 Time 5 Enter',
  },
  {
    id: 'chamsys',
    label: 'Chamsys MagicQ',
    sublabel: 'MagicQ / MQ desks',
    numberingHint: '1, 2, 3 (cuestack > cue)',
    terms: 'palettes, playbacks, cue stacks, intensity master',
    syntaxExample: 'Group 1 @ Palette "Amber" T 5',
  },
  {
    id: 'onyx',
    label: 'Onyx (Obsidian)',
    sublabel: 'formerly Martin M-PC',
    numberingHint: '1, 2, 3 (cuelist)',
    terms: 'presets, cuelists, executors, groups',
    syntaxExample: 'Group 1 @ Preset "Amber" Fade 5',
  },
  {
    id: 'generic',
    label: 'Generic',
    sublabel: 'no console-specific syntax',
    numberingHint: '1, 2, 3',
    terms: 'cues, groups, looks',
    syntaxExample: null,
  },
];

// ─── STYLE NOTES (multi-select chips) ─────────────────────────
const STYLE_NOTES = [
  { id: 'theatrical', label: 'Theatrical', hint: 'motivated, slow fades' },
  { id: 'broadcast', label: 'Broadcast-friendly', hint: '5600K key, even faces' },
  { id: 'edm', label: 'EDM / high-energy', hint: 'punchy, beat-driven' },
  { id: 'intimate', label: 'Intimate / club', hint: 'low intensity, deep color' },
  { id: 'corporate', label: 'Corporate-clean', hint: 'white wash, restrained' },
  { id: 'dramatic', label: 'Dramatic / cinematic', hint: 'high contrast, motivated' },
  { id: 'worship', label: 'Worship / contemplative', hint: 'soft builds, ambient' },
  { id: 'concert', label: 'Concert / rock', hint: 'big looks, audience awareness' },
  { id: 'dance', label: 'Dance', hint: 'high back, low front, contrast' },
];

// ─── STORAGE KEYS ─────────────────────────────────────────────
const FORM_LS = 'cuelist:form';
const HISTORY_LS = 'cuelist:history';
const MAX_HISTORY = 25;

// ─── DEFAULT FORM ─────────────────────────────────────────────
const DEFAULT_FORM = {
  event_type: 'Corporate keynote',
  event_type_other: '',
  console: 'eos',
  rig: '',
  palette: '',
  styles: ['corporate'],
  timeline: '',
  must_haves: '',
  safety_cues: false,
};

// ─── HELPERS ──────────────────────────────────────────────────
function loadLS(key, fallback) {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch { return fallback; }
}
function saveLS(key, data) { try { localStorage.setItem(key, JSON.stringify(data)); } catch {} }
function makeId() {
  try { return crypto.randomUUID(); } catch { return String(Date.now()) + Math.random().toString(36).slice(2, 8); }
}
function relativeTime(iso) {
  const s = Math.floor((Date.now() - new Date(iso)) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return Math.floor(s / 60) + 'm ago';
  if (s < 86400) return Math.floor(s / 3600) + 'h ago';
  if (s < 604800) return Math.floor(s / 86400) + 'd ago';
  return new Date(iso).toLocaleDateString();
}
function extractText(res) {
  return (res?.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n');
}
function parseJSON(text) {
  let s = (text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/i, '');
  const f = s.indexOf('{'), l = s.lastIndexOf('}');
  if (f >= 0 && l > f) s = s.slice(f, l + 1);
  return JSON.parse(s);
}

// ─── SYSTEM PROMPT ────────────────────────────────────────────
function buildSystemPrompt(form) {
  const console = CONSOLES.find(c => c.id === form.console) || CONSOLES[CONSOLES.length - 1];
  const eventType = form.event_type === 'Other' ? (form.event_type_other || 'Other') : form.event_type;
  const styles = form.styles.map(id => STYLE_NOTES.find(s => s.id === id)?.label).filter(Boolean).join(', ');

  const consoleBlock = `
TARGET CONSOLE: ${console.label}${console.sublabel ? ` (${console.sublabel})` : ''}
- Cue numbering convention: ${console.numberingHint}
- Terminology to use: ${console.terms}
${console.syntaxExample ? `- Example command syntax: ${console.syntaxExample}` : '- Generic mode: skip console-specific command syntax in output.'}
`.trim();

  const backupBlock = form.safety_cues
    ? `\nINCLUDE BACKUP / SAFETY CUES at the end of the stack:
- A panic / abort-to-house cue (lights up, full stage open white, ~3s fade)
- A blackout cue (snap)
- An emergency house lights cue
Number these in a parked range (e.g., 901, 902, 903 — or list-equivalent on your console) and label them clearly (PANIC, BLACKOUT, HOUSE). Put them in the backup_cues array, NOT in the main cues array.`
    : '\nDo NOT include backup/safety cues. The user did not request them. backup_cues = null.';

  const consoleSyntaxBlock = console.id === 'generic'
    ? 'console_syntax_tips MUST be null. Generic mode skips console-specific command syntax.'
    : `console_syntax_tips: provide 4 to 6 useful command-line incantations specific to THIS show — recoloring the cyc, calling up a group, fading the FOH movers, etc. Use the chosen console's actual syntax. Don't invent shortcuts. Examples: ${console.syntaxExample}.`;

  return `You are a working lighting designer with 12+ years in live event production. You speak the language of the desk. You know the cue stack you generate is a STARTING POINT — labels and times will get tweaked once the LD is in the room, but having a real starter saves hours.

SHOW BRIEF:
- Event type: ${eventType}
- Style notes: ${styles || '(none specified)'}
- Color palette intent: ${form.palette || '(unspecified)'}
- Rig (verbatim from user — DO NOT invent fixtures beyond this): ${form.rig || '(unspecified)'}
- Timeline / cue points (user's raw notes):
${form.timeline || '(none)'}
- Must-have cues (verbatim user requests — these MUST appear):
${form.must_haves || '(none)'}

${consoleBlock}

${backupBlock}

HARD RULES — non-negotiable:
- NO em dashes anywhere. Use commas, periods, parens, or colons.
- Do NOT invent fixture types beyond what the user described in the rig. If user says "12 Megapointes + 8 Source Four PARs", you have those fixtures only.
- Cue numbers MUST follow the chosen console's convention. If decimals are normal for the console (Eos), use them sparingly for inserted cues. If they're not (MA2, MA3, Hog 4), don't.
- Hog 4 numbering uses list/cue format like "1/1", "1/2", "1/3" — apply this if Hog 4 is selected.
- Fade times must be realistic:
   - Theatre / motivated looks: 3 to 7 seconds
   - Snap / bump: 0
   - Slow build / lift / sunrise: 15 to 60 seconds
   - Restore to neutral: 4 to 5 seconds typical
- Labels: <= 20 characters, desk-readable. Examples: "Pre-show", "Speaker in", "Snap blackout", "Q&A build". Title-case or shouty-case — designer's choice, but readable.
- When the user names specific gear (e.g., "Robe BMFL spots"), USE THAT GEAR in relevant cues. Don't substitute "movers" generically.
- Reference EVERY timeline point the user gave you. If they said "0:18 — speaker punchline blackout", there must be a cue at 0:18 that does that.
- Voice is practical, not academic. You're writing for someone who's going to read this on a tablet next to a console at 8:55 PM with the show starting at 9.

OUTPUT FORMAT — respond with ONLY valid JSON. No markdown fences. No preamble. No trailing prose.

{
  "show_title": "short label suitable for history sidebar — 3 to 6 words",
  "cues": [
    {
      "number": "1",          // string, console-formatted
      "label": "Pre-show",     // <=20 chars
      "fade": "3",             // string. Split times like "3/5". Snap = "0".
      "follow": null,          // string or null. e.g., "follow 5" or "wait 2"
      "description": "What the look IS — colors, fixtures involved, intensity ballpark.",
      "fixtures": "FOH movers + cyc PARs",
      "intent": "One line on what story this cue serves."
    }
  ],
  "groups": [
    { "number": "1", "name": "FOH Movers", "fixtures": "the 12 Megapointes from FOH-L1 to FOH-R6" }
  ],
  "palettes": [
    { "type": "color", "number": "1", "name": "Warm Amber", "values": "amber wash CTO 2700K equivalent, cyc PARs at 60%" }
  ],
  "preshow_checklist": [
    "Focus check: walk every position, verify pan/tilt and shutter cut",
    "Intensity check: bring each group to 50%, verify all fixtures present and dimming smoothly",
    "Comm check with FOH and follow-spot ops",
    "Confirm backup blackout cue is loaded and labelled"
  ],
  "run_notes": [
    "Speaker walks DSC at the 12-minute mark — follow with BMFL spot",
    "Cue 7 is the snap blackout for the punchline — be ready, no chatter on comm"
  ],
  "backup_cues": [
    { "number": "901", "label": "PANIC", "description": "Lights up — full stage open white, house at 50%, 3s fade" }
  ],
  "console_syntax_tips": [
    { "action": "Recolor cyc to deep blue", "syntax": "Group 5 At Color Palette 4 Time 5 Enter" }
  ]
}

NOTES:
- ${consoleSyntaxBlock}
- groups: 3 to 8 sensible groups based on the rig.
- palettes: 4 to 10 (mix of color, intensity, focus, beam where appropriate to the console).
- preshow_checklist: 4 to 8 items, practical and specific to this show.
- run_notes: 3 to 8 items, what to actually watch during the show.
- Number of cues should be proportional to the timeline given. A 5-line timeline produces ~10 to 18 cues. A 12-line timeline produces ~20 to 35.

Begin output with the opening { and end with the closing }. Output JSON only.`;
}

// ─── UI PRIMITIVES ────────────────────────────────────────────
function CopyBtn({ text, label = 'Copy', small = false }) {
  const { theme: T } = useTheme();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    if (!text) return;
    try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1400); } catch {}
  };
  return (
    <button onClick={copy} className="no-print" style={{
      background: copied ? T.greenDim : T.surfaceAlt,
      border: `1px solid ${copied ? T.greenBorder : T.border}`,
      color: copied ? T.green : T.textDim,
      padding: small ? '4px 10px' : '6px 12px',
      fontSize: small ? '11px' : '12px',
      fontFamily: fonts.body, fontWeight: '500', borderRadius: '6px',
      cursor: 'pointer', transition: 'all 0.15s',
      display: 'inline-flex', alignItems: 'center', gap: '5px',
    }}>{copied ? '✓ Copied' : '⧉ ' + label}</button>
  );
}

function Chip({ active, onClick, children, hint }) {
  const { theme: T } = useTheme();
  return (
    <button onClick={onClick} type="button" style={{
      padding: '8px 14px', borderRadius: '999px', fontSize: '13px',
      fontFamily: fonts.body, fontWeight: active ? '600' : '500',
      background: active ? T.accent : T.surface,
      color: active ? T.textInverse : T.textBody,
      border: `1px solid ${active ? T.accent : T.border}`,
      cursor: 'pointer', transition: 'all 0.15s', whiteSpace: 'nowrap',
      display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-start', gap: '2px',
    }}>
      <span>{children}</span>
      {hint && <span style={{ fontSize: '10px', opacity: active ? 0.85 : 0.7, fontWeight: '400' }}>{hint}</span>}
    </button>
  );
}

function Label({ children, optional }) {
  const { theme: T } = useTheme();
  return (
    <div style={{
      fontSize: '11px', fontWeight: '600', color: T.textDim,
      letterSpacing: '0.6px', textTransform: 'uppercase',
      fontFamily: fonts.mono, marginBottom: '8px',
      display: 'flex', alignItems: 'baseline', justifyContent: 'space-between',
    }}>
      <span>{children}</span>
      {optional && <span style={{ fontSize: '10px', color: T.textFaint, textTransform: 'none', letterSpacing: 0, fontFamily: fonts.body }}>optional</span>}
    </div>
  );
}

function SectionCard({ title, subtitle, children, action, accent }) {
  const { theme: T } = useTheme();
  return (
    <div style={{
      background: T.surface, border: `1px solid ${T.border}`,
      borderRadius: '14px', padding: '20px 22px', marginBottom: '14px',
      boxShadow: '0 1px 2px rgba(0,0,0,0.06)',
      borderLeft: accent ? `3px solid ${accent}` : `1px solid ${T.border}`,
    }}>
      <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '14px', gap: '12px', flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontSize: '11px', fontWeight: '600', color: accent || T.textDim, letterSpacing: '0.6px', textTransform: 'uppercase', fontFamily: fonts.mono }}>{title}</div>
          {subtitle && <div style={{ fontSize: '12px', color: T.textFaint, marginTop: '2px' }}>{subtitle}</div>}
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

// ─── HISTORY DRAWER ───────────────────────────────────────────
function HistoryDrawer({ history, onLoad, onDelete, open, onToggle }) {
  const { theme: T } = useTheme();
  return (
    <>
      <button onClick={onToggle} className="no-print" style={{
        position: 'fixed', top: '70px', right: '20px', zIndex: 30,
        background: T.surface, border: `1px solid ${T.border}`,
        padding: '8px 14px', fontSize: '12px', fontWeight: '500',
        borderRadius: '8px', cursor: 'pointer', fontFamily: fonts.body, color: T.textDim,
        boxShadow: '0 1px 3px rgba(0,0,0,0.12)',
      }}>📜 History {history.length > 0 && <span style={{ marginLeft: '4px', color: T.textFaint, fontFamily: fonts.mono }}>({history.length})</span>}</button>
      {open && (
        <>
          <div onClick={onToggle} className="no-print" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', zIndex: 40 }} />
          <div className="no-print" style={{
            position: 'fixed', top: 0, right: 0, bottom: 0, width: '400px', maxWidth: '92vw',
            background: T.surface, borderLeft: `1px solid ${T.border}`, zIndex: 41,
            overflowY: 'auto', padding: '22px', boxShadow: '-4px 0 20px rgba(0,0,0,0.25)',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div style={{ fontSize: '14px', fontWeight: '600', color: T.text }}>History</div>
              <button onClick={onToggle} style={{ background: 'transparent', border: 'none', fontSize: '20px', color: T.textDim, cursor: 'pointer' }}>×</button>
            </div>
            {history.length === 0 ? (
              <div style={{ fontSize: '13px', color: T.textFaint, padding: '20px 0', textAlign: 'center' }}>Nothing yet. Generate a cue stack.</div>
            ) : history.map(item => {
              const console = CONSOLES.find(c => c.id === item.form?.console);
              const eventType = item.form?.event_type === 'Other' ? item.form?.event_type_other : item.form?.event_type;
              return (
                <div key={item.id} style={{
                  background: T.surfaceAlt, border: `1px solid ${T.border}`,
                  borderRadius: '10px', padding: '12px', marginBottom: '10px',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px', marginBottom: '8px' }}>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontSize: '13px', fontWeight: '600', color: T.text, lineHeight: '1.3', overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                        {item.result?.show_title || '(untitled)'}
                      </div>
                      <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap', marginTop: '4px' }}>
                        <span style={{
                          fontSize: '10px', fontWeight: '600', color: T.accent,
                          background: T.accentDim, padding: '1px 6px', borderRadius: '4px',
                          fontFamily: fonts.mono,
                        }}>{console?.label || 'Generic'}</span>
                        <span style={{ fontSize: '10px', color: T.textFaint, fontFamily: fonts.mono }}>{eventType}</span>
                      </div>
                    </div>
                    <div style={{ fontSize: '10px', color: T.textFaint, fontFamily: fonts.mono, whiteSpace: 'nowrap' }}>{relativeTime(item.createdAt)}</div>
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button onClick={() => onLoad(item)} style={{
                      flex: 1, background: T.surface, border: `1px solid ${T.border}`, color: T.text,
                      padding: '5px', fontSize: '11px', fontWeight: '500', borderRadius: '6px',
                      cursor: 'pointer', fontFamily: fonts.body,
                    }}>Load</button>
                    <button onClick={() => onDelete(item.id)} style={{
                      background: T.surface, border: `1px solid ${T.border}`, color: T.red,
                      padding: '5px 10px', fontSize: '11px', fontWeight: '500', borderRadius: '6px',
                      cursor: 'pointer', fontFamily: fonts.body,
                    }}>×</button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}

// ─── CUE TABLE ────────────────────────────────────────────────
function CueTable({ cues }) {
  const { theme: T } = useTheme();
  if (!cues?.length) return null;

  const cellBase = {
    padding: '10px 12px', borderBottom: `1px solid ${T.border}`,
    fontSize: '13px', verticalAlign: 'top', color: T.textBody,
  };
  const headBase = {
    padding: '9px 12px', textAlign: 'left', fontSize: '11px',
    fontWeight: '600', color: T.textDim, letterSpacing: '0.5px',
    textTransform: 'uppercase', fontFamily: fonts.mono,
    background: T.surfaceAlt, borderBottom: `1px solid ${T.border}`,
    position: 'sticky', top: 0, zIndex: 1,
  };
  const monoCell = { ...cellBase, fontFamily: fonts.mono, color: T.text };

  return (
    <div style={{ overflowX: 'auto', maxHeight: '70vh', overflowY: 'auto', border: `1px solid ${T.border}`, borderRadius: '10px' }}>
      <table className="print-table" style={{
        width: '100%', borderCollapse: 'collapse',
        fontFamily: fonts.body,
        minWidth: '900px',
      }}>
        <thead>
          <tr>
            <th style={{ ...headBase, width: '70px' }}>Cue #</th>
            <th style={{ ...headBase, width: '140px' }}>Label</th>
            <th style={{ ...headBase, width: '70px' }}>Fade</th>
            <th style={{ ...headBase, width: '90px' }}>Follow/Wait</th>
            <th style={{ ...headBase, minWidth: '240px' }}>Description</th>
            <th style={{ ...headBase, width: '160px' }}>Fixtures</th>
            <th style={{ ...headBase, minWidth: '180px' }}>Intent</th>
          </tr>
        </thead>
        <tbody>
          {cues.map((c, i) => (
            <tr key={i} style={{ background: i % 2 ? T.surface : T.surfaceAlt }}>
              <td className="print-mono" style={monoCell}>{c.number}</td>
              <td style={{ ...cellBase, fontWeight: '600', color: T.text }}>{c.label}</td>
              <td className="print-mono" style={monoCell}>{c.fade}</td>
              <td className="print-mono" style={{ ...monoCell, color: c.follow ? T.amber : T.textFaint }}>{c.follow || '—'}</td>
              <td style={cellBase}>{c.description}</td>
              <td style={{ ...cellBase, color: T.textDim, fontStyle: 'italic' }}>{c.fixtures}</td>
              <td style={{ ...cellBase, color: T.textDim }}>{c.intent}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── CUE TABLE TO PLAIN TEXT (for copy) ───────────────────────
function cuesToText(cues) {
  if (!cues?.length) return '';
  const lines = [];
  lines.push(['Cue', 'Label', 'Fade', 'Follow', 'Description', 'Fixtures', 'Intent'].join('\t'));
  cues.forEach(c => {
    lines.push([c.number, c.label, c.fade, c.follow || '', c.description, c.fixtures, c.intent].join('\t'));
  });
  return lines.join('\n');
}

// ─── FORM ─────────────────────────────────────────────────────
function FormPanel({ form, setForm, onSubmit, loading }) {
  const { theme: T } = useTheme();
  const isOther = form.event_type === 'Other';
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const toggleStyle = (id) => set('styles', form.styles.includes(id) ? form.styles.filter(s => s !== id) : [...form.styles, id]);

  const textarea = {
    width: '100%', padding: '12px 14px',
    background: T.bg, border: `1px solid ${T.border}`,
    borderRadius: '10px', color: T.text, fontSize: '13px',
    fontFamily: fonts.body, lineHeight: '1.55', resize: 'vertical',
  };

  return (
    <div style={{ display: 'grid', gap: '14px' }}>
      {/* Event type */}
      <SectionCard title="Show context" subtitle="What is this?" accent={T.accent}>
        <Label>Event type</Label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: isOther ? '10px' : 0 }}>
          {EVENT_TYPES.map(t => (
            <Chip key={t} active={form.event_type === t} onClick={() => set('event_type', t)}>{t}</Chip>
          ))}
          <Chip active={isOther} onClick={() => set('event_type', 'Other')}>Other</Chip>
        </div>
        {isOther && (
          <input
            type="text" value={form.event_type_other}
            onChange={e => set('event_type_other', e.target.value)}
            placeholder="Describe the event"
            style={{ ...textarea, padding: '10px 12px' }}
          />
        )}

        <div style={{ height: '16px' }} />

        <Label>Console family</Label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {CONSOLES.map(c => (
            <Chip key={c.id} active={form.console === c.id} onClick={() => set('console', c.id)} hint={c.sublabel}>{c.label}</Chip>
          ))}
        </div>
        <div style={{ marginTop: '8px', fontSize: '11px', color: T.textFaint, fontFamily: fonts.mono }}>
          Numbering: {CONSOLES.find(c => c.id === form.console)?.numberingHint}
        </div>

        <div style={{ height: '16px' }} />

        <Label>Rig description</Label>
        <textarea
          rows={4} value={form.rig}
          onChange={e => set('rig', e.target.value)}
          placeholder='e.g., "12 Robe Megapointes FOH at positions FOH-L1 through FOH-R6, 8 ETC Source Four PARs upstage cyc, 6 Chauvet COLORado Solo strips at floor, 4 Robe BMFL Spots side, 2 hazers"'
          style={textarea}
        />
        <div style={{ marginTop: '6px', fontSize: '11px', color: T.textFaint, lineHeight: '1.5' }}>
          Be specific. Fixture types, counts, and positions help the model place cues correctly.
        </div>
      </SectionCard>

      {/* Look intent */}
      <SectionCard title="Look intent" subtitle="What should the show feel like?" accent={T.purple}>
        <Label>Color palette intent</Label>
        <textarea
          rows={3} value={form.palette}
          onChange={e => set('palette', e.target.value)}
          placeholder='e.g., "Warm amber wash (CTO 2700K equivalent) for pre-show, deep blue + magenta wash for VIP entrance, white wash for keynote, amber/red wash for awards reveal"'
          style={textarea}
        />

        <div style={{ height: '16px' }} />

        <Label>Style notes</Label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {STYLE_NOTES.map(s => (
            <Chip key={s.id} active={form.styles.includes(s.id)} onClick={() => toggleStyle(s.id)} hint={s.hint}>{s.label}</Chip>
          ))}
        </div>
      </SectionCard>

      {/* Timeline */}
      <SectionCard title="Timeline" subtitle="The shape of the show, line by line" accent={T.green}>
        <Label>Cue points</Label>
        <textarea
          rows={10} value={form.timeline}
          onChange={e => set('timeline', e.target.value)}
          placeholder={`-10 min: pre-show, doors open, audience arriving
0:00: house to half, walk-in music starts
0:02: lights out, video roll
0:04: snap to keynote look as speaker enters
0:30: gentle build to Q&A
0:45: out, video roll, lights to mid`}
          style={{ ...textarea, fontFamily: fonts.mono, fontSize: '12px' }}
        />
        <div style={{ marginTop: '6px', fontSize: '11px', color: T.textFaint, lineHeight: '1.5' }}>
          One cue point per line. Timestamps in any format. The model will read this verbatim.
        </div>
      </SectionCard>

      {/* Optional */}
      <SectionCard title="Optional" subtitle="Extras that sharpen the output">
        <Label optional>Specific must-have cues</Label>
        <textarea
          rows={3} value={form.must_haves}
          onChange={e => set('must_haves', e.target.value)}
          placeholder={'"Snap blackout at the punchline at 0:18"\n"Speaker walks DSC at 0:12 — chase with BMFL spot"'}
          style={textarea}
        />

        <div style={{ height: '14px' }} />

        <label style={{
          display: 'flex', alignItems: 'center', gap: '10px',
          padding: '12px 14px', background: T.surfaceAlt,
          border: `1px solid ${form.safety_cues ? T.amberBorder : T.border}`,
          borderRadius: '10px', cursor: 'pointer',
        }}>
          <input
            type="checkbox" checked={form.safety_cues}
            onChange={e => set('safety_cues', e.target.checked)}
            style={{ width: '16px', height: '16px', accentColor: T.accent, cursor: 'pointer' }}
          />
          <div>
            <div style={{ fontSize: '13px', color: T.text, fontWeight: '500' }}>Include backup / safety cues</div>
            <div style={{ fontSize: '11px', color: T.textDim, marginTop: '2px' }}>Adds panic / blackout / abort-to-house cues parked at the end of the stack.</div>
          </div>
        </label>
      </SectionCard>

      <button onClick={onSubmit} disabled={loading || !form.rig || !form.timeline} style={{
        padding: '16px', fontSize: '15px', fontWeight: '600',
        background: (loading || !form.rig || !form.timeline) ? T.surfaceAlt : T.accent,
        color: (loading || !form.rig || !form.timeline) ? T.textFaint : T.textInverse,
        border: 'none', borderRadius: '12px',
        cursor: (loading || !form.rig || !form.timeline) ? 'not-allowed' : 'pointer',
        fontFamily: fonts.body, letterSpacing: '0.2px',
        boxShadow: (loading || !form.rig || !form.timeline) ? 'none' : `0 4px 16px ${T.accentDim}`,
        transition: 'all 0.15s',
      }}>
        {loading ? 'Generating cue stack...' : 'Generate cue stack'}
      </button>
      {(!form.rig || !form.timeline) && (
        <div style={{ fontSize: '11px', color: T.textFaint, textAlign: 'center', marginTop: '-6px' }}>
          Rig and timeline are required.
        </div>
      )}
    </div>
  );
}

// ─── RESULTS ──────────────────────────────────────────────────
function Results({ result, console }) {
  const { theme: T } = useTheme();

  const groupsText = useMemo(() => {
    if (!result?.groups?.length) return '';
    return result.groups.map(g => `Group ${g.number} - ${g.name}: ${g.fixtures}`).join('\n');
  }, [result]);

  const palettesText = useMemo(() => {
    if (!result?.palettes?.length) return '';
    return result.palettes.map(p => `${(p.type || '').toUpperCase()} Palette ${p.number} - ${p.name}: ${p.values}`).join('\n');
  }, [result]);

  return (
    <div>
      {/* Print header (visible only in print) */}
      <div className="print-only print-block" style={{ marginBottom: '12pt', borderBottom: '2px solid #000', paddingBottom: '6pt' }}>
        <div style={{ fontSize: '14pt', fontWeight: 'bold' }}>{result.show_title}</div>
        <div style={{ fontSize: '9pt', marginTop: '2pt' }}>
          {console?.label} · {new Date().toLocaleDateString()} · Generated by Cue List Generator (cue stack is a starting point — refine at the desk)
        </div>
      </div>

      {/* Cue list */}
      <SectionCard
        title="Cue List"
        subtitle={`${result.cues?.length || 0} cues, ${console?.label || 'Generic'} numbering`}
        accent={T.accent}
        action={<div style={{ display: 'flex', gap: '6px' }}>
          <CopyBtn text={cuesToText(result.cues)} label="Copy TSV" small />
        </div>}
      >
        <CueTable cues={result.cues || []} />
      </SectionCard>

      {/* Groups */}
      {result.groups?.length > 0 && (
        <SectionCard
          title="Groups"
          subtitle="Recommended group layout"
          accent={T.purple}
          action={<CopyBtn text={groupsText} small />}
        >
          <div style={{ display: 'grid', gap: '8px' }}>
            {result.groups.map((g, i) => (
              <div key={i} style={{
                background: T.surfaceAlt, border: `1px solid ${T.border}`,
                borderRadius: '8px', padding: '10px 14px',
                display: 'flex', alignItems: 'baseline', gap: '12px', flexWrap: 'wrap',
              }}>
                <span style={{ fontFamily: fonts.mono, fontWeight: '600', color: T.accent, fontSize: '12px' }}>Group {g.number}</span>
                <span style={{ fontWeight: '600', color: T.text, fontSize: '13px' }}>{g.name}</span>
                <span style={{ color: T.textDim, fontSize: '12px' }}>{g.fixtures}</span>
              </div>
            ))}
          </div>
        </SectionCard>
      )}

      {/* Palettes */}
      {result.palettes?.length > 0 && (
        <SectionCard
          title="Palettes"
          subtitle="Build these first"
          accent={T.green}
          action={<CopyBtn text={palettesText} small />}
        >
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '8px' }}>
            {result.palettes.map((p, i) => (
              <div key={i} style={{
                background: T.surfaceAlt, border: `1px solid ${T.border}`,
                borderRadius: '8px', padding: '10px 14px',
              }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginBottom: '4px' }}>
                  <span style={{
                    fontFamily: fonts.mono, fontSize: '10px', color: T.green,
                    background: T.greenDim, padding: '1px 6px', borderRadius: '4px',
                    textTransform: 'uppercase', fontWeight: '600',
                  }}>{p.type}</span>
                  <span style={{ fontFamily: fonts.mono, color: T.textDim, fontSize: '11px' }}>#{p.number}</span>
                  <span style={{ fontWeight: '600', color: T.text, fontSize: '13px' }}>{p.name}</span>
                </div>
                <div style={{ fontSize: '12px', color: T.textBody, lineHeight: '1.5' }}>{p.values}</div>
              </div>
            ))}
          </div>
        </SectionCard>
      )}

      {/* Pre-show checklist */}
      {result.preshow_checklist?.length > 0 && (
        <SectionCard
          title="Pre-show checklist"
          subtitle="Before doors"
          action={<CopyBtn text={result.preshow_checklist.map((x, i) => `${i + 1}. ${x}`).join('\n')} small />}
        >
          <ol style={{ margin: 0, paddingLeft: '20px', display: 'grid', gap: '6px' }}>
            {result.preshow_checklist.map((item, i) => (
              <li key={i} style={{ fontSize: '13px', color: T.textBody, lineHeight: '1.55' }}>{item}</li>
            ))}
          </ol>
        </SectionCard>
      )}

      {/* Run notes (also visible in print) */}
      {result.run_notes?.length > 0 && (
        <SectionCard
          title="Run notes"
          subtitle="What to watch during the show"
          accent={T.amber}
          action={<CopyBtn text={result.run_notes.map(x => `- ${x}`).join('\n')} small />}
        >
          <ul style={{ margin: 0, paddingLeft: '20px', display: 'grid', gap: '6px' }}>
            {result.run_notes.map((item, i) => (
              <li key={i} className="print-block" style={{ fontSize: '13px', color: T.textBody, lineHeight: '1.55' }}>{item}</li>
            ))}
          </ul>
        </SectionCard>
      )}

      {/* Backup cues */}
      {result.backup_cues?.length > 0 && (
        <SectionCard
          title="Backup / safety cues"
          subtitle="Parked at the end of the stack — confirm loaded before show"
          accent={T.red}
          action={<CopyBtn text={result.backup_cues.map(c => `${c.number} ${c.label}: ${c.description}`).join('\n')} small />}
        >
          <div style={{ display: 'grid', gap: '8px' }}>
            {result.backup_cues.map((c, i) => (
              <div key={i} style={{
                background: T.redDim, border: `1px solid ${T.redBorder}`,
                borderRadius: '8px', padding: '10px 14px',
              }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', marginBottom: '4px' }}>
                  <span style={{ fontFamily: fonts.mono, fontWeight: '700', color: T.red, fontSize: '13px' }}>{c.number}</span>
                  <span style={{ fontWeight: '700', color: T.text, fontSize: '13px', letterSpacing: '0.5px' }}>{c.label}</span>
                </div>
                <div style={{ fontSize: '12px', color: T.textBody, lineHeight: '1.5' }}>{c.description}</div>
              </div>
            ))}
          </div>
        </SectionCard>
      )}

      {/* Console syntax tips */}
      {result.console_syntax_tips?.length > 0 && (
        <SectionCard
          title="Console syntax cheat"
          subtitle={`Useful command-line for ${console?.label}`}
          accent={T.accent}
          action={<CopyBtn text={result.console_syntax_tips.map(t => `${t.action}: ${t.syntax}`).join('\n')} small />}
        >
          <div style={{ display: 'grid', gap: '8px' }}>
            {result.console_syntax_tips.map((tip, i) => (
              <div key={i} style={{
                background: T.surfaceAlt, border: `1px solid ${T.border}`,
                borderRadius: '8px', padding: '10px 14px',
              }}>
                <div style={{ fontSize: '12px', color: T.textBody, marginBottom: '4px' }}>{tip.action}</div>
                <div style={{ fontFamily: fonts.mono, fontSize: '12px', color: T.accent, background: T.accentDim, padding: '6px 10px', borderRadius: '6px', display: 'inline-block' }}>
                  {tip.syntax}
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      )}
    </div>
  );
}

// ─── MAIN ─────────────────────────────────────────────────────
export default function CueListGenerator() {
  const { theme: T } = useTheme();
  const [form, setForm] = useState(() => ({ ...DEFAULT_FORM, ...loadLS(FORM_LS, {}) }));
  const [history, setHistory] = useState(() => loadLS(HISTORY_LS, []));
  const [result, setResult] = useState(null);
  const [resultConsole, setResultConsole] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);
  const resultsRef = useRef(null);

  useEffect(() => { saveLS(FORM_LS, form); }, [form]);
  useEffect(() => { saveLS(HISTORY_LS, history); }, [history]);

  const generate = async () => {
    if (loading) return;
    setError(''); setLoading(true); setResult(null);
    try {
      const system = buildSystemPrompt(form);
      const res = await callClaude({
        system,
        messages: [{ role: 'user', content: 'Generate the cue stack now per the JSON schema in the system prompt.' }],
        max_tokens: 8000,
      });
      const text = extractText(res);
      const parsed = parseJSON(text);
      const consoleObj = CONSOLES.find(c => c.id === form.console);
      setResult(parsed);
      setResultConsole(consoleObj);
      const entry = {
        id: makeId(),
        createdAt: new Date().toISOString(),
        form: { ...form },
        result: parsed,
      };
      setHistory(h => [entry, ...h].slice(0, MAX_HISTORY));
      setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
    } catch (e) {
      console.error(e);
      if (e.message === 'SESSION_EXPIRED') setError('Session expired. Refresh the page and sign in again.');
      else setError(e.message || 'Generation failed. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const loadFromHistory = (item) => {
    setForm({ ...DEFAULT_FORM, ...item.form });
    setResult(item.result);
    setResultConsole(CONSOLES.find(c => c.id === item.form?.console));
    setHistoryOpen(false);
    setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
  };

  const deleteFromHistory = (id) => {
    setHistory(h => h.filter(x => x.id !== id));
  };

  const clearForm = () => {
    if (!confirm('Clear the form? This won\'t affect history.')) return;
    setForm(DEFAULT_FORM);
    setResult(null);
  };

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '28px 24px 80px' }}>
      <HistoryDrawer
        history={history}
        onLoad={loadFromHistory}
        onDelete={deleteFromHistory}
        open={historyOpen}
        onToggle={() => setHistoryOpen(o => !o)}
      />

      {/* Header */}
      <div className="no-print" style={{ marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '20px', flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: '700', color: T.text, margin: '0 0 6px', letterSpacing: '-0.3px' }}>
            Build a starter cue stack
          </h1>
          <p style={{ fontSize: '14px', color: T.textDim, margin: 0, lineHeight: '1.55', maxWidth: '640px' }}>
            Feed it the timeline, rig, and look intent. Get back a console-formatted cue list,
            group and palette starter, pre-show checklist, and run notes — ready for the desk to refine.
          </p>
        </div>
        <button onClick={clearForm} style={{
          background: T.surfaceAlt, border: `1px solid ${T.border}`, color: T.textDim,
          padding: '7px 14px', fontSize: '12px', borderRadius: '8px',
          fontFamily: fonts.body, fontWeight: '500', cursor: 'pointer',
        }}>Clear form</button>
      </div>

      {/* Form */}
      <FormPanel form={form} setForm={setForm} onSubmit={generate} loading={loading} />

      {/* Error */}
      {error && (
        <div style={{
          background: T.redDim, border: `1px solid ${T.redBorder}`,
          color: T.red, padding: '12px 16px', borderRadius: '10px',
          margin: '16px 0', fontSize: '13px',
        }}>{error}</div>
      )}

      {/* Loading */}
      {loading && (
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px',
          background: T.surface, border: `1px solid ${T.border}`,
          borderRadius: '12px', padding: '24px', marginTop: '16px',
        }}>
          <div style={{ width: '20px', height: '20px', border: `2px solid ${T.border}`, borderTop: `2px solid ${T.accent}`, borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
          <span style={{ fontSize: '13px', color: T.textDim }}>Working the script... this usually takes 15 to 30 seconds.</span>
        </div>
      )}

      {/* Results */}
      {result && (
        <div ref={resultsRef} style={{ marginTop: '28px' }}>
          <div className="no-print" style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            marginBottom: '14px', gap: '12px', flexWrap: 'wrap',
          }}>
            <h2 style={{ fontSize: '18px', fontWeight: '700', color: T.text, margin: 0 }}>
              {result.show_title}
            </h2>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button onClick={() => window.print()} style={{
                background: T.accent, border: 'none', color: T.textInverse,
                padding: '8px 16px', fontSize: '13px', fontWeight: '600',
                borderRadius: '8px', cursor: 'pointer', fontFamily: fonts.body,
                display: 'inline-flex', alignItems: 'center', gap: '6px',
              }}>🖨 Print cue sheet</button>
            </div>
          </div>
          <Results result={result} console={resultConsole} />

          {/* Footer disclaimer */}
          <div className="no-print" style={{
            marginTop: '20px', padding: '14px 18px',
            background: T.surfaceAlt, border: `1px dashed ${T.border}`,
            borderRadius: '10px', fontSize: '12px', color: T.textDim, lineHeight: '1.55',
          }}>
            <strong style={{ color: T.text }}>Reminder:</strong> this is a starter stack. Cue numbers, labels,
            and times will get tweaked at the desk once you're in the room. The model can't see the room.
            You can.
          </div>
        </div>
      )}
    </div>
  );
}
