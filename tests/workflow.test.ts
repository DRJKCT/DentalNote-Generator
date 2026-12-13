import { describe, expect, it } from 'vitest';
import restoJson from '../templates/direct-restoration.v1.json';
import emergencyJson from '../templates/emergency-exam.v1.json';
import { validateTemplate } from '../src/core/validator';
import {
  addGroupItem,
  applyPreset,
  createInitialState,
  getMissingRequiredFields,
  getVisibleNodes,
  setNodeAnswer,
} from '../src/core/workflow';
import { renderSoapNote } from '../src/core/renderer';
import { EncounterTemplate } from '../src/core/types';

describe('JSON Template Validation', () => {
  it('validates direct-restoration and emergency-exam templates', () => {
    expect(validateTemplate(restoJson).valid).toBe(true);
    expect(validateTemplate(emergencyJson).valid).toBe(true);
  });
});

describe('Direct Restoration Workflow & SOAP Rendering', () => {
  const resto = restoJson as EncounterTemplate;

  it('skips LA fields when anesthesia_used is none and skips matrix for occlusal-only', () => {
    let state = createInitialState(resto);
    const findNode = (key: string) => getVisibleNodes(resto, state, false).find((n) => n.key === key)!;

    state = setNodeAnswer(resto, state, findNode('anesthesia_used'), 'none');
    const keysAfterNoLa = getVisibleNodes(resto, state, false).map((n) => n.key);
    expect(keysAfterNoLa).not.toContain('la_agent');
    expect(keysAfterNoLa).not.toContain('la_carpules');

    state = setNodeAnswer(resto, state, findNode('teeth.0.tooth_fdi'), '36');
    state = setNodeAnswer(resto, state, findNode('teeth.0.surfaces'), ['O']);
    const keysAfterOcclusal = getVisibleNodes(resto, state, false).map((n) => n.key);
    expect(keysAfterOcclusal).not.toContain('teeth.0.matrix');

    const note = renderSoapNote(resto, state);
    expect(note).toContain('Anesthesia: None administered.');
    expect(note).not.toContain('- Matrix:');
  });

  it('applies F2 Standard Protocol, supports multi-tooth loop, and renders complete SOAP note', () => {
    let state = createInitialState(resto);
    state = applyPreset(resto, state, 'standard');

    // Preset skips pre-filled steps; only variable nodes remain
    const remainingKeys = getVisibleNodes(resto, state, true).map((n) => n.key);
    expect(remainingKeys).toEqual([
      'la_carpules',
      'la_technique',
      'la_second_used',
      'teeth.0.tooth_fdi',
      'teeth.0.surfaces',
      'teeth.0.__action',
    ]);

    const getNode = (key: string) => getVisibleNodes(resto, state, false).find((n) => n.key === key)!;
    state = setNodeAnswer(resto, state, getNode('la_carpules'), 2);
    state = setNodeAnswer(resto, state, getNode('la_technique'), ['infiltration']);
    state = setNodeAnswer(resto, state, getNode('la_second_used'), 'no');
    state = setNodeAnswer(resto, state, getNode('teeth.0.tooth_fdi'), '16');
    state = setNodeAnswer(resto, state, getNode('teeth.0.surfaces'), ['M', 'O', 'D']);
    state = setNodeAnswer(resto, state, getNode('teeth.0.shade'), 'A2');
    state = setNodeAnswer(resto, state, getNode('teeth.0.composite_type'), 'packable_universal');

    // Add Tooth #2 (15 DO with deep caries + RMGIC liner)
    state = addGroupItem(resto, state, 'teeth');
    state = setNodeAnswer(resto, state, getNode('teeth.1.tooth_fdi'), '15');
    state = setNodeAnswer(resto, state, getNode('teeth.1.surfaces'), ['D', 'O']);
    state = setNodeAnswer(resto, state, getNode('teeth.1.shade'), 'A2');
    state = setNodeAnswer(resto, state, getNode('teeth.1.composite_type'), 'packable_universal');
    state = setNodeAnswer(resto, state, getNode('teeth.1.excavation'), 'deep_ipc');
    state = setNodeAnswer(resto, state, getNode('teeth.1.liner_material'), 'rmgic');

    // Optional Objective / Plan free-text notes are new fields on this template.
    state = setNodeAnswer(resto, state, getNode('objective_notes'), 'Deep caries 15 DO; 16 MOD recurrent caries.');
    state = setNodeAnswer(resto, state, getNode('plan_notes'), 'Monitor 15; 46 review at next recall.');

    expect(getMissingRequiredFields(resto, state)).toEqual([]);

    const note = renderSoapNote(resto, state);
    expect(note).toContain('S:\nMed Hx: Reviewed, no changes.');
    // Isolation belongs to the treatment (P:) block, not to the objective finding.
    expect(note).toContain('Tooth 16 (MOD): Lesion/defect confirmed clinically.');
    expect(note).not.toContain('isolated with');
    expect(note).toContain('- Isolation: Cotton rolls, Dry angles and HVE.');
    expect(note).toContain('Tooth 15 (DO): Deep caries approximating pulp; indirect pulp cap indicated (Liner: RMGIC (Vitrebond / Fuji)).');
    expect(note).toContain('- Material: Composite resin — 3M Filtek One Bulk Fill (packable/universal, Shade A2) — Selective enamel etch + universal bond; Bulk-fill light-cured.');
    expect(note).toContain('Consent: Informed consent (risks, benefits, alternatives, and potential post-op sensitivity) obtained and verified with patient.');
    expect(note).toContain('Verification: Verified procedure intra-orally and radiographically.');
    expect(note).toContain('Notes: Deep caries 15 DO; 16 MOD recurrent caries.');
    expect(note).toContain('Plan notes: Monitor 15; 46 review at next recall.');
  });

  it('records the bulk-fill packable with flowable liner protocol', () => {
    let state = createInitialState(resto);
    state = applyPreset(resto, state, 'standard');
    const getNode = (key: string) => getVisibleNodes(resto, state, false).find((n) => n.key === key)!;

    state = setNodeAnswer(resto, state, getNode('la_carpules'), 1);
    state = setNodeAnswer(resto, state, getNode('la_technique'), ['infiltration']);
    state = setNodeAnswer(resto, state, getNode('la_second_used'), 'no');
    state = setNodeAnswer(resto, state, getNode('teeth.0.tooth_fdi'), '16');
    state = setNodeAnswer(resto, state, getNode('teeth.0.surfaces'), ['M', 'O', 'D']);
    state = setNodeAnswer(resto, state, getNode('teeth.0.shade'), 'A2');
    state = setNodeAnswer(
      resto,
      state,
      getNode('teeth.0.composite_type'),
      'bulk_fill_packable_flow_liner'
    );

    const note = renderSoapNote(resto, state);
    expect(note).toContain('- Liner: 3M Filtek Supreme Flowable.');
    expect(note).toContain(
      '- Material: Composite resin — 3M Filtek One Bulk Fill (Bulk-fill packable with flowable liner, Shade A2) — Selective enamel etch + universal bond; Bulk-fill light-cured.'
    );
    expect(note).not.toContain('Filtek Supreme Ultra');
  });
});

