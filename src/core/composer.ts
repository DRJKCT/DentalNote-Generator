import { renderCombinedSoapNote } from './renderer';
import {
  AnswerValue,
  EncounterTemplate,
  WorkflowNode,
  WorkflowState,
} from './types';
import {
  applyPreset,
  createInitialState,
  getMissingRequiredFields,
  getVisibleNodes,
  MissingFieldWarning,
  pruneHiddenAnswers,
} from './workflow';

export interface TemplateSessionItem {
  template: EncounterTemplate;
  state: WorkflowState;
}

export interface CombinedWorkflowSession {
  primary: TemplateSessionItem;
  addOn: TemplateSessionItem | null;
}

const LA_MG_PER_CARPULE: Record<string, number> = {
  lido_2_100k: 36,
  arti_4_100k: 72,
  arti_4_200k: 72,
  mepi_3_plain: 54,
  mepi_2_levo: 36,
  bupiv_05_200k: 9,
};

const SHARED_SEDATION_FIELDS = new Set([
  'med_hx',
  'med_hx_details',
  'la_used',
  'la_agent',
  'la_carpules',
  'dental_procedure_performed',
]);

function summarizePrimaryProcedure(
  primaryTemplate: EncounterTemplate,
  primaryState: WorkflowState
): string {
  const fields = primaryState.answers.fields;
  const teethGroup =
    primaryState.answers.groups['teeth'] ?? primaryState.answers.groups['implants'];

  if (teethGroup && teethGroup.length > 0) {
    const toothNums = teethGroup
      .map((item) => item['tooth_fdi'] ?? item['site_fdi'])
      .filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
    if (toothNums.length > 0) {
      return `${primaryTemplate.name} — Site(s)/Tooth(s): ${toothNums.join(', ')} (see linked procedure note)`;
    }
  }

  const singleTooth = fields['tooth_fdi'] ?? fields['site_fdi'];
  if (typeof singleTooth === 'string' && singleTooth.trim().length > 0) {
    return `${primaryTemplate.name} — ${singleTooth} (see linked procedure note)`;
  }

  return `${primaryTemplate.name} (see linked procedure note)`;
}

/** Syncs Med Hx, Local Anesthetic, and Procedure Summary from Primary -> Add-On */
export function syncAddOnFromPrimary(
  primary: TemplateSessionItem,
  addOn: TemplateSessionItem
): TemplateSessionItem {
  const pFields = primary.state.answers.fields;
  const nextFields: Record<string, AnswerValue> = {
    ...addOn.state.answers.fields,
  };

  if (pFields['med_hx'] !== undefined) {
    nextFields['med_hx'] = pFields['med_hx'];
  }
  if (pFields['med_hx_details'] !== undefined) {
    nextFields['med_hx_details'] = pFields['med_hx_details'];
  } else {
    delete nextFields['med_hx_details'];
  }

  if (addOn.template.id === 'minimal-sedation-ontario') {
    nextFields['dental_procedure_performed'] = summarizePrimaryProcedure(
      primary.template,
      primary.state
    );

    const pAnesth = pFields['anesthesia_used'];
    if (pAnesth === 'yes' || pAnesth === 'none') {
      nextFields['la_used'] = pAnesth;
    }

    if (pAnesth === 'yes') {
      const agent = pFields['la_agent'];
      const carpules = pFields['la_carpules'];

      if (typeof agent === 'string') nextFields['la_agent'] = agent;
      if (typeof carpules === 'number') nextFields['la_carpules'] = carpules;

      if (
        typeof agent === 'string' &&
        typeof carpules === 'number' &&
        LA_MG_PER_CARPULE[agent] &&
        !nextFields['la_dose_mg']
      ) {
        const totalMg = Math.round(carpules * LA_MG_PER_CARPULE[agent] * 10) / 10;
        nextFields['la_dose_mg'] = `${totalMg} mg`;
      }
    }
  }

  const syncedState = pruneHiddenAnswers(addOn.template, {
    ...addOn.state,
    answers: {
      ...addOn.state.answers,
      fields: nextFields,
    },
  });

  return { template: addOn.template, state: syncedState };
}

