import React, { useState, useEffect, useRef } from "react";

// -----------------------------
// Types
// -----------------------------
export type Design = React.CSSProperties & {
  bg?: string;
  text?: string;
  accent?: string;
  radius?: string;
  padding?: string;
  shadow?: string;
  fontSize?: string;
  backdropFilter?: string;
};

export type ElementType = "button" | "card" | "input" | "select" | "title" | "chip";

export interface ElementSpec {
  type?: ElementType;
  content?: string;
  subtitle?: string;
  options?: string[]; // for select
  variant?: number; // 0..9 (10 variants)
  design?: Partial<Design>;
}

// -----------------------------
// Component event props (interactive)
// -----------------------------
export interface InteractiveHandlers {
  onClick?: (e?: React.MouseEvent) => void;
  onChange?: (value: string) => void; // for inputs/selects
  onContext?: (e: React.MouseEvent) => void;
}

// -----------------------------
// Small utilities
// -----------------------------
const coalesce = <T,>(v: T | undefined, fallback: T) => (v === undefined ? fallback : v);

const mergeDesign = (base: Partial<Design>, override?: Partial<Design>): Design => {
  const d: Design = {
    background: (override?.background ?? override?.bg) ?? (base.background ?? base.bg) ?? undefined,
    color: (override?.color ?? override?.text) ?? (base.color ?? base.text) ?? undefined,
    fontSize: override?.fontSize ?? base.fontSize,
    borderRadius: override?.borderRadius ?? override?.radius ?? base.borderRadius ?? base.radius,
    padding: override?.padding ?? base.padding,
    boxShadow: (override?.boxShadow ?? override?.shadow) ?? (base.boxShadow ?? base.shadow),
    backdropFilter: (override as any)?.backdropFilter ?? (base as any)?.backdropFilter,
    border: (override as any)?.border ?? (base as any)?.border,
    ...(base as object),
    ...(override as object),
  } as Design;
  return d;
};

// -----------------------------
// Neutral dark presets (refined)
// -----------------------------
const PRESETS: Partial<Design>[] = [
  { bg: "#0c0c0d", text: "#f5f5f5", accent: "#cfcac3", fontSize: "14px", radius: "10px", padding: "8px 14px", shadow: "0 8px 20px rgba(8,10,12,0.65)", border: "1px solid rgba(255,255,255,0.03)" },
  { bg: "linear-gradient(180deg,#101010 0%, #161616 100%)", text: "#eef0f1", accent: "#cfcac3", fontSize: "15px", radius: "12px", padding: "14px", shadow: "0 14px 40px rgba(10,12,14,0.6)", border: "1px solid rgba(255,255,255,0.03)" },
  { bg: "rgba(255,255,255,0.02)", text: "#ececec", accent: "#d6cfc6", fontSize: "14px", radius: "14px", padding: "12px 16px", boxShadow: "0 6px 18px rgba(8,10,12,0.35)", backdropFilter: "blur(6px) saturate(110%)", border: "1px solid rgba(255,255,255,0.035)" },
  { bg: "transparent", text: "#dcdcdc", accent: "#bdb7b0", fontSize: "13px", radius: "9999px", padding: "6px 14px", shadow: "none", border: "1px solid rgba(255,255,255,0.035)" },
  { bg: "linear-gradient(90deg,#1a1a1a 0%, #2a2a2a 50%, #3a3a3a 100%)", text: "#fbfbfb", accent: "#efe9e0", fontSize: "15px", radius: "12px", padding: "10px 20px", shadow: "0 12px 30px rgba(20,20,20,0.5)", border: "1px solid rgba(255,255,255,0.02)" },
  { bg: "linear-gradient(180deg,#0b0b0b 0%, #0f0f0f 100%)", text: "#f7f7f7", accent: "#c1b8ad", fontSize: "15px", radius: "10px", padding: "10px 14px", boxShadow: "inset 0 -2px 8px rgba(255,255,255,0.01), 0 10px 28px rgba(6,6,6,0.6)", border: "1px solid rgba(255,255,255,0.02)" },
  { bg: "transparent", text: "#cfcfcf", accent: "#bfb8b0", fontSize: "14px", radius: "6px", padding: "6px 8px", shadow: "none" },
  { bg: "#111213", text: "#f7f7f5", accent: "#d9d3cc", fontSize: "14px", radius: "9999px", padding: "8px 18px", shadow: "0 10px 30px rgba(20,18,16,0.35)", border: "1px solid rgba(255,255,255,0.02)" },
  { bg: "#0f0f10", text: "#eee", accent: "#d6cfc6", fontSize: "13px", radius: "8px", padding: "8px 10px", shadow: "0 6px 18px rgba(8,8,8,0.45)", border: "1px solid rgba(255,255,255,0.03)" },
  { bg: "transparent", text: "#ffffff", accent: "#e6dfd6", fontSize: "22px", radius: "0px", padding: "4px 0px", shadow: "none" },
];

