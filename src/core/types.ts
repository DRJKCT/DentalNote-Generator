export type QuestionType =
  | 'single_select'
  | 'multi_select'
  | 'searchable_select'
  | 'fdi_tooth'
  | 'number_stepper'
  | 'text'
  | 'tx_sequence';

export type ConditionOp = 'equals' | 'notEquals' | 'in' | 'containsAny';

export type ConditionExpr =
  | {
      field: string;
      op: ConditionOp;
      value: string | number | Array<string | number>;
    }
  | { and: ConditionExpr[] }
  | { or: ConditionExpr[] };

export interface FieldOption {
  value: string;
  label: string;
  noteText: string;
}

export interface FieldDef {
  id: string;
  section?: string;
  label: string;
  questionType: QuestionType;
  required: boolean;
  placeholder?: string;
  options?: FieldOption[];
  min?: number;
  max?: number;
  step?: number;
  defaultValue?: number;
  sourceField?: string;
  visibleWhen?: ConditionExpr;
}

export interface SingleFieldStep extends FieldDef {
  kind: 'field';
}

export interface RepeatableGroupStep {
  kind: 'repeatable_group';
  id: string;
  section: string;
  label: string;
  itemLabel: string;
  minItems: number;
  maxItems: number;
  fields: FieldDef[];
}

export type TemplateStep = SingleFieldStep | RepeatableGroupStep;

export interface PresetConfig {
  label: string;
  hotkey?: string;
  encounterDefaults?: Record<string, AnswerValue>;
  groupDefaults?: Record<string, Record<string, AnswerValue>>;
}

export interface NoteLine {
  text: string;
  visibleWhen?: ConditionExpr;
  requireFields?: string[];
}

export type NoteBlock =
  | { kind: 'lines'; lines: NoteLine[] }
  | {
      kind: 'repeat';
      repeatOn: string;
      itemHeader?: string;
      lines: NoteLine[];
    };

export interface NoteSection {
  id: string;
  title: string;
  visibleWhen?: ConditionExpr;
  blocks: NoteBlock[];
}

export interface EncounterTemplate {
  schemaVersion: string;
  id: string;
  templateVersion: string;
  name: string;
  shortCode: string;
  description?: string;
  presets?: Record<string, PresetConfig>;
  steps: TemplateStep[];
  noteTemplate: {
    header?: string;
    sections: NoteSection[];
  };
}

export type AnswerValue = string | number | string[];
export type GroupItemAnswers = Record<string, AnswerValue>;

export interface WorkflowAnswers {
  fields: Record<string, AnswerValue>;
  groups: Record<string, GroupItemAnswers[]>;
}

export interface WorkflowState {
  templateId: string;
  answers: WorkflowAnswers;
  activePresetId: string | null;
  presetFilledKeys: string[];
  skipPresetFilled: boolean;
  currentNodeKey: string | null;
}

export type WorkflowNode =
  | {
      kind: 'field';
      key: string;
      section: string;
      field: FieldDef;
    }
  | {
      kind: 'group_field';
      key: string;
      section: string;
      groupId: string;
      itemIndex: number;
      itemLabel: string;
      field: FieldDef;
    }
  | {
      kind: 'group_action';
      key: string;
      section: string;
      groupId: string;
      itemIndex: number;
      itemLabel: string;
      canAddMore: boolean;
    };