/** Attach an Add-On template (e.g., SED) to an active Primary procedure */
export function attachAddOnTemplate(
  primary: TemplateSessionItem,
  addOnTemplate: EncounterTemplate,
  presetId: string | null = primary.state.activePresetId
): CombinedWorkflowSession {
  let addOnState = createInitialState(addOnTemplate);
  if (presetId && addOnTemplate.presets?.[presetId]) {
    addOnState = applyPreset(addOnTemplate, addOnState, presetId);
  }

  const syncedAddOn = syncAddOnFromPrimary(primary, {
    template: addOnTemplate,
    state: addOnState,
  });

  const nav = getAddOnVisibleNodes(primary, syncedAddOn);
  syncedAddOn.state.currentNodeKey = nav[0]?.key ?? null;

  return { primary, addOn: syncedAddOn };
}

/**
 * If user opened SED first and wants to bootstrap a Procedure template:
 * Promotes the Procedure to Primary and keeps existing SED answers as the Add-On.
 */
export function bootstrapProcedureFromSedation(
  sedationItem: TemplateSessionItem,
  procedureTemplate: EncounterTemplate,
  presetId: string | null = sedationItem.state.activePresetId
): CombinedWorkflowSession {
  let procState = createInitialState(procedureTemplate);
  if (presetId && procedureTemplate.presets?.[presetId]) {
    procState = applyPreset(procedureTemplate, procState, presetId);
  }

  const sFields = sedationItem.state.answers.fields;
  const procFields: Record<string, AnswerValue> = { ...procState.answers.fields };
  if (sFields['med_hx'] !== undefined) procFields['med_hx'] = sFields['med_hx'];
  if (sFields['med_hx_details'] !== undefined) procFields['med_hx_details'] = sFields['med_hx_details'];
  if (sFields['la_agent'] !== undefined) procFields['la_agent'] = sFields['la_agent'];
  if (sFields['la_carpules'] !== undefined) procFields['la_carpules'] = sFields['la_carpules'];

  const primary: TemplateSessionItem = {
    template: procedureTemplate,
    state: pruneHiddenAnswers(procedureTemplate, {
      ...procState,
      answers: { ...procState.answers, fields: procFields },
    }),
  };

  const syncedAddOn = syncAddOnFromPrimary(primary, sedationItem);
  return { primary, addOn: syncedAddOn };
}

/** Returns visible nodes for the Add-On while hiding fields already owned by Primary */
export function getAddOnVisibleNodes(
  primary: TemplateSessionItem,
  addOn: TemplateSessionItem,
  applyPresetSkip = addOn.state.skipPresetFilled
): WorkflowNode[] {
  const nodes = getVisibleNodes(addOn.template, addOn.state, applyPresetSkip);
  const primaryHasMedHx = primary.state.answers.fields['med_hx'] !== undefined;

  return nodes.filter((node) => {
    if (node.kind !== 'field') return true;
    if (addOn.template.id === 'minimal-sedation-ontario' && SHARED_SEDATION_FIELDS.has(node.field.id)) {
      if (node.field.id === 'la_agent' || node.field.id === 'la_carpules' || node.field.id === 'la_used') {
        return primary.state.answers.fields['anesthesia_used'] === undefined;
      }
      if (node.field.id === 'med_hx' || node.field.id === 'med_hx_details') {
        return !primaryHasMedHx;
      }
      if (node.field.id === 'dental_procedure_performed') {
        return false;
      }
    }
    return true;
  });
}

/** Combined missing-required validation across both Primary and Add-On */
export function getCombinedMissingFields(session: CombinedWorkflowSession): MissingFieldWarning[] {
  const primaryMissing = getMissingRequiredFields(session.primary.template, session.primary.state);
  if (!session.addOn) return primaryMissing;

  const addOnMissing = getMissingRequiredFields(session.addOn.template, session.addOn.state).map((w) => ({
    ...w,
    nodeKey: `addOn.${w.nodeKey}`,
    label: `[${session.addOn!.template.shortCode}] ${w.label}`,
  }));

  return [...primaryMissing, ...addOnMissing];
}

/** Renders Primary + Add-On into ONE unified SOAP note */
export function renderSessionSoapNote(session: CombinedWorkflowSession): string {
  const entries = session.addOn ? [session.primary, session.addOn] : [session.primary];
  return renderCombinedSoapNote(entries);
}