import React, { useEffect, useRef, useState } from 'react';
import { FieldOption } from '../core/types';
import './TxSequenceEditor.css';

export interface TxSequenceItem {
  uid: string;
  category: string;
  label: string;
  phase?: 1 | 2 | 3 | 4;
  details: string;
}

interface TxSequenceEditorProps {
  selectedCategories: string[];
  categoryOptions: FieldOption[];
  valueJson: string | undefined;
  onChange: (nextJson: string) => void;
  onConfirm: (finalJson: string) => void;
}

function parseItems(raw: string | undefined): TxSequenceItem[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TxSequenceItem[]) : [];
  } catch {
    return [];
  }
}

function reconcileItems(
  existing: TxSequenceItem[],
  selectedCategories: string[],
  categoryOptions: FieldOption[]
): TxSequenceItem[] {
  const activeSet = new Set(selectedCategories.filter((c) => c !== 'no_active_tx'));

  // Keep existing items whose category is still selected (or custom entries)
  const kept = existing.filter(
    (item) => item.category === 'custom' || activeSet.has(item.category)
  );

  const presentCategories = new Set(kept.map((item) => item.category));
  const additions: TxSequenceItem[] = [];

  for (const cat of selectedCategories) {
    if (cat === 'no_active_tx' || presentCategories.has(cat)) continue;
    const opt = categoryOptions.find((o) => o.value === cat);
    additions.push({
      uid: `${cat}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      category: cat,
      label: opt?.noteText || opt?.label || cat,
      details: '',
    });
  }

  return [...kept, ...additions];
}

export function TxSequenceEditor({
  selectedCategories,
  categoryOptions,
  valueJson,
  onChange,
  onConfirm,
}: TxSequenceEditorProps) {
  const [items, setItems] = useState<TxSequenceItem[]>(() =>
    reconcileItems(parseItems(valueJson), selectedCategories, categoryOptions)
  );
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dropIdx, setDropIdx] = useState<number | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  // Re-sync if user went back and added/removed recommended categories
  useEffect(() => {
    const reconciled = reconcileItems(parseItems(valueJson), selectedCategories, categoryOptions);
    setItems(reconciled);
    const nextJson = JSON.stringify(reconciled);
    if (nextJson !== valueJson) {
      onChange(nextJson);
    }
  }, [selectedCategories.join('|')]);

  useEffect(() => {
    containerRef.current?.focus();
  }, []);

  function commitList(next: TxSequenceItem[]) {
    setItems(next);
    onChange(JSON.stringify(next));
  }

  function moveItem(from: number, to: number) {
    if (to < 0 || to >= items.length || from === to) return;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    commitList(next);
    setSelectedIdx(to);
  }

  function setPhase(idx: number, phase: 1 | 2 | 3 | 4 | undefined) {
    const next = items.map((item, i) =>
      i === idx ? { ...item, phase: item.phase === phase ? undefined : phase } : item
    );
    commitList(next);
  }

  function updateDetails(idx: number, details: string) {
    const next = items.map((item, i) => (i === idx ? { ...item, details } : item));
    commitList(next);
  }

  function updateLabel(idx: number, label: string) {
    const next = items.map((item, i) => (i === idx ? { ...item, label } : item));
    commitList(next);
  }

  function duplicateItem(idx: number) {
    const source = items[idx];
    if (!source) return;
    const copy: TxSequenceItem = {
      ...source,
      uid: `${source.category}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      details: '',
    };
    const next = [...items];
    next.splice(idx + 1, 0, copy);
    commitList(next);
    setSelectedIdx(idx + 1);
    setTimeout(() => inputRefs.current[copy.uid]?.focus(), 0);
  }

  function addCustomItem() {
    const custom: TxSequenceItem = {
      uid: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      category: 'custom',
      label: 'Additional treatment',
      details: '',
    };
    const next = [...items, custom];
    commitList(next);
    setSelectedIdx(next.length - 1);
    setTimeout(() => inputRefs.current[custom.uid]?.focus(), 0);
  }

  function removeItem(idx: number) {
    if (items.length <= 1) return;
    const next = items.filter((_, i) => i !== idx);
    commitList(next);
    setSelectedIdx((prev) => Math.min(prev, next.length - 1));
  }

  function handleContainerKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    const target = e.target as HTMLElement;
    const inInput = target.tagName === 'INPUT';

    if (inInput) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        containerRef.current?.focus();
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        const nextRow = items[selectedIdx + 1];
        if (nextRow) {
          setSelectedIdx(selectedIdx + 1);
          inputRefs.current[nextRow.uid]?.focus();
        } else {
          containerRef.current?.focus();
        }
        return;
      }
      if (e.key === 'ArrowDown' && e.shiftKey) {
        e.preventDefault();
        e.stopPropagation();
        moveItem(selectedIdx, selectedIdx + 1);
        return;
      }
      if (e.key === 'ArrowUp' && e.shiftKey) {
        e.preventDefault();
        e.stopPropagation();
        moveItem(selectedIdx, selectedIdx - 1);
        return;
      }
      return;
    }

    if (e.key === 'ArrowUp' && e.shiftKey) {
      e.preventDefault();
      e.stopPropagation();
      moveItem(selectedIdx, selectedIdx - 1);
    } else if (e.key === 'ArrowDown' && e.shiftKey) {
      e.preventDefault();
      e.stopPropagation();
      moveItem(selectedIdx, selectedIdx + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      e.stopPropagation();
      setSelectedIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      e.stopPropagation();
      setSelectedIdx((i) => Math.min(items.length - 1, i + 1));
    } else if (/^[1-4]$/.test(e.key)) {
      e.preventDefault();
      e.stopPropagation();
      setPhase(selectedIdx, Number(e.key) as 1 | 2 | 3 | 4);
    } else if (e.key === '0') {
      e.preventDefault();
      e.stopPropagation();
      setPhase(selectedIdx, undefined);
    } else if (e.key.toLowerCase() === 'e') {
      e.preventDefault();
      e.stopPropagation();
      const row = items[selectedIdx];
      if (row) inputRefs.current[row.uid]?.focus();
    } else if (e.key.toLowerCase() === 'd') {
      e.preventDefault();
      e.stopPropagation();
      duplicateItem(selectedIdx);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      onConfirm(JSON.stringify(items));
    }
  }

  return (
    <div
      ref={containerRef}
      className="tx-seq-wrap"
      tabIndex={0}
      onKeyDown={handleContainerKeyDown}
    >
      <p className="muted tx-seq-help">
        Drag <strong>☰</strong> or press <strong>Shift+↑/↓</strong> to reorder •{' '}
        <strong>1–4</strong> set Phase • <strong>E</strong> edit teeth • <strong>D</strong> split/duplicate •{' '}
        <strong>Enter</strong> confirm
      </p>

      <div className="tx-seq-list">
        {items.map((item, idx) => {
          const isSelected = idx === selectedIdx;
          const isDropTarget = idx === dropIdx && dragIdx !== idx;

          return (
            <div
              key={item.uid}
              draggable
              onClick={() => setSelectedIdx(idx)}
              onDragStart={() => setDragIdx(idx)}
              onDragOver={(e) => {
                e.preventDefault();
                setDropIdx(idx);
              }}
              onDragLeave={() => setDropIdx((cur) => (cur === idx ? null : cur))}
              onDrop={(e) => {
                e.preventDefault();
                if (dragIdx !== null) moveItem(dragIdx, idx);
                setDragIdx(null);
                setDropIdx(null);
              }}
              onDragEnd={() => {
                setDragIdx(null);
                setDropIdx(null);
              }}
              className={`tx-seq-row ${isSelected ? 'active' : ''} ${
                isDropTarget ? 'drop-target' : ''
              }`}
            >
              <span className="tx-drag-handle" title="Drag to reorder">
                ☰
              </span>
              <span className="tx-seq-num">{idx + 1}.</span>

              <div className="tx-seq-main">
                <div className="tx-seq-top">
                  {item.category === 'custom' ? (
                    <input
                      className="tx-custom-label"
                      value={item.label}
                      onChange={(e) => updateLabel(idx, e.target.value)}
                      onFocus={() => setSelectedIdx(idx)}
                      placeholder="Treatment name..."
                    />
                  ) : (
                    <strong>{item.label}</strong>
                  )}

                  <div className="tx-phase-pills">
                    {([1, 2, 3, 4] as const).map((p) => (
                      <button
                        key={p}
                        type="button"
                        className={`tx-phase-btn ${item.phase === p ? 'selected' : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedIdx(idx);
                          setPhase(idx, p);
                        }}
                        title={`Assign Phase ${p}`}
                      >
                        P{p}
                      </button>
                    ))}
                  </div>
                </div>

                <input
                  ref={(el) => {
                    inputRefs.current[item.uid] = el;
                  }}
                  className="tx-details-input"
                  value={item.details}
                  onFocus={() => setSelectedIdx(idx)}
                  onChange={(e) => updateDetails(idx, e.target.value)}
                  placeholder="Teeth / details (e.g., 16 DO, 15 MO, 24 MOD... — Enter for next row)"
                />
              </div>

              <div className="tx-row-actions">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    moveItem(idx, idx - 1);
                  }}
                  disabled={idx === 0}
                  title="Move up (Shift+↑)"
                >
                  ▲
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    moveItem(idx, idx + 1);
                  }}
                  disabled={idx === items.length - 1}
                  title="Move down (Shift+↓)"
                >
                  ▼
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    duplicateItem(idx);
                  }}
                  title="Split / Duplicate row (D)"
                >
                  +Split
                </button>
                {items.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeItem(idx);
                    }}
                    title="Remove row"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="tx-seq-footer">
        <button type="button" onClick={addCustomItem}>
          + Add Custom Item
        </button>
        <button
          type="button"
          className="primary-btn"
          onClick={() => onConfirm(JSON.stringify(items))}
        >
          Confirm Sequence (Enter)
        </button>
      </div>
    </div>
  );
}