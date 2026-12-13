import { evaluateCondition } from './conditions';
import { isValidFdiTooth } from './validator';
import {
  AnswerValue,
  EncounterTemplate,
  FieldDef,
  GroupItemAnswers,
  WorkflowNode,
  WorkflowState,
} from './types';

export function createInitialState(template: EncounterTemplate): WorkflowState {
  const groups: Record<string, GroupItemAnswers[]> = {};
  for (const step of template.steps) {
    if (step.kind === 'repeatable_group') {
      groups[step.id] = Array.from({ length: Math.max(1, step.minItems) }, () => ({}));
    }
  }

  const state: WorkflowState = {
    templateId: template.id,
    answers: { fields: {}, groups },
    activePresetId: null,
    presetFilledKeys: [],
    skipPresetFilled: false,
    currentNodeKey: null,
  };

  const nodes = getVisibleNodes(template, state, false);
  state.currentNodeKey = nodes[0]?.key ?? null;
  return state;
}

export function isAnswered(field: FieldDef, value: AnswerValue | undefined): boolean {
  if (value === undefined || value === null) return false;
  if (typeof value === 'string') {
    if (value.trim().length === 0) return false;
    if (field.questionType === 'fdi_tooth') return isValidFdiTooth(value);
    return true;
  }
  if (typeof value === 'number') return !Number.isNaN(value);
  if (Array.isArray(value)) return value.length > 0;
  return false;
}

export function getVisibleNodes(
  template: EncounterTemplate,
  state: WorkflowState,
  applyPresetSkip = state.skipPresetFilled
): WorkflowNode[] {
  const nodes: WorkflowNode[] = [];
  const presetSet = new Set(state.presetFilledKeys);

  for (const step of template.steps) {
    if (step.kind === 'field') {
      if (!evaluateCondition(step.visibleWhen, state.answers.fields)) continue;
      if (applyPresetSkip && (presetSet.has(step.id) || !step.required)) continue;

      nodes.push({
        kind: 'field',
        key: step.id,
        section: step.section ?? 'General',
        field: step,
      });
    } else {
      const items = state.answers.groups[step.id] ?? [{}];
      items.forEach((itemAnswers, itemIndex) => {
        const mergedScope: Record<string, AnswerValue | undefined> = {
          ...state.answers.fields,
          ...itemAnswers,
        };

        for (const field of step.fields) {
          if (!evaluateCondition(field.visibleWhen, mergedScope)) continue;
          const nodeKey = `${step.id}.${itemIndex}.${field.id}`;
          if (applyPresetSkip && (presetSet.has(nodeKey) || !field.required)) continue;

          nodes.push({
            kind: 'group_field',
            key: nodeKey,
            section: `${step.section} (${step.itemLabel} #${itemIndex + 1})`,
            groupId: step.id,
            itemIndex,
            itemLabel: step.itemLabel,
            field,
          });
        }

        nodes.push({
          kind: 'group_action',
          key: `${step.id}.${itemIndex}.__action`,
          section: `${step.section} (${step.itemLabel} #${itemIndex + 1})`,
          groupId: step.id,
          itemIndex,
          itemLabel: step.itemLabel,
          canAddMore: items.length < step.maxItems,
        });
      });
    }
  }

  return nodes;
}

export function getNodeValue(state: WorkflowState, node: WorkflowNode): AnswerValue | undefined {
  if (node.kind === 'field') return state.answers.fields[node.field.id];
  if (node.kind === 'group_field') {
    return state.answers.groups[node.groupId]?.[node.itemIndex]?.[node.field.id];
  }
  return undefined;
}

export function setNodeAnswer(
  template: EncounterTemplate,
  state: WorkflowState,
  node: WorkflowNode,
  value: AnswerValue
): WorkflowState {
  if (node.kind === 'group_action') return state;

  const nextFields = { ...state.answers.fields };
  const nextGroups: Record<string, GroupItemAnswers[]> = {};
  for (const [k, arr] of Object.entries(state.answers.groups)) {
    nextGroups[k] = arr.map((item) => ({ ...item }));
  }

  if (node.kind === 'field') {
    nextFields[node.field.id] = value;
  } else {
    nextGroups[node.groupId][node.itemIndex][node.field.id] = value;
  }

  const nextPresetKeys = state.presetFilledKeys.filter((k) => k !== node.key);

  const nextState: WorkflowState = {
    ...state,
    answers: { fields: nextFields, groups: nextGroups },
    presetFilledKeys: nextPresetKeys,
  };

  return pruneHiddenAnswers(template, nextState);
}

/** Ensures manual conditional child answers don't linger if a parent answer changes, while keeping preset defaults intact. */
export function pruneHiddenAnswers(template: EncounterTemplate, state: WorkflowState): WorkflowState {
  const presetSet = new Set(state.presetFilledKeys);
  const nextFields = { ...state.answers.fields };
  const nextGroups: Record<string, GroupItemAnswers[]> = {};
  for (const [k, arr] of Object.entries(state.answers.groups)) {
    nextGroups[k] = arr.map((item) => ({ ...item }));
  }

  for (const step of template.steps) {
    if (step.kind === 'field') {
      if (!presetSet.has(step.id) && !evaluateCondition(step.visibleWhen, nextFields)) {
        delete nextFields[step.id];
      }
    } else {
      const items = nextGroups[step.id] ?? [];
      items.forEach((item, idx) => {
        const merged = { ...nextFields, ...item };
        for (const f of step.fields) {
          const nodeKey = `${step.id}.${idx}.${f.id}`;
          if (!presetSet.has(nodeKey) && !evaluateCondition(f.visibleWhen, merged)) {
            delete item[f.id];
          }
        }
      });
    }
  }

  return { ...state, answers: { fields: nextFields, groups: nextGroups } };
}