// -----------------------------
// style builder and helpers
// -----------------------------
const buildStyle = (presetIndex = 0, override?: Partial<Design>): React.CSSProperties => {
  const base = PRESETS[presetIndex] || PRESETS[0];
  const merged = mergeDesign(base || {}, override);

  const style: React.CSSProperties = {
    background: merged.background || merged.bg || undefined,
    color: merged.color || merged.text || undefined,
    fontSize: merged.fontSize || undefined,
    borderRadius: merged.borderRadius || (merged as any).radius || undefined,
    padding: merged.padding || undefined,
    boxShadow: merged.boxShadow || (merged as any).shadow || undefined,
    border: (merged as any).border || undefined,
    backdropFilter: (merged as any).backdropFilter || undefined,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    cursor: "default",
    transition: "all 160ms ease",
  };
  return style;
};

const pickAccent = (spec?: Partial<Design>, idx = 0) => (spec?.accent as string) || (PRESETS[idx] && (PRESETS[idx].accent as string)) || "#cfcac3";

// -----------------------------
// Interactive components
// -----------------------------
export const DesignButton: React.FC<{ spec: ElementSpec } & InteractiveHandlers> = ({ spec, onClick, onContext }) => {
  const v = coalesce(spec.variant, 0);
  const baseStyle = buildStyle(v, spec.design);
  const content = spec.content ?? "Button";
  const accent = pickAccent(spec.design, v);

  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);

  const style: React.CSSProperties = {
    ...baseStyle,
    padding: baseStyle.padding,
    border: baseStyle.border || "1px solid rgba(255,255,255,0.03)",
    borderRadius: baseStyle.borderRadius,
    boxShadow: focus ? `0 8px 30px rgba(0,0,0,0.6), 0 0 30px ${accent}22` : baseStyle.boxShadow,
    transform: hover ? "translateY(-2px)" : "translateY(0)",
    cursor: "pointer",
    userSelect: "none",
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      onClick?.();
      e.preventDefault();
    }
  };

  return (
    <button
      onContextMenu={onContext}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setFocus(true)}
      onBlur={() => setFocus(false)}
      onClick={(e) => onClick?.(e)}
      onKeyDown={handleKeyDown}
      style={style}
      aria-pressed={false}
    >
      {/* left accent for variants */}
      {(v === 0 || v === 7) && <span style={{ width: 8, height: 8, borderRadius: 8, background: accent, boxShadow: `0 6px 18px ${accent}44` }} />}
      <span>{content}</span>
    </button>
  );
};

export const DesignCard: React.FC<{ spec: ElementSpec } & InteractiveHandlers> = ({ spec, onClick, onContext }) => {
  const v = coalesce(spec.variant, 1);
  const baseStyle = buildStyle(v, spec.design);
  const title = spec.content ?? "Card Title";
  const body = spec.subtitle ?? "Card body — brief description goes here.";

  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);

  const style: React.CSSProperties = {
    ...baseStyle,
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-start",
    minWidth: 240,
    maxWidth: 360,
    padding: baseStyle.padding || "14px",
    borderRadius: baseStyle.borderRadius,
    boxShadow: hover ? `0 18px 40px rgba(0,0,0,0.55)` : baseStyle.boxShadow,
    outline: focus ? `2px solid rgba(255,255,255,0.04)` : "none",
    cursor: onClick ? "pointer" : "default",
    transition: "all 180ms ease",
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.key === "Enter" || e.key === " ") && onClick) {
      onClick();
      e.preventDefault();
    }
  };

  return (
    <div
      role={onClick ? "button" : undefined}
      tabIndex={0}
      onContextMenu={onContext}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setFocus(true)}
      onBlur={() => setFocus(false)}
      onClick={(e) => onClick?.(e)}
      onKeyDown={handleKeyDown}
      style={style}
      aria-label={title}
    >
      <div style={{ fontWeight: 800, marginBottom: 8, color: baseStyle.color }}>{title}</div>
      <div style={{ fontSize: "13px", opacity: 0.88, whiteSpace: "pre-wrap", color: baseStyle.color }}>{body}</div>
    </div>
  );
};

