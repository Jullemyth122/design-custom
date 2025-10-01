// src/AppCopy2.tsx
// Single centered element that the AI designs for whatever text you type.
// - Type text, press Generate
// - AI returns a primary element + alternative designs (JSON)
// - Right-click the element to see alternative suggestions and apply them
//
// Requires: `export { model }` from your config/firebase.ts (Firebase AI model)
import React, { useState, useRef, useEffect } from "react";
import { model } from "./config/firebase";

/* -------------------------
   Helper: call model (raw)
   ------------------------- */
async function callModelRaw(prompt: string) {
  try {
    const res: any = await model.generateContent(prompt);
    return res;
  } catch (err: any) {
    return { error: err?.message || String(err) };
  }
}

/* -------------------------
   Helper: extract JSON block
   ------------------------- */
function extractJSONFromText(text: string) {
  if (!text) return null;
  const startIdx = text.search(/[\{\[]/);
  if (startIdx === -1) return null;
  const openChar = text[startIdx];
  const closeChar = openChar === "{" ? "}" : "]";
  let depth = 0,
    inString = false,
    escape = false;
  for (let i = startIdx; i < text.length; i++) {
    const ch = text[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (ch === "\\") {
      escape = true;
      continue;
    }
    if (ch === '"') inString = !inString;
    if (inString) continue;
    if (ch === openChar) depth++;
    if (ch === closeChar) depth--;
    if (depth === 0) {
      const candidate = text.slice(startIdx, i + 1);
      try {
        return JSON.parse(candidate);
      } catch {
        return null;
      }
    }
  }
  return null;
}

/* -------------------------
   Sanitizers for tokens
   ------------------------- */
function sanitizeHexColor(val: any, fallback = "#0f172a") {
  if (!val || typeof val !== "string") return fallback;
  const s = val.trim();
  if (/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(s)) return s;
  if (/^rgb/.test(s)) return s;
  if (/^[a-z]+$/i.test(s)) return s;
  return fallback;
}
function sanitizeSize(val: any, fallback = "14px") {
  if (!val) return fallback;
  const s = String(val).trim();
  if (/^\d+(\.\d+)?px$/.test(s) || /^\d+(\.\d+)?rem$/.test(s)) return s;
  if (/^\d+(\.\d+)?$/.test(s)) return `${s}px`;
  return fallback;
}
function sanitizeRadius(val: any, fallback = "8px") {
  return sanitizeSize(val, fallback);
}
function sanitizePadding(val: any, fallback = "10px") {
  return sanitizeSize(val, fallback);
}
function sanitizeShadow(val: any, fallback = "rgba(2,6,23,0.6) 0px 6px 18px") {
  if (!val || typeof val !== "string") return fallback;
  return val;
}

/* -------------------------
   Component: JSON viewer
   ------------------------- */
const JSONViewer: React.FC<{ data: any }> = ({ data }) => {
  const pretty = JSON.stringify(data, null, 2);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(pretty);
      alert("JSON copied");
    } catch {
      alert("Copy failed");
    }
  };
  return (
    <div className="mt-3 bg-slate-900/70 rounded p-3 text-xs font-mono text-slate-100 border border-slate-800">
      <div className="flex items-center justify-between mb-2">
        <div className="text-[11px] text-slate-300">Raw JSON</div>
        <button onClick={copy} className="text-[11px] bg-slate-700/60 px-2 py-1 rounded text-slate-200">
          Copy
        </button>
      </div>
      <pre className="max-h-48 overflow-auto">{pretty}</pre>
    </div>
  );
};

/* -------------------------
   The dynamic element renderer
   Accepts: { type, design, content } and applies inline styles safely
   ------------------------- */
const RenderedElement: React.FC<{
  spec: any;
  onContext: (e: React.MouseEvent) => void;
}> = ({ spec, onContext }) => {
  // default token fallbacks
  const d = spec?.design || {};
  const bg = sanitizeHexColor(d.bg, "#0b1220");
  const text = sanitizeHexColor(d.text, "#f8fafc");
  const accent = sanitizeHexColor(d.accent, "#06b6d4");
  const fontSize = sanitizeSize(d.fontSize, "15px");
  const radius = sanitizeRadius(d.radius, "10px");
  const padding = sanitizePadding(d.padding, "12px");
  const boxShadow = sanitizeShadow(d.shadow, "rgba(2,6,23,0.6) 0px 6px 18px");

  const style: React.CSSProperties = {
    background: bg,
    color: text,
    fontSize,
    borderRadius: radius,
    padding,
    boxShadow,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    border: "1px solid rgba(255,255,255,0.03)",
    minWidth: 120,
    cursor: "default",
  };

  const content = spec?.content ?? spec?.text ?? "No content";

  // Render per type hint
  const type = (spec?.type || "card").toLowerCase();

  if (type === "button" || type === "cta") {
    return (
      <button onContextMenu={onContext} style={style} className="focus:outline-none">
        <span>{content}</span>
        {/* subtle accent */}
        <span style={{ width: 8, height: 8, borderRadius: 4, background: accent }} />
      </button>
    );
  }
  if (type === "chip" || type === "badge") {
    return (
      <div onContextMenu={onContext} style={{ ...style, padding: "6px 10px", minWidth: "auto" }}>
        <span style={{ fontSize }}>{content}</span>
      </div>
    );
  }
  if (type === "input" || type === "textbox") {
    return (
      <input
        onContextMenu={onContext}
        value={content}
        readOnly
        style={{
          ...style,
          padding,
          minWidth: 220,
          borderRadius: radius,
          color: text,
          background: bg,
          border: `1px solid ${accent}33`,
        }}
      />
    );
  }
  if (type === "icon-label" || type === "label") {
    return (
      <div onContextMenu={onContext} style={style}>
        <div style={{ width: 36, height: 36, borderRadius: 8, background: accent, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>
          {String(content || "").charAt(0).toUpperCase()}
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
          <div style={{ fontSize, fontWeight: 700 }}>{content}</div>
          {spec?.subtitle && <div style={{ fontSize: "12px", opacity: 0.8 }}>{spec.subtitle}</div>}
        </div>
      </div>
    );
  }
  // default: card
  return (
    <div onContextMenu={onContext} style={{ ...style, maxWidth: 420 }}>
      <div style={{ fontWeight: 700, marginBottom: 6 }}>{spec?.title ?? content}</div>
      <div style={{ fontSize: "14px", opacity: 0.95, whiteSpace: "pre-wrap" }}>{spec?.body ?? content}</div>
    </div>
  );
};

/* -------------------------
   Main AppCopy2
   ------------------------- */
const AppCopy2: React.FC = () => {
  const [text, setText] = useState("Basic Read in CRUD app");
  const [loading, setLoading] = useState(false);
  const [primary, setPrimary] = useState<any | null>(null); // element spec
  const [alternatives, setAlternatives] = useState<any[]>([]);
  const [rawText, setRawText] = useState<string | null>(null);
  const [rawResponse, setRawResponse] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);

  // context menu state
  const [ctx, setCtx] = useState<{ x: number; y: number; open: boolean } | null>(null);
  const ctxRef = useRef<HTMLDivElement | null>(null);

  // hide context menu on global click
  useEffect(() => {
    const handler = () => setCtx(null);
    window.addEventListener("click", handler);
    return () => window.removeEventListener("click", handler);
  }, []);

  // Build instruction for the model
  const makeInstruction = (userText: string) => {
    return `You are a UI designer assistant. The user provided a short phrase or label: "${userText}".
Decide what kind of UI element best represents this (e.g., button, chip/badge, input, card, label with icon).
Return a single VALID JSON object ONLY with this exact structure:

{
  "element": {
    "type": "button|chip|input|card|label|icon-label|cta",
    "content": "the text to display",
    "title": "optional short title",
    "subtitle": "optional subtitle",
    "body": "optional body text",
    "design": {
      "bg": "#112233",        // background (hex, rgb or color name)
      "text": "#ffffff",      // main text color
      "accent": "#ffaa33",    // accent color
      "fontSize": "15px",
      "radius": "10px",
      "padding": "12px",
      "shadow": "rgba(0,0,0,0.35) 0px 6px 18px"
    }
  },
  "alternatives": [
    {
      "id": 1,
      "name": "Compact / Flat",
      "type": "chip",
      "content": "...",
      "design": { ... }
    }
  ]
}

Guidelines:
- Use conservative colors (readable contrast) and px sizes.
- Provide 2-4 alternatives with short names.
- Keep content short. Do not include explanations — ONLY JSON.`;
  };

  // Generate designs from AI
  const generate = async () => {
    setLoading(true);
    setError(null);
    setPrimary(null);
    setAlternatives([]);
    setRawText(null);
    setRawResponse(null);

    const instruction = makeInstruction(text);
    const raw = await callModelRaw(instruction);
    setRawResponse(raw);

    // try to extract textual payload
    let textOut = "";
    if (!raw) textOut = "";
    else if (typeof raw === "string") textOut = raw;
    else if (raw.outputText) textOut = raw.outputText;
    else if (raw.text) textOut = raw.text;
    else if (raw.candidates && Array.isArray(raw.candidates)) {
      textOut = raw.candidates.map((c: any) => (typeof c === "string" ? c : c.outputText || c.text || "")).join("\n\n");
    } else if (raw.outputs && Array.isArray(raw.outputs)) {
      textOut = raw.outputs.map((o: any) => o.text || "").join("\n");
    } else if (raw.error) {
      textOut = JSON.stringify(raw);
    } else {
      textOut = JSON.stringify(raw);
    }
    setRawText(textOut);

    // quick detection of overloaded error
    const lowered = (textOut || "").toLowerCase();
    if (lowered.includes("overloaded") || lowered.includes("quota") || lowered.includes("429") || (raw && raw.error)) {
      setError("AI backend busy or returned an error. See raw response below.");
      setLoading(false);
      return;
    }

    // parse json
    let parsed = null;
    try {
      parsed = JSON.parse(textOut);
    } catch {
      parsed = extractJSONFromText(textOut);
    }

    if (parsed && parsed.element) {
      // apply
      setPrimary(parsed.element);
      if (Array.isArray(parsed.alternatives)) setAlternatives(parsed.alternatives);
      else setAlternatives([]);
    } else {
      // fallback: create a default primary with safe design using user text
      setPrimary({
        type: "card",
        content: text,
        title: text,
        body: "AI did not return valid structured output. Showing fallback.",
        design: {
          bg: "#0b1220",
          text: "#f8fafc",
          accent: "#06b6d4",
          fontSize: "15px",
          radius: "10px",
          padding: "14px",
          shadow: "rgba(0,0,0,0.45) 0px 8px 22px"
        }
      });
      setAlternatives([]);
    }
    setLoading(false);
  };

  // Context menu handler (right click) - open menu at event position
  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    setCtx({ x: e.clientX, y: e.clientY, open: true });
  };

  // Apply an alternative design to primary element
  const applyAlternative = (alt: any) => {
    // merge alt fields into primary
    const newPrimary = {
      ...primary,
      type: alt.type || alt.type,
      content: alt.content || primary.content,
      title: alt.title || primary.title,
      subtitle: alt.subtitle || primary.subtitle,
      body: alt.body || primary.body,
      design: { ...(alt.design || {}), ...(primary.design || {}) },
    };
    setPrimary(newPrimary);
    setCtx(null);
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-start">
      <header className="w-full bg-white shadow-sm">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold text-slate-900">AI Element Designer</h1>
            <div className="text-xs text-slate-500">Type anything — the AI will choose an element and style it. Right-click to try alternatives.</div>
          </div>
          <div className="text-xs text-slate-400">Firebase AI • Tailwind</div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-4xl px-6 py-10">
        <div className="bg-white rounded-lg shadow p-6">
          {/* input + controls */}
          <div className="flex gap-4 items-start">
            <div className="flex-1">
              <label className="text-sm font-medium text-slate-700">Type something</label>
              <input value={text} onChange={(e) => setText(e.target.value)} className="mt-2 w-full px-3 py-2 border rounded bg-slate-50" />
              <div className="flex items-center gap-2 mt-3">
                <button onClick={generate} disabled={loading} className="px-4 py-2 bg-indigo-600 text-white rounded">
                  {loading ? "Thinking..." : "Generate"}
                </button>
                <button
                  onClick={() => {
                    setText("");
                    setPrimary(null);
                    setAlternatives([]);
                    setRawText(null);
                    setRawResponse(null);
                    setError(null);
                  }}
                  className="px-4 py-2 border rounded text-slate-700"
                >
                  Clear
                </button>
                <div className="text-sm text-slate-500 ml-auto">Right-click the rendered element to see suggestions</div>
              </div>

              {error && <div className="mt-3 p-3 bg-red-50 text-red-700 rounded text-sm">{error}</div>}
              {rawText && (
                <details className="mt-3">
                  <summary className="cursor-pointer text-sm text-slate-600">Show raw text</summary>
                  <pre className="mt-2 p-2 bg-slate-900 text-white rounded text-xs max-h-44 overflow-auto">{rawText}</pre>
                </details>
              )}
              {rawResponse && (
                <details className="mt-3">
                  <summary className="cursor-pointer text-sm text-slate-600">Show raw response object</summary>
                  <pre className="mt-2 p-2 bg-slate-900 text-white rounded text-xs max-h-44 overflow-auto">{JSON.stringify(rawResponse, null, 2)}</pre>
                </details>
              )}
            </div>

            {/* Visual area: centered element */}
            <div className="w-64 flex flex-col items-center justify-center">
              <div className="text-sm text-slate-500 mb-3">Preview</div>
              <div className="p-6 bg-slate-50 rounded border border-slate-200 min-h-[160px] flex items-center justify-center">
                {primary ? (
                  <div ref={ctxRef} onContextMenu={handleContextMenu}>
                    <RenderedElement spec={primary} onContext={handleContextMenu} />
                  </div>
                ) : (
                  <div className="text-slate-400">No element yet — generate to see the AI-designed element</div>
                )}
              </div>

              {/* representation: quick buttons to re-generate alternatives, copy primary JSON */}
              <div className="mt-4 flex gap-2">
                <button
                  onClick={() => {
                    // copy primary JSON
                    if (!primary) return alert("No primary to copy");
                    navigator.clipboard.writeText(JSON.stringify(primary, null, 2)).then(() => alert("Primary JSON copied"));
                  }}
                  className="text-xs px-3 py-1 border rounded text-slate-700"
                >
                  Copy Primary JSON
                </button>
                <button
                  onClick={() => {
                    if (!text) return alert("Type something first");
                    generate();
                  }}
                  className="text-xs px-3 py-1 border rounded text-slate-700"
                >
                  Regenerate
                </button>
              </div>
            </div>
          </div>

          {/* alternatives list (small preview) */}
          <div className="mt-6">
            <div className="text-sm font-medium text-slate-700 mb-2">Alternatives (quick preview)</div>
            <div className="flex gap-3 flex-wrap">
              {alternatives.length === 0 && <div className="text-sm text-slate-500">No alternatives yet</div>}
              {alternatives.map((a, i) => {
                const smallBg = sanitizeHexColor(a?.design?.bg ?? "#111827", "#111827");
                const smallText = sanitizeHexColor(a?.design?.text ?? "#fff", "#fff");
                return (
                  <div
                    key={i}
                    onClick={() => applyAlternative(a)}
                    className="cursor-pointer px-3 py-2 rounded text-xs border"
                    style={{ background: smallBg, color: smallText }}
                    title={a.name || a.type || `alt ${i + 1}`}
                  >
                    {a.name || a.type || `alt ${i + 1}`}
                  </div>
                );
              })}
            </div>
          </div>

          {/* context menu rendering */}
          {ctx && ctx.open && (
            <div
              className="absolute z-50 bg-white rounded shadow border"
              style={{ left: ctx.x, top: ctx.y, minWidth: 200 }}
            >
              <div className="px-3 py-2 text-sm font-medium border-b">Design Suggestions</div>
              <div>
                {alternatives.length === 0 ? (
                  <div className="px-3 py-2 text-sm text-slate-500">No suggestions available</div>
                ) : (
                  alternatives.map((alt, idx) => (
                    <div
                      key={idx}
                      className="px-3 py-2 hover:bg-slate-50 cursor-pointer flex items-center justify-between"
                      onClick={() => applyAlternative(alt)}
                    >
                      <div>
                        <div className="text-sm font-medium">{alt.name || alt.type || `Variant ${idx + 1}`}</div>
                        {alt.type && <div className="text-xs text-slate-500">{alt.type}</div>}
                      </div>
                      <div className="text-xs text-slate-400">Apply</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* show parsed primary JSON for debugging */}
          {primary && (
            <div className="mt-6">
              <div className="text-sm font-medium text-slate-700">Primary element JSON</div>
              <JSONViewer data={primary} />
            </div>
          )}
        </div>
      </main>

      <footer className="py-6 text-xs text-slate-500">Tip: try phrases like "Delete button for items", "Approve badge", or "Search input (compact)"</footer>
    </div>
  );
};

export default AppCopy2;