describe('Emergency Exam SOAP Rendering', () => {
  const emg = emergencyJson as EncounterTemplate;

  it('renders emergency SOAP note with conditional Rx line', () => {
    let state = createInitialState(emg);
    state = applyPreset(emg, state, 'standard');
    const getNode = (key: string) => getVisibleNodes(emg, state, false).find((n) => n.key === key)!;

    state = setNodeAnswer(emg, state, getNode('chief_complaint'), 'toothache');
    state = setNodeAnswer(emg, state, getNode('site_fdi'), 'Tooth 46');
    state = setNodeAnswer(emg, state, getNode('symptom_history'), 'Spontaneous pain x 3 days');
    state = setNodeAnswer(emg, state, getNode('clinical_findings'), ['caries', 'io_swelling']);
    state = setNodeAnswer(emg, state, getNode('percussion'), 'pos');
    state = setNodeAnswer(emg, state, getNode('palpation'), 'pos');
    state = setNodeAnswer(emg, state, getNode('cold_test'), 'no_response');
    state = setNodeAnswer(emg, state, getNode('radiographs'), 'pa_taken');
    state = setNodeAnswer(emg, state, getNode('radiograph_findings'), 'PARL at distal root');
    state = setNodeAnswer(emg, state, getNode('pulpal_dx'), 'necrosis');
    state = setNodeAnswer(emg, state, getNode('periapical_dx'), 'aaa');
    state = setNodeAnswer(emg, state, getNode('plan_actions'), ['rx', 'scheduled_rct']);
    state = setNodeAnswer(emg, state, getNode('rx_details'), 'Amoxicillin 500mg TID x 7d (#21)');
    state = setNodeAnswer(emg, state, getNode('post_op'), 'standard_emergency');

    const note = renderSoapNote(emg, state);
    expect(note).toContain('S:\nMed Hx: Reviewed, no changes.\nCC: Patient presents with pain localized to Tooth 46.');
    expect(note).toContain('A:\nTooth 46: Pulpal necrosis; Acute apical abscess.');
    expect(note).toContain('Rx: Amoxicillin 500mg TID x 7d (#21)');
    expect(note).toContain('Verification: Verified procedure/site intra-orally and radiographically.');
  });
});