export const DesignInput: React.FC<{ spec: ElementSpec } & InteractiveHandlers> = ({ spec, onChange, onContext }) => {
  const v = coalesce(spec.variant, 8);
  const baseStyle = buildStyle(v, spec.design);
  const initial = spec.content ?? "";
  const [value, setValue] = useState(initial);
  const [focus, setFocus] = useState(false);

  useEffect(() => {
    setValue(initial);
  }, [initial]);

  const inputStyle: React.CSSProperties = {
    ...baseStyle,
    minWidth: 260,
    border: baseStyle.border || "1px solid rgba(255,255,255,0.03)",
    outline: focus ? `2px solid rgba(255,255,255,0.04)` : "none",
    padding: baseStyle.padding || "8px 12px",
    color: baseStyle.color,
    borderRadius: baseStyle.borderRadius,
    transition: "all 140ms ease",
  };

  return (
    <input
      onContextMenu={onContext}
      value={value}
      onChange={(e) => {
        setValue(e.target.value);
        onChange?.(e.target.value);
      }}
      onFocus={() => setFocus(true)}
      onBlur={() => setFocus(false)}
      style={inputStyle}
      aria-label={spec.content ?? "input"}
    />
  );
};

// Replace the previous DesignSelect with this CustomSelect implementation


// --- helper: close on outside click
const useClickOutside = (ref: React.RefObject<HTMLDivElement | null>, onOutside: () => void) => {
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (!ref.current) return;
      if (!ref.current.contains(e.target as Node)) onOutside();
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [ref, onOutside]);
};

