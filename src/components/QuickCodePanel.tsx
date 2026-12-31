import React, { useEffect, useMemo, useRef, useState } from 'react';
import { parseQuickShorthand, searchOntarioCatalog } from '../core/quickCodeParser';

interface QuickCodePanelProps {
  onClose: () => void;
}

const EXAMPLES = [
  '36 mod comp + 1pa',
  'recall 4bw',
  '46 rct 3 calc',
  '18 surg exo, 17 exo, pan',
  '26 crown zirc core',
  'oral sed 45m',
];

export function QuickCodePanel({ onClose }: QuickCodePanelProps) {
  const [query, setQuery] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const parsedHits = useMemo(() => parseQuickShorthand(query), [query]);
  const catalogMatches = useMemo(() => searchOntarioCatalog(query), [query]);

  async function copyText(text: string) {
    await navigator.clipboard.writeText(text);
    setCopiedCode(text);
    setTimeout(() => setCopiedCode(null), 1200);
  }

  return (
    <div className="shell">
      <div className="card" style={{ maxWidth: 920, width: '100%' }}>
        <div className="preview-header" style={{ marginBottom: 10 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 20 }}>Quick ABELdent Code Lookup (Ontario)</h1>
            <div className="muted">
              Type shorthand (e.g. <strong>36 mod comp + 1pa</strong>) or search any procedure keyword. Esc to return.
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {copiedCode && <span className="badge">Copied {copiedCode}</span>}
            <button onClick={() => { setQuery(''); inputRef.current?.focus(); }}>Clear</button>
            <button onClick={onClose}>Back (Esc)</button>
          </div>
        </div>

        <input
          ref={inputRef}
          className="search-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="e.g., 36 mod comp + 1pa | recall 2bw | 46 rct 3 calc | oral sed 45m | nightguard..."
        />

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              style={{ fontSize: 12, padding: '3px 8px' }}
              onClick={() => { setQuery(ex); inputRef.current?.focus(); }}
            >
              {ex}
            </button>
          ))}
        </div>

        {parsedHits.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <div className="section-label" style={{ marginBottom: 6 }}>
              Parsed For ABELdent (Click Code to Copy)
            </div>
            <div className="abeldent-list">
              {parsedHits.map((hit, i) => (
                <div key={`${hit.code}-${i}`} className={`abeldent-row ${hit.verify ? 'verify' : ''}`}>
                  <button
                    type="button"
                    className="abeldent-code-btn"
                    style={{ fontSize: 15, padding: '5px 10px' }}
                    onClick={() => copyText(hit.code)}
                  >
                    {hit.code}
                  </button>
                  <div className="abeldent-meta">
                    <div className="abeldent-top">
                      {hit.tooth && <span className="abeldent-pill">#{hit.tooth}</span>}
                      {hit.surfaces && <span className="abeldent-pill">{hit.surfaces}</span>}
                      {hit.units && <span className="abeldent-pill">{hit.units}</span>}
                      {hit.lab && <span className="abeldent-lab">+L</span>}
                      <span className="abeldent-desc"><strong>{hit.description}</strong></span>
                    </div>
                    {hit.verify && <div className="abeldent-note">{hit.verify}</div>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div>
          <div className="section-label" style={{ marginBottom: 6 }}>
            Ontario Quick-Reference ({catalogMatches.length})
          </div>
          <div className="abeldent-list" style={{ maxHeight: 360, overflowY: 'auto' }}>
            {catalogMatches.map((entry) => (
              <div key={entry.code} className="abeldent-row">
                <button
                  type="button"
                  className="abeldent-code-btn"
                  onClick={() => copyText(entry.code)}
                >
                  {entry.code}
                </button>
                <div className="abeldent-meta">
                  <div className="abeldent-top">
                    <span className="abeldent-pill">{entry.category}</span>
                    {entry.lab && <span className="abeldent-lab">+L</span>}
                    <span className="abeldent-desc">{entry.description}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}