import { evaluateCondition } from './conditions';
import {
  AnswerValue,
  EncounterTemplate,
  FieldDef,
  NoteLine,
  WorkflowState,
} from './types';

function buildFieldDictionary(template: EncounterTemplate): Record<string, FieldDef> {
  const dict: Record<string, FieldDef> = {};
  for (const step of template.steps) {
    if (step.kind === 'field') {
      dict[step.id] = step;
    } else {
      for (const f of step.fields) {
        dict[f.id] = f;
      }
    }
  }
  return dict;
}

function formatTxSequence(raw: string): string {
  try {
    const items = JSON.parse(raw) as Array<{
      label?: string;
      phase?: number;
      details?: string;
    }>;
    if (!Array.isArray(items) || items.length === 0) return '';
    return items
      .map((item, idx) => {
        const phaseTag = item.phase ? `[Phase ${item.phase}] ` : '';
        const detailText = item.details?.trim() ? ` — ${item.details.trim()}` : '';
        return `${idx + 1}. ${phaseTag}${item.label ?? 'Treatment'}${detailText}`;
      })
      .join('\n');
  } catch {
    return raw;
  }
}

function formatFieldValue(field: FieldDef | undefined, val: AnswerValue | undefined, joinSep?: string): string {
  if (val === undefined || val === null) return '';

  if (field?.questionType === 'tx_sequence' && typeof val === 'string') {
    return formatTxSequence(val);
  }

  if (Array.isArray(val)) {
    const mapped = val.map((item) => {
      const opt = field?.options?.find((o) => o.value === item);
      return opt ? opt.noteText : item;
    });
    return mapped.join(joinSep ?? ', ');
  }

  if (typeof val === 'number') return String(val);

  const opt = field?.options?.find((o) => o.value === val);
  return opt ? opt.noteText : String(val);
}

function hasAllRequired(
  requireFields: string[] | undefined,
  scope: Record<string, AnswerValue | undefined>
): boolean {
  if (!requireFields || requireFields.length === 0) return true;
  return requireFields.every((id) => {
    const v = scope[id];
    if (v === undefined || v === null) return false;
    if (typeof v === 'string') return v.trim().length > 0;
    if (Array.isArray(v)) return v.length > 0;
    return true;
  });
}

function interpolateLine(
  templateStr: string,
  scope: Record<string, AnswerValue | undefined>,
  fieldDict: Record<string, FieldDef>
): string {
  return templateStr
    .replace(/\{\{\s*([a-zA-Z0-9_]+)(?:\s*\|\s*join:"([^"]*)")?\s*\}\}/g, (_, id: string, sep: string) => {
      return formatFieldValue(fieldDict[id], scope[id], sep);
    })
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function renderLines(
  lines: NoteLine[],
  scope: Record<string, AnswerValue | undefined>,
  fieldDict: Record<string, FieldDef>
): string[] {
  const out: string[] = [];
  for (const line of lines) {
    if (!evaluateCondition(line.visibleWhen, scope)) continue;
    if (!hasAllRequired(line.requireFields, scope)) continue;
    const text = interpolateLine(line.text, scope, fieldDict);
    if (text.length > 0) out.push(text);
  }
  return out;
}

export interface RenderedSection {
  title: string;
  lines: string[];
}

export function renderSoapSections(
  template: EncounterTemplate,
  state: WorkflowState
): RenderedSection[] {
  const fieldDict = buildFieldDictionary(template);
  const rendered: RenderedSection[] = [];

  for (const section of template.noteTemplate.sections) {
    if (!evaluateCondition(section.visibleWhen, state.answers.fields)) continue;

    const sectionLines: string[] = [];

    for (const block of section.blocks) {
      if (block.kind === 'lines') {
        sectionLines.push(...renderLines(block.lines, state.answers.fields, fieldDict));
      } else if (block.kind === 'repeat') {
        const items = state.answers.groups[block.repeatOn] ?? [];
        for (const item of items) {
          const scope: Record<string, AnswerValue | undefined> = {
            ...state.answers.fields,
            ...item,
          };
          const itemLines = renderLines(block.lines, scope, fieldDict);
          if (itemLines.length === 0 && !block.itemHeader) continue;

          if (block.itemHeader) {
            const header = interpolateLine(block.itemHeader, scope, fieldDict);
            if (header && itemLines.length > 0) {
              sectionLines.push(header);
            }
          }
          sectionLines.push(...itemLines);
        }
      }
    }

    if (sectionLines.length > 0) {
      rendered.push({ title: section.title.trim(), lines: sectionLines });
    }
  }

  return rendered;
}

export function renderSoapNote(template: EncounterTemplate, state: WorkflowState): string {
  return renderSoapSections(template, state)
    .map((sec) => `${sec.title}\n${sec.lines.join('\n')}`)
    .join('\n\n');
}

export interface CombinedEncounterEntry {
  template: EncounterTemplate;
  state: WorkflowState;
}

export function renderCombinedSoapNote(entries: CombinedEncounterEntry[]): string {
  if (entries.length === 0) return '';
  if (entries.length === 1) return renderSoapNote(entries[0].template, entries[0].state);

  const merged = new Map<string, string[]>();

  entries.forEach(({ template, state }, idx) => {
    const sections = renderSoapSections(template, state);

    for (const sec of sections) {
      const existing = merged.get(sec.title) ?? [];

      const linesToAdd =
        idx === 0
          ? sec.lines
          : sec.lines.filter((line) => {
              // Avoid duplicating Med Hx if the primary template already output it
              if (line.startsWith('Med Hx:') && existing.some((l) => l.startsWith('Med Hx:'))) {
                return false;
              }
              return true;
            });

      if (linesToAdd.length > 0) {
        merged.set(sec.title, [...existing, ...linesToAdd]);
      }
    }
  });

  return Array.from(merged.entries())
    .map(([title, lines]) => `${title}\n${lines.join('\n')}`)
    .join('\n\n');
}