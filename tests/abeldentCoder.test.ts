import { describe, expect, it } from 'vitest';
import { generateAbeldentCodes } from '../src/core/abeldentCoder';
import { createInitialState } from '../src/core/workflow';
import restoTpl from '../templates/direct-restoration.v1.json';
import endoTpl from '../templates/root-canal-therapy.v1.json';
import sedationTpl from '../templates/minimal-sedation-ontario.v1.json';
import { EncounterTemplate } from '../src/core/types';

describe('abeldentCoder', () => {
  it('codes a permanent molar 3-surface bonded composite as 23323', () => {
    const tpl = restoTpl as EncounterTemplate;
    const state = createInitialState(tpl);
    state.answers.groups.teeth = [
      {
        tooth: '36',
        restoration_type: 'Composite Resin',
        surfaces: ['M', 'O', 'D'],
        etch_bond: 'Selective-Etch + Universal',
      },
    ];
    const res = generateAbeldentCodes({ primary: { template: tpl, state }, addOn: null });
    expect(res.items[0].code).toBe('23323');
    expect(res.items[0].tooth).toBe('36');
    expect(res.items[0].surfaces).toBe('MOD');
  });

  it('codes a 3-canal calcified RCT as 33134', () => {
    const tpl = endoTpl as EncounterTemplate;
    const state = createInitialState(tpl);
    state.answers.fields.tooth = '46';
    state.answers.fields.canals_found = '3';
    state.answers.fields.tx_stage = 'Single-Visit Complete RCT';
    state.answers.fields.complexity_flags = ['Calcified Canal'];

    const res = generateAbeldentCodes({ primary: { template: tpl, state }, addOn: null });
    expect(res.items[0].code).toBe('33134');
  });

  it('codes linked oral sedation duration into 15-min units (9242x)', () => {
    const primaryTpl = restoTpl as EncounterTemplate;
    const addOnTpl = sedationTpl as EncounterTemplate;
    const pState = createInitialState(primaryTpl);
    const aState = createInitialState(addOnTpl);
    aState.answers.fields.sedation_modality = 'Oral Minimal Sedation';
    aState.answers.fields.start_time = '09:00';
    aState.answers.fields.discharge_time = '09:45';

    const res = generateAbeldentCodes({
      primary: { template: primaryTpl, state: pState },
      addOn: { template: addOnTpl, state: aState },
    });
    expect(res.items.find((i) => i.source === 'addOn')?.code).toBe('92423');
  });
});