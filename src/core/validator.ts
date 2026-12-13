import { EncounterTemplate, FieldDef } from './types';

const VALID_FDI_TEETH = new Set<string>([
  // Permanent quadrants 1-4
  '11', '12', '13', '14', '15', '16', '17', '18',
  '21', '22', '23', '24', '25', '26', '27', '28',
  '31', '32', '33', '34', '35', '36', '37', '38',
  '41', '42', '43', '44', '45', '46', '47', '48',
  // Primary quadrants 5-8
  '51', '52', '53', '54', '55',
  '61', '62', '63', '64', '65',
  '71', '72', '73', '74', '75',
  '81', '82', '83', '84', '85',
]);

export function isValidFdiTooth(input: string): boolean {
  return VALID_FDI_TEETH.has(input.trim());
}

export function validateTemplate(raw: unknown): { valid: boolean; errors: string[]; template?: EncounterTemplate } {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object') {
    return { valid: false, errors: ['Template must be a JSON object.'] };
  }

  const tpl = raw as Partial<EncounterTemplate>;
  if (tpl.schemaVersion !== '1.0.0') {
    errors.push(`Unsupported schemaVersion "${String(tpl.schemaVersion)}". Expected "1.0.0".`);
  }
  if (!tpl.id || typeof tpl.id !== 'string') errors.push('Missing template "id".');
  if (!tpl.name || typeof tpl.name !== 'string') errors.push('Missing template "name".');
  if (!Array.isArray(tpl.steps) || tpl.steps.length === 0) {
    errors.push('Template must define at least one step.');
  }
  if (!tpl.noteTemplate || !Array.isArray(tpl.noteTemplate.sections)) {
    errors.push('Template must define "noteTemplate.sections".');
  }

  const seenIds = new Set<string>();
  const validateField = (field: FieldDef, context: string) => {
    if (!field.id) errors.push(`${context}: field missing "id".`);
    if (!field.label) errors.push(`${context} (${field.id}): missing "label".`);
    if (
      (field.questionType === 'single_select' ||
        field.questionType === 'multi_select' ||
        field.questionType === 'searchable_select') &&
      (!Array.isArray(field.options) || field.options.length === 0)
    ) {
      errors.push(`${context} (${field.id}): select field requires non-empty "options".`);
    }
  };

  for (const step of tpl.steps ?? []) {
    if (seenIds.has(step.id)) errors.push(`Duplicate step id "${step.id}".`);
    seenIds.add(step.id);

    if (step.kind === 'field') {
      validateField(step, `step ${step.id}`);
    } else if (step.kind === 'repeatable_group') {
      const groupIds = new Set<string>();
      for (const f of step.fields ?? []) {
        if (groupIds.has(f.id)) errors.push(`Group ${step.id}: duplicate field id "${f.id}".`);
        groupIds.add(f.id);
        validateField(f, `group ${step.id}`);
      }
    } else {
      errors.push(`Unknown step kind in "${(step as { id?: string }).id}".`);
    }
  }

  return errors.length === 0
    ? { valid: true, errors: [], template: tpl as EncounterTemplate }
    : { valid: false, errors };
}