// --- Custom select (styled listbox)
export const CustomSelect: React.FC<{ spec: ElementSpec } & InteractiveHandlers> = ({ spec, onChange, onContext }) => {
  const v = coalesce(spec.variant, 2);
  const v2 = coalesce(spec.variant, 7);

  const baseStyle = buildStyle(v, spec.design);
  const bgStyle = buildStyle(v2, spec.design)

  const opts = spec.options ?? ["Option A", "Option B", "Option C"];
  const initial = spec.content ?? opts[0];
  const [value, setValue] = useState(initial);
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState<number>(opts.indexOf(initial) >= 0 ? opts.indexOf(initial) : 0);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const listIdRef = useRef(`listbox-${Math.random().toString(36).slice(2)}`);

  useEffect(() => {
    if (spec.content) {
      setValue(spec.content);
      const idx = opts.indexOf(spec.content);
      setHighlight(idx >= 0 ? idx : 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec.content, spec.options]);

  useClickOutside(containerRef, () => setOpen(false));

  // styling helpers
  const accent = pickAccent(spec.design, v);
  const toggleStyle: React.CSSProperties = {
    ...baseStyle,
    minWidth: 260,
    justifyContent: "space-between",
    padding: baseStyle.padding || "10px 12px",
    borderRadius: baseStyle.borderRadius,
    border: baseStyle.border || "1px solid rgba(255,255,255,0.03)",
    color: baseStyle.color,
    cursor: "pointer",
    userSelect: "none",
    zIndex:1000,
  };

  const listStyle: React.CSSProperties = {
    position: "absolute",
    marginTop: 8,
    minWidth: toggleStyle.minWidth,
    maxHeight: 280,
    overflowY: "auto",
    zIndex: 9999,
    borderRadius: baseStyle.borderRadius || 8,
    boxShadow: "0 10px 30px rgba(0,0,0,0.6)",
    background: baseStyle.background ?? (PRESETS[v] && (PRESETS[v].bg as string)) ?? "#111",
    border: baseStyle.border || "1px solid rgba(255,255,255,0.04)",
    padding: 6,
  };

  const optionBaseStyle: React.CSSProperties = {
    padding: "10px 12px",
    borderRadius: 8,
    margin: "4px 0",
    cursor: "pointer",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
    fontSize: baseStyle.fontSize,
    color: baseStyle.color,
    display: "flex",
    alignItems: "center",
    gap: 8,
    zIndex:1000,
  };

  const onToggle = () => {
    setOpen((s) => !s);
    setTimeout(() => buttonRef.current?.focus(), 0);
  };

  const selectAt = (idx: number) => {
    const val = opts[idx];
    setValue(val);
    onChange?.(val);
    setOpen(false);
    setHighlight(idx);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setHighlight((h) => (h + 1) % opts.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      setHighlight((h) => (h - 1 + opts.length) % opts.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      selectAt(highlight);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      buttonRef.current?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      setHighlight(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setHighlight(opts.length - 1);
    }
  };

  return (
    <div ref={containerRef} style={{ position: "relative", display: "inline-block" }} onContextMenu={onContext}>
      <button
        ref={buttonRef}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listIdRef.current}
        onClick={onToggle}
        onKeyDown={onKeyDown}
        style={toggleStyle}
        type="button"
      >
        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1 }}>{value}</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" style={{ opacity: 0.9 }}>
          <path d="M6 9l6 6 6-6" stroke={baseStyle.color as string} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div
          id={listIdRef.current}
          role="listbox"
          aria-activedescendant={`option-${listIdRef.current}-${highlight}`}
          // tabIndex={-1}
          style={listStyle}
          onKeyDown={onKeyDown}
        >
          {opts.map((o, idx) => {
            const isHighlighted = idx === highlight;
            const isSelected = o === value;
            const bg = isHighlighted && `${accent}22`;
            const fontWeight = isSelected ? 800 : 500;

            return (
              <div
                id={`option-${listIdRef.current}-${idx}`}
                key={o}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setHighlight(idx)}
                onMouseDown={(e) => {
                  // use onMouseDown so the focus doesn't blur before click
                  e.preventDefault();
                  selectAt(idx);
                }}
                style={{
                  ...optionBaseStyle,
                  background: bgStyle.background,
                  fontWeight,
                }}
              >
                {isSelected && (
                  <span style={{ width: 8, height: 8, borderRadius: 8, background: bgStyle.background, boxShadow: `0 6px 18px ${accent}44` }} />
                )}
                <span style={{ flex: 1 }}>{o}</span>
                {isSelected && <span style={{ opacity: 0.8, fontSize: 12 }}>Selected</span>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// Convenience: replace old DesignSelect export with CustomSelect
export const DesignSelect = CustomSelect;


export const DesignTitle: React.FC<{ spec: ElementSpec } & InteractiveHandlers> = ({ spec }) => {
  const v = coalesce(spec.variant, 9);
  const baseStyle = buildStyle(v, spec.design);
  const text = spec.content ?? "Heading Title";

  const titleStyle: React.CSSProperties = { fontSize: baseStyle.fontSize || "22px", fontWeight: 900, color: baseStyle.color || "#fff", lineHeight: 1 };

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
      <div style={titleStyle}>{text}</div>
      {spec.subtitle && <div style={{ fontSize: "13px", opacity: 0.8, marginTop: 6, color: baseStyle.color }}>{spec.subtitle}</div>}
    </div>
  );
};

export const DesignChip: React.FC<{ spec: ElementSpec } & InteractiveHandlers> = ({ spec }) => {
  const v = coalesce(spec.variant, 3);
  const baseStyle = buildStyle(v, spec.design);
  const text = spec.content ?? "Chip";

  const chipStyle: React.CSSProperties = {
    ...baseStyle,
    padding: "6px 12px",
    minWidth: "auto",
    display: "inline-flex",
    alignItems: "center",
    borderRadius: baseStyle.borderRadius,
    border: baseStyle.border || undefined,
    transition: "all 150ms ease",
  };

  return (
    <div style={chipStyle} aria-label={text}>
      <div style={{ fontSize: "12px", fontWeight: 700 }}>{text}</div>
    </div>
  );
};

// -----------------------------
// Showcase (interactive) — demo only
// -----------------------------
export const App: React.FC = () => {
  const types: ElementType[] = ["button", "card", "input", "select", "title", "chip"];

  // quick handlers for demo
  const handleClick = (label: string) => {
    // eslint-disable-next-line no-console
    console.log("clicked", label);
    // small toast could be added — demo logs only
  };

  const handleChange = (label: string) => (value: string) => {
    // eslint-disable-next-line no-console
    console.log(label, "changed ->", value);
  };

  return (
    <div style={{ minHeight: "100vh", padding: 32, fontFamily: "Inter, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial", background: 'radial-gradient(900px 400px at 10% 10%, rgba(90,80,70,0.06), transparent), linear-gradient(180deg,#0b0b0b,#141414)', color: '#e9ecef' }}>
      {types.map((t) => (
        <div key={t} style={{ padding: 12 }}>
          <div style={{ marginBottom: 12, fontWeight: 900, textTransform: 'uppercase', letterSpacing: 1, color: '#cfcfcf' }}>{t}</div>
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
            {Array.from({ length: 10 }).map((_, i) => {
              const content = `${t} ${i + 1}`;
              const spec: ElementSpec = { type: t, content, variant: i };
              const key = `${t}-${i}`;

              switch (t) {
                case "button":
                  return <DesignButton key={key} spec={spec} onClick={() => handleClick(content)} onContext={(e) => e.preventDefault()} />;
                case "card":
                  return <DesignCard key={key} spec={{ ...spec, subtitle: "Short description for this variant." }} onClick={() => handleClick(content)} />;
                case "input":
                  return <DesignInput key={key} spec={{ ...spec, content: "" }} onChange={handleChange(content)} />;
                case "select":
                  return <DesignSelect key={key} spec={{ ...spec, options: ["Option 1", "Option 2", "Option 3"] }} onChange={handleChange(content)} />;
                case "title":
                  return <DesignTitle key={key} spec={{ ...spec, subtitle: "Subheading" }} />;
                case "chip":
                default:
                  return <DesignChip key={key} spec={spec} />;
              }
            })}
          </div>
        </div>
      ))}
    </div>
  );
};

export default App;
