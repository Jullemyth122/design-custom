// App.tsx — AI-designed suggestion cards (renders model-provided design tokens)
import React, { useState } from 'react';
import { model } from './config/firebase';

// call the generative model and return the raw result object (same helper)
async function callModelRaw(prompt: string) {
  try {
    const res: any = await model.generateContent(prompt);
    return res;
  } catch (err: any) {
    return { error: err?.message || String(err) };
  }
}

// extract JSON block from text (same helper)
function extractJSONFromText(text: string) {
  if (!text) return null;
  const startIdx = text.search(/[\{\[]/);
  if (startIdx === -1) return null;
  const openChar = text[startIdx];
  const closeChar = openChar === '{' ? '}' : ']';
  let depth = 0, inString = false, escape = false;
  for (let i = startIdx; i < text.length; i++) {
    const ch = text[i];
    if (escape) { escape = false; continue; }
    if (ch === '\\\\') { escape = true; continue; }
    if (ch === '\"') inString = !inString;
    if (inString) continue;
    if (ch === openChar) depth++;
    if (ch === closeChar) depth--;
    if (depth === 0) {
      const cand = text.slice(startIdx, i + 1);
      try { return JSON.parse(cand); } catch { return null; }
    }
  }
  return null;
}

// --- sanitizers / helpers for CSS tokens ---
function sanitizeHexColor(val: any, fallback = '#111827') {
  if (!val || typeof val !== 'string') return fallback;
  const s = val.trim();
  // accept #rrggbb or #rgb and rgb(...) and common names (basic)
  if (/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(s)) return s;
  if (/^rgb\(.+\)$/i.test(s)) return s;
  if (/^[a-z]+$/i.test(s)) return s; // color name (not guaranteed but ok)
  return fallback;
}
function sanitizeSize(val: any, fallback = '14px') {
  if (!val) return fallback;
  const s = String(val).trim();
  if (/^\d+(\.\d+)?px$/.test(s) || /^\d+(\.\d+)?rem$/.test(s)) return s;
  if (/^\d+(\.\d+)?$/.test(s)) return `${s}px`;
  return fallback;
}
function sanitizeRadius(val: any, fallback = '12px') {
  if (!val) return fallback;
  const s = String(val).trim();
  if (/^\d+(\.\d+)?px$/.test(s)) return s;
  if (/^\d+(\.\d+)?$/.test(s)) return `${s}px`;
  return fallback;
}
function sanitizePadding(val: any, fallback = '16px') {
  return sanitizeSize(val, fallback);
}
function sanitizeShadow(val: any, fallback = 'rgba(0,0,0,0.35) 0px 6px 18px') {
  if (!val || typeof val !== 'string') return fallback;
  // very permissive — allow whatever string (model might output CSS box-shadow)
  return val;
}

// JSON viewer (small)
const JSONViewer: React.FC<{ data: any }> = ({ data }) => {
  const pretty = JSON.stringify(data, null, 2);
  const copy = async () => {
    try { await navigator.clipboard.writeText(pretty); alert('JSON copied'); } catch { alert('Copy failed'); }
  };
  return (
    <div className="mt-3 bg-slate-900/60 rounded-md p-3 text-xs font-mono text-slate-100 border border-slate-800">
      <div className="flex items-center justify-between mb-2">
        <div className="text-[11px] text-slate-300">Raw JSON</div>
        <button onClick={copy} className="text-[11px] bg-slate-700/50 px-2 py-1 rounded text-slate-200">Copy</button>
      </div>
      <pre className="overflow-auto max-h-56 leading-snug text-[12px]">{pretty}</pre>
    </div>
  );
};

// The dynamic card — applies design tokens from the model
const DynamicSuggestionCard: React.FC<{ item: any; index: number }> = ({ item, index }) => {
  // expected shape from model:
  // { id, title, tone, body, design: { bg, text, accent, fontSize, radius, padding, shadow } }
  const title = item.title || `Suggestion ${index + 1}`;
  const tone = item.tone || 'neutral';
  const body = item.body || item.text || (typeof item === 'string' ? item : JSON.stringify(item));

  // design tokens (with sanitization)
  const d = item.design || {};
  const bg = sanitizeHexColor(d.bg, '#0f172a'); // dark slate fallback
  const text = sanitizeHexColor(d.text, '#e6eef8'); // light fallback
  const accent = sanitizeHexColor(d.accent, '#6366f1'); // indigo fallback
  const fontSize = sanitizeSize(d.fontSize, '15px');
  const radius = sanitizeRadius(d.radius, '12px');
  const padding = sanitizePadding(d.padding, '16px');
  const boxShadow = sanitizeShadow(d.shadow, 'rgba(2,6,23,0.6) 0px 6px 18px');

  // small accent strip style
  const accentStrip = {
    height: 6,
    background: accent,
    borderRadius: `calc(${radius} - 4px)`,
    marginTop: -8,
    marginLeft: -16,
    marginRight: -16
  } as React.CSSProperties;

  // ensure body doesn't contain raw JSON if it's stringified JSON object
  const renderedBody = typeof body === 'string' ? body : JSON.stringify(body, null, 2);

  return (
    <div
      className="rounded-xl overflow-hidden"
      style={{
        background: bg,
        color: text,
        borderRadius: radius,
        boxShadow: boxShadow,
        padding
      }}
    >
      <div style={accentStrip} />
      <div className="p-1" style={{ paddingTop: 8 }}>
        <div className="flex items-start justify-between">
          <div>
            <h3 style={{ fontSize, margin: 0, fontWeight: 600 }}>{title}</h3>
            <div className="text-xs" style={{ color: text, opacity: 0.8, marginTop: 6 }}>Tone: <span style={{ fontWeight: 600 }}>{tone}</span></div>
          </div>
          <div className="text-xs" style={{ color: text, opacity: 0.7 }}>#{index + 1}</div>
        </div>

        <div className="mt-3" style={{ fontSize, lineHeight: 1.45, whiteSpace: 'pre-wrap' }}>{renderedBody}</div>

        <details className="mt-4" style={{ color: text }}>
          <summary style={{ cursor: 'pointer', opacity: 0.85 }}>Show JSON</summary>
          <div style={{ marginTop: 8 }}>
            <JSONViewer data={item} />
          </div>
        </details>
      </div>
    </div>
  );
};

// App
const App: React.FC = () => {
  const [prompt, setPrompt] = useState('Write a short, heartfelt love letter, about 2–4 sentences. Style: warm, poetic.');
  const [count, setCount] = useState(3);
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<any[] | null>(null);
  const [rawText, setRawText] = useState<string | null>(null);
  const [rawResponse, setRawResponse] = useState<any | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // IMPORTANT: this prompt now instructs the model to return a design object with tokens.
  const makeInstruction = (count: number, userPrompt: string) => {
    return `You are a creative assistant. Produce exactly ${count} short love letters based on the user's prompt.
Respond ONLY in a single VALID JSON object with this shape:

{
  "meta": { "model": "gemini-like", "timestamp": "ISO-8601" },
  "letters": [
    {
      "id": 1,
      "title": "short title",
      "tone": "tone label",
      "body": "the full letter text",
      "design": {
        "bg": "#0f172a",           // background color - accepts hex, rgb(), or color name
        "text": "#e6eef8",         // main text color
        "accent": "#6366f1",       // accent color for small strip or highlights
        "fontSize": "15px",        // font size (px or rem)
        "radius": "12px",          // border-radius
        "padding": "16px",         // inner padding
        "shadow": "rgba(0,0,0,0.35) 0px 6px 18px"
      }
    }
  ]
}

User prompt:
${userPrompt}

Notes:
- Return valid JSON only (no explanation).
- Be conservative with colors (dark backgrounds with light text are OK).
- Provide sensible values for design tokens (hex colors, px sizes).
- Keep body short (2-4 sentences each).`;
  };

  const generate = async () => {
    setLoading(true);
    setErrorBanner(null);
    setItems(null);
    setRawText(null);
    setRawResponse(null);

    const instruction = makeInstruction(count, prompt);
    const raw = await callModelRaw(instruction);
    setRawResponse(raw);

    // extract text form from common shapes
    let textOut = '';
    if (!raw) textOut = '';
    else if (typeof raw === 'string') textOut = raw;
    else if (raw.outputText) textOut = raw.outputText;
    else if (raw.text) textOut = raw.text;
    else if (raw.candidates && Array.isArray(raw.candidates)) {
      textOut = raw.candidates.map((c: any) => (typeof c === 'string' ? c : c.outputText || c.text || '')).join('\n\n');
    } else if (raw.outputs && Array.isArray(raw.outputs)) {
      textOut = raw.outputs.map((o: any) => o.text || '').join('\n');
    } else if (raw.error) {
      textOut = JSON.stringify(raw);
    } else {
      textOut = JSON.stringify(raw);
    }
    setRawText(textOut);

    // detect overload / quota
    const lowered = (textOut || '').toLowerCase();
    if (lowered.includes('overloaded') || lowered.includes('quota') || lowered.includes('429') || (raw && raw.error && (String(raw.error).toLowerCase().includes('overload') || String(raw.error).toLowerCase().includes('quota')))) {
      setErrorBanner('AI backend is busy/overloaded. Please retry in a moment.');
      setLoading(false);
      return;
    }

    // parse JSON or extract JSON block
    let parsed: any = null;
    try { parsed = JSON.parse(textOut); } catch { parsed = extractJSONFromText(textOut); }

    if (parsed && parsed.letters && Array.isArray(parsed.letters)) {
      setItems(parsed.letters);
    } else if (Array.isArray(parsed)) {
      setItems(parsed);
    } else {
      // fallback: wrap the raw text into a single item with default design
      setItems([{
        id: 1,
        title: 'Raw output',
        tone: 'unknown',
        body: textOut,
        design: {
          bg: '#0f172a',
          text: '#e6eef8',
          accent: '#6366f1',
          fontSize: '15px',
          radius: '12px',
          padding: '16px',
          shadow: 'rgba(0,0,0,0.35) 0px 6px 18px'
        }
      }]);
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100">
      <header className="w-full bg-slate-800 text-white">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold">AI Suggestions — visually styled by the model</h1>
            <p className="text-xs text-slate-300 mt-1">Each suggestion includes design tokens and is rendered as its own card.</p>
          </div>
          <div className="text-xs text-slate-300">Firebase AI · Tailwind</div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div>
            <div className="bg-slate-800/60 border border-slate-700 rounded-xl p-6">
              <label className="text-sm text-slate-300">Prompt</label>
              <textarea value={prompt} onChange={e => setPrompt(e.target.value)} rows={5} className="w-full mt-2 p-3 rounded bg-slate-900 text-slate-100 border border-slate-700" />

              <div className="mt-4 flex items-center gap-3">
                <div>
                  <label className="text-sm text-slate-300">Variations</label>
                  <input type="number" min={1} max={8} value={count} onChange={(e) => setCount(Number(e.target.value))} className="w-20 ml-2 p-2 rounded bg-slate-900 border border-slate-700 text-slate-100" />
                </div>
              </div>

              <div className="mt-5 flex gap-3">
                <button onClick={generate} disabled={loading} className="flex-1 py-2 px-4 rounded bg-indigo-600 hover:bg-indigo-700 text-white font-medium shadow">
                  {loading ? 'Generating...' : 'Generate'}
                </button>
                <button onClick={() => { setPrompt(''); setItems(null); setRawText(null); setRawResponse(null); setErrorBanner(null); }} className="px-4 py-2 rounded bg-slate-700 text-slate-200">Clear</button>
              </div>

              <p className="text-xs text-slate-400 mt-4">Tip: request specific styles (e.g. \"vintage warm palette\", \"modern minimal, sans-serif\") to influence the generated card designs.</p>

              {rawText && (
                <details className="mt-4">
                  <summary className="text-sm text-slate-300 cursor-pointer">Show raw text output</summary>
                  <pre className="mt-2 p-3 bg-slate-900 border border-slate-800 rounded text-xs max-h-48 overflow-auto">{rawText}</pre>
                </details>
              )}

              {rawResponse && (
                <details className="mt-4">
                  <summary className="text-sm text-slate-300 cursor-pointer">Show raw response object</summary>
                  <pre className="mt-2 p-3 bg-slate-900 border border-slate-800 rounded text-xs max-h-48 overflow-auto">{JSON.stringify(rawResponse, null, 2)}</pre>
                </details>
              )}
            </div>
          </div>

          <div className="lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Suggestions</h2>
              <div className="text-sm text-slate-400">{items ? `${items.length} result(s)` : 'No suggestions yet'}</div>
            </div>

            {errorBanner && (
              <div className="mb-4 rounded-xl bg-amber-900/20 border border-amber-800 p-4 text-amber-100">
                <div className="flex items-center justify-between">
                  <div className="text-sm">{errorBanner}</div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {items?.map((it, i) => <DynamicSuggestionCard key={i} item={it} index={i} />)}
            </div>

            {!items && (
              <div className="mt-6 p-6 bg-slate-800/40 rounded-xl border border-slate-700 text-slate-300 text-center">
                No suggestions yet. Enter a prompt and press <strong>Generate</strong>.
              </div>
            )}
          </div>
        </div>
      </main>

      <footer className="text-center py-6 text-xs text-slate-400">Made with ❤️ — ask the model for different palettes and layouts.</footer>
    </div>
  );
};

export default App;