export function applyPreset(
  template: EncounterTemplate,
  state: WorkflowState,
  presetId: string
): WorkflowState {
  const preset = template.presets?.[presetId];
  if (!preset) return state;

  const nextFields = { ...state.answers.fields };
  const filledKeys: string[] = [];

  for (const [k, v] of Object.entries(preset.encounterDefaults ?? {})) {
    if (nextFields[k] === undefined) {
      nextFields[k] = v;
      filledKeys.push(k);
    }
  }

  const nextGroups: Record<string, GroupItemAnswers[]> = {};
  for (const [groupId, items] of Object.entries(state.answers.groups)) {
    const defaults = preset.groupDefaults?.[groupId] ?? {};
    nextGroups[groupId] = items.map((item, idx) => {
      const updated = { ...item };
      for (const [k, v] of Object.entries(defaults)) {
        if (updated[k] === undefined) {
          updated[k] = v;
          filledKeys.push(`${groupId}.${idx}.${k}`);
        }
      }
      return updated;
    });
  }

  const nextState: WorkflowState = pruneHiddenAnswers(template, {
    ...state,
    answers: { fields: nextFields, groups: nextGroups },
    activePresetId: presetId,
    presetFilledKeys: Array.from(new Set([...state.presetFilledKeys, ...filledKeys])),
    skipPresetFilled: true,
  });

  const nav = getVisibleNodes(template, nextState, true);
  if (!nav.some((n) => n.key === nextState.currentNodeKey)) {
    nextState.currentNodeKey = nav[0]?.key ?? null;
  }
  return nextState;
}

export function addGroupItem(
  template: EncounterTemplate,
  state: WorkflowState,
  groupId: string
): WorkflowState {
  const step = template.steps.find(
    (s) => s.kind === 'repeatable_group' && s.id === groupId
  );
  if (!step || step.kind !== 'repeatable_group') return state;

  const existing = state.answers.groups[groupId] ?? [];
  if (existing.length >= step.maxItems) return state;

  const newIdx = existing.length;
  const newItem: GroupItemAnswers = {};
  const addedKeys: string[] = [];

  if (state.activePresetId) {
    const defaults = template.presets?.[state.activePresetId]?.groupDefaults?.[groupId] ?? {};
    for (const [k, v] of Object.entries(defaults)) {
      newItem[k] = v;
      addedKeys.push(`${groupId}.${newIdx}.${k}`);
    }
  }

  const nextState: WorkflowState = {
    ...state,
    answers: {
      ...state.answers,
      groups: {
        ...state.answers.groups,
        [groupId]: [...existing, newItem],
      },
    },
    presetFilledKeys: [...state.presetFilledKeys, ...addedKeys],
  };

  const nav = getVisibleNodes(template, nextState);
  const firstNewNode = nav.find(
    (n) => n.kind === 'group_field' && n.groupId === groupId && n.itemIndex === newIdx
  );
  return {
    ...nextState,
    currentNodeKey: firstNewNode?.key ?? nextState.currentNodeKey,
  };
}

export function removeGroupItem(
  template: EncounterTemplate,
  state: WorkflowState,
  groupId: string,
  itemIndex: number
): WorkflowState {
  const step = template.steps.find((s) => s.kind === 'repeatable_group' && s.id === groupId);
  if (!step || step.kind !== 'repeatable_group') return state;

  const existing = state.answers.groups[groupId] ?? [];
  if (existing.length <= step.minItems) return state;

  const nextItems = existing.filter((_, idx) => idx !== itemIndex);
  const nextState: WorkflowState = {
    ...state,
    answers: {
      ...state.answers,
      groups: { ...state.answers.groups, [groupId]: nextItems },
    },
  };
  const nav = getVisibleNodes(template, nextState);
  return { ...nextState, currentNodeKey: nav[0]?.key ?? null };
}

export interface MissingFieldWarning {
  nodeKey: string;
  label: string;
}

export function getMissingRequiredFields(
  template: EncounterTemplate,
  state: WorkflowState
): MissingFieldWarning[] {
  const allVisible = getVisibleNodes(template, state, false);
  const missing: MissingFieldWarning[] = [];

  for (const node of allVisible) {
    if (node.kind === 'group_action') continue;
    if (!node.field.required) continue;

    const val = getNodeValue(state, node);
    if (!isAnswered(node.field, val)) {
      const prefix = node.kind === 'group_field' ? `${node.itemLabel} #${node.itemIndex + 1} — ` : '';
      missing.push({ nodeKey: node.key, label: `${prefix}${node.field.label}` });
    }
  }
  return missing;
}