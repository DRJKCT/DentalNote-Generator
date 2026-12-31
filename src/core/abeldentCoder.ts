import { CombinedWorkflowSession } from './composer';
import { classifyFdiTooth, countSurfaces } from './dentalUtils';
import { AnswerValue } from './types';

export interface AbeldentCodeItem {
  code: string;
  tooth?: string;
  surfaces?: string;
  units?: string;
  lab?: boolean;
  description: string;
  source: 'primary' | 'addOn';
  confidence: 'exact' | 'verify';
  note?: string;
}

export interface AbeldentCodingResult {
  items: AbeldentCodeItem[];
  warnings: string[];
}

function asString(val: AnswerValue | undefined): string {
  return typeof val === 'string' ? val.trim() : '';
}

function asArray(val: AnswerValue | undefined): string[] {
  return Array.isArray(val) ? val.map(String) : [];
}

function asNumber(val: AnswerValue | undefined): number | undefined {
  return typeof val === 'number' && !Number.isNaN(val) ? val : undefined;
}

function formatSurfaces(raw: AnswerValue | undefined): string {
  const order = ['M', 'O', 'D', 'B', 'L', 'F', 'I'];
  const tokens = Array.isArray(raw)
    ? raw.map((s) => String(s).toUpperCase())
    : typeof raw === 'string'
      ? raw.toUpperCase().replace(/[^MODBLFI]/g, '').split('')
      : [];
  const unique = new Set(tokens);
  return order.filter((s) => unique.has(s)).join('');
}

function parseMinutesBetween(startRaw: string, endRaw: string): number | null {
  const parseHHMM = (raw: string): number | null => {
    const clean = raw.trim().toLowerCase();
    const match = clean.match(/^(\d{1,2}):?(\d{2})\s*(am|pm)?$/);
    if (!match) return null;
    let h = Number(match[1]);
    const m = Number(match[2]);
    const ampm = match[3];
    if (ampm === 'pm' && h < 12) h += 12;
    if (ampm === 'am' && h === 12) h = 0;
    if (h > 23 || m > 59) return null;
    return h * 60 + m;
  };

  const s = parseHHMM(startRaw);
  const e = parseHHMM(endRaw);
  if (s === null || e === null) return null;
  const diff = e >= s ? e - s : e + 24 * 60 - s;
  return diff > 0 && diff <= 480 ? diff : null;
}

function getExamRadiographCodes(
  fields: Record<string, AnswerValue>,
  source: 'primary' | 'addOn',
  items: AbeldentCodeItem[],
  warnings: string[]
) {
  const rads = asArray(fields.radiographs_taken);
  const radTooth = asString(fields.xrays_tooth);

  if (rads.includes('PA')) {
    const paCount = Math.min(9, Math.max(1, Math.round(asNumber(fields.pa_count) ?? 1)));
    const hasCount = typeof fields.pa_count === 'number';
    items.push({
      code: `0211${paCount}`,
      tooth: radTooth || undefined,
      description: `Periapical Radiograph (${paCount} ${paCount === 1 ? 'film' : 'films'})`,
      source,
      confidence: hasCount ? 'exact' : 'verify',
      note: hasCount ? undefined : 'Confirm PA film count (02111=1, 02112=2, 02113=3)',
    });
    if (!hasCount) warnings.push('PA taken: confirm number of films (02111 vs 02112+).');
  }

  if (rads.includes('BW')) {
    const bwCount = Math.min(4, Math.max(1, Math.round(asNumber(fields.bw_count) ?? 2)));
    const hasCount = typeof fields.bw_count === 'number';
    items.push({
      code: `0214${bwCount}`,
      description: `Bitewing Radiographs (${bwCount} ${bwCount === 1 ? 'film' : 'films'})`,
      source,
      confidence: hasCount ? 'exact' : 'verify',
      note: hasCount ? undefined : 'Confirm BW count (02142=2 BWs, 02144=4 BWs)',
    });
    if (!hasCount) warnings.push('BWs taken: confirm 2 films (02142) vs 4 films (02144).');
  }

  if (rads.includes('Pan')) {
    items.push({
      code: '02601',
      description: 'Panoramic Radiograph',
      source,
      confidence: 'exact',
    });
  }

  if (rads.includes('CBCT')) {
    items.push({
      code: '07041',
      tooth: radTooth || undefined,
      description: 'CBCT Acquisition (Small FOV)',
      source,
      confidence: 'verify',
      note: 'Verify FOV: 07041 Small / 07042 Medium / 07043 Large + interpretation if billed',
    });
  }
}

function codeDirectRestorations(
  fields: Record<string, AnswerValue>,
  groups: Record<string, Record<string, AnswerValue>[]>,
  source: 'primary' | 'addOn',
  items: AbeldentCodeItem[],
  warnings: string[]
) {
  const teethList = groups.teeth ?? [];
  const rads = asArray(fields.radiographs);
  if (rads.includes('PA')) {
    items.push({
      code: '02111',
      description: 'Periapical Radiograph (1 film)',
      source,
      confidence: 'verify',
      note: 'Confirm PA film count (02111=1, 02112=2)',
    });
  }

  for (const row of teethList) {
    const tooth = asString(row.tooth);
    const restType = asString(row.restoration_type);
    const surfText = formatSurfaces(row.surfaces);
    const surfCount = Math.min(5, Math.max(0, countSurfaces(row.surfaces)));
    const etchBond = asString(row.etch_bond);
    const isBonded =
      etchBond.includes('Etch') ||
      etchBond === 'Self-Etch' ||
      restType === 'Composite Resin' ||
      restType === 'Composite Veneer (Direct)';

    if (!tooth && !restType) continue;

    if (restType === 'Core Build-up') {
      items.push({
        code: isBonded ? '23602' : '23601',
        tooth: tooth || undefined,
        description: `Core Build-up, Tooth-Coloured (${isBonded ? 'Bonded' : 'Non-Bonded'})`,
        source,
        confidence: 'verify',
        note: 'Confirm direct core code vs crown-associated core in ABELdent',
      });
      continue;
    }

    if (restType === 'Composite Veneer (Direct)') {
      items.push({
        code: '23122',
        tooth: tooth || undefined,
        surfaces: surfText || 'F',
        description: 'Direct Composite Veneer (verify full vs partial coverage)',
        source,
        confidence: 'verify',
        note: 'Verify 23122/23123 in your ODA guide if full-labial direct veneer',
      });
      continue;
    }

    if (!tooth || surfCount === 0) {
      if (tooth) warnings.push(`Tooth ${tooth}: select surfaces to compute exact restorative code.`);
      continue;
    }

    const toothClass = classifyFdiTooth(tooth);

    if (restType === 'Amalgam') {
      let prefix = '';
      if (toothClass === 'Primary Anterior' || toothClass === 'Primary Molar') {
        prefix = isBonded ? '2112' : '2111';
      } else if (toothClass === 'Permanent Bicuspid') {
        prefix = isBonded ? '2123' : '2121';
      } else if (toothClass === 'Permanent Molar') {
        prefix = isBonded ? '2124' : '2122';
      } else {
        warnings.push(`Tooth ${tooth}: Amalgam typically coded for posterior/primary teeth.`);
        continue;
      }

      items.push({
        code: `${prefix}${surfCount}`,
        tooth,
        surfaces: surfText,
        description: `${toothClass} Amalgam, ${isBonded ? 'Bonded' : 'Non-Bonded'} (${surfCount}S)`,
        source,
        confidence: 'exact',
      });
      continue;
    }

    const bondedToothColoured =
      restType === 'Glass Ionomer (GIC)' ? etchBond.includes('Etch') : isBonded;

    let prefix = '';
    if (toothClass === 'Permanent Anterior') {
      prefix = bondedToothColoured ? '2311' : '2310';
    } else if (toothClass === 'Permanent Bicuspid') {
      prefix = bondedToothColoured ? '2331' : '2321';
    } else if (toothClass === 'Permanent Molar') {
      prefix = bondedToothColoured ? '2332' : '2322';
    } else if (toothClass === 'Primary Anterior') {
      prefix = bondedToothColoured ? '2341' : '2340';
    } else if (toothClass === 'Primary Molar') {
      prefix = bondedToothColoured ? '2351' : '2350';
    }

    if (prefix) {
      items.push({
        code: `${prefix}${surfCount}`,
        tooth,
        surfaces: surfText,
        description: `${toothClass} ${restType}, ${bondedToothColoured ? 'Bonded' : 'Non-Bonded'} (${surfCount}S)`,
        source,
        confidence: restType === 'Glass Ionomer (GIC)' ? 'verify' : 'exact',
        note:
          restType === 'Glass Ionomer (GIC)'
            ? 'GIC maps to Tooth-Coloured; verify bonded (233xx) vs non-bonded (232xx)'
            : undefined,
      });
    }
  }
}

function codeRootCanal(
  fields: Record<string, AnswerValue>,
  source: 'primary' | 'addOn',
  items: AbeldentCodeItem[],
  warnings: string[]
) {
  const tooth = asString(fields.tooth);
  const canals = asString(fields.canals_found);
  const stage = asString(fields.tx_stage);
  const flags = asArray(fields.complexity_flags);

  if (stage === 'Multi-Visit Initiation (Open & Medicate)') {
    items.push({
      code: '32311',
      tooth: tooth || undefined,
      description: 'Pulpectomy / Open & Medicate (verify permanent vs primary & canal count)',
      source,
      confidence: 'verify',
      note: 'Check 32311-32314 (Pulpectomy) or 39201 (Emergency open & drain)',
    });
    return;
  }

  const canalDigitMap: Record<string, string> = {
    '1': '1',
    '2': '2',
    '3': '3',
    '4+': '4',
  };
  const cDigit = canalDigitMap[canals];
  if (!cDigit) {
    warnings.push('RCT: select number of canals to generate 331xx code.');
    return;
  }

  let fifthDigit = '1';
  let complexityLabel = 'Uncomplicated';
  if (flags.includes('Retreatment')) {
    fifthDigit = '5';
    complexityLabel = 'Retreatment';
  } else if (flags.includes('Calcified Canal')) {
    fifthDigit = '4';
    complexityLabel = 'Calcified';
  } else if (flags.includes('Curved / S-Shaped Canal')) {
    fifthDigit = '3';
    complexityLabel = 'Exceptional Anatomy';
  } else if (flags.includes('Limited Access')) {
    fifthDigit = '2';
    complexityLabel = 'Difficult Access';
  }

  items.push({
    code: `331${cDigit}${fifthDigit}`,
    tooth: tooth || undefined,
    description: `Root Canal Therapy, ${canals} Canal${canals === '1' ? '' : 's'} (${complexityLabel})`,
    source,
    confidence: 'exact',
  });
}

function codeExtractions(
  fields: Record<string, AnswerValue>,
  groups: Record<string, Record<string, AnswerValue>[]>,
  source: 'primary' | 'addOn',
  items: AbeldentCodeItem[],
  warnings: string[]
) {
  const rad = asString(fields.radiographs_pre_post);
  if (rad.includes('Both Pre & Post PA')) {
    items.push({ code: '02112', description: 'Periapical Radiographs (2 films)', source, confidence: 'exact' });
  } else if (rad.includes('PA')) {
    items.push({ code: '02111', description: 'Periapical Radiograph (1 film)', source, confidence: 'exact' });
  } else if (rad.includes('Pan')) {
    items.push({ code: '02601', description: 'Panoramic Radiograph', source, confidence: 'exact' });
  } else if (rad.includes('CBCT')) {
    items.push({
      code: '07041',
      description: 'CBCT Acquisition (Small FOV)',
      source,
      confidence: 'verify',
    });
  }

  const list = groups.extractions ?? [];
  let simpleCount = 0;
  let surgicalCount = 0;

  for (const row of list) {
    const tooth = asString(row.tooth);
    const exoType = asString(row.extraction_type);
    const graft = asString(row.socket_grafting);
    if (!tooth && !exoType) continue;

    if (exoType === 'Simple / Uncomplicated (Forceps/Elevator)') {
      simpleCount += 1;
      const code = simpleCount === 1 ? '71101' : '71109';
      items.push({
        code,
        tooth: tooth || undefined,
        description:
          simpleCount === 1
            ? 'Extraction, Erupted Uncomplicated (Single / 1st Tooth)'
            : 'Extraction, Erupted Uncomplicated (Each Additional Tooth, Same Quad)',
        source,
        confidence: simpleCount === 1 ? 'exact' : 'verify',
        note: simpleCount > 1 ? 'Use 71109 only if same quadrant; otherwise 71101' : undefined,
      });
    } else if (
      exoType === 'Surgical / Sectioned (No Flap)' ||
      exoType === 'Surgical / Flap + Bone Removal'
    ) {
      surgicalCount += 1;
      const code = surgicalCount === 1 ? '71201' : '71209';
      items.push({
        code,
        tooth: tooth || undefined,
        description:
          surgicalCount === 1
            ? 'Extraction, Erupted Complicated / Surgical (1st Tooth)'
            : 'Extraction, Erupted Complicated / Surgical (Each Additional Tooth, Same Quad)',
        source,
        confidence: surgicalCount === 1 ? 'exact' : 'verify',
        note: surgicalCount > 1 ? 'Use 71209 only if same quadrant; otherwise 71201' : undefined,
      });
    } else if (exoType === 'Impacted - Soft Tissue') {
      items.push({
        code: '72111',
        tooth: tooth || undefined,
        description: 'Extraction, Impacted Tooth (Soft Tissue Coverage)',
        source,
        confidence: 'exact',
      });
    } else if (exoType === 'Impacted - Partial Bony') {
      items.push({
        code: '72211',
        tooth: tooth || undefined,
        description: 'Extraction, Impacted Tooth (Partial Bony)',
        source,
        confidence: 'exact',
      });
    } else if (exoType === 'Impacted - Complete Bony') {
      items.push({
        code: '72221',
        tooth: tooth || undefined,
        description: 'Extraction, Impacted Tooth (Complete Bony)',
        source,
        confidence: 'exact',
      });
    } else if (exoType === 'Residual Root Removal') {
      items.push({
        code: '72311',
        tooth: tooth || undefined,
        description: 'Removal of Residual Root (Soft Tissue)',
        source,
        confidence: 'verify',
        note: '72311 Soft tissue vs 72321 Bone removal',
      });
    }

    if (graft === 'Yes - Bone Graft + Membrane') {
      items.push({
        code: '73431',
        tooth: tooth || undefined,
        description: 'Socket / Ridge Preservation Bone Graft (Allograft / Xenograft)',
        source,
        confidence: 'verify',
        note: 'Verify 73431 vs 73411 (Synthetic) / 42611 (Perio)',
      });
      items.push({
        code: '42621',
        tooth: tooth || undefined,
        description: 'Guided Tissue Regeneration — Membrane',
        source,
        confidence: 'verify',
      });
    } else if (graft === 'Yes - Bone Graft Only') {
      items.push({
        code: '73431',
        tooth: tooth || undefined,
        description: 'Socket / Ridge Preservation Bone Graft (Allograft / Xenograft)',
        source,
        confidence: 'verify',
        note: 'Verify 73431 vs 73411 (Synthetic) / 42611 (Perio)',
      });
    }
  }
}

function codeSedation(
  fields: Record<string, AnswerValue>,
  source: 'primary' | 'addOn',
  items: AbeldentCodeItem[],
  warnings: string[]
) {
  const modality = asString(fields.sedation_modality);
  if (!modality) return;

  let prefix = '';
  let label = '';
  if (modality.includes('Combined')) {
    prefix = '9243';
    label = 'Combined Oral + Nitrous Oxide Sedation';
  } else if (modality.includes('Oral')) {
    prefix = '9242';
    label = 'Oral Minimal Sedation';
  } else if (modality.includes('Nitrous')) {
    prefix = '9241';
    label = 'Nitrous Oxide Inhalation';
  }
  if (!prefix) return;

  const manualUnits = asNumber(fields.sedation_units);
  let units = manualUnits ? Math.max(1, Math.round(manualUnits)) : 0;

  if (!units) {
    const start = asString(fields.start_time);
    const end = asString(fields.discharge_time) || asString(fields.end_time);
    const mins = start && end ? parseMinutesBetween(start, end) : null;
    if (mins !== null) {
      units = Math.max(1, Math.ceil(mins / 15));
    }
  }

  if (!units) {
    items.push({
      code: `${prefix}1`,
      units: '? (15m/unit)',
      description: `${label} — enter start/end time (HH:MM) for unit count`,
      source,
      confidence: 'verify',
      note: `${prefix}1 = 1 unit (15m), ${prefix}2 = 2 units (30m), ${prefix}3 = 3 units (45m)...`,
    });
    warnings.push('Sedation: enter Start & End/Discharge time (e.g., 09:15) to calculate 15-min units.');
    return;
  }

  const capped = Math.min(8, units);
  items.push({
    code: `${prefix}${capped}`,
    units: `${units} unit${units === 1 ? '' : 's'}`,
    description: `${label} (${units * 15} min max / ${units} x 15-min units)`,
    source,
    confidence: 'exact',
    note: units > 8 ? `Also add ${prefix}9 x ${units - 8} additional unit(s)` : undefined,
  });
}

function codeInstance(
  inst: CombinedWorkflowSession['primary'],
  source: 'primary' | 'addOn',
  items: AbeldentCodeItem[],
  warnings: string[]
) {
  const id = inst.template.id;
  const { fields, groups } = inst.state.answers;

  if (id === 'new-patient-exam') {
    const examType = asString(fields.exam_type);
    const dentition = asString(fields.dentition_stage);
    if (examType === 'Limited / Specific Exam') {
      items.push({ code: '01204', description: 'Specific Oral Examination', source, confidence: 'exact' });
    } else if (examType) {
      const code = dentition === 'Primary' ? '01101' : dentition === 'Mixed' ? '01102' : '01103';
      items.push({
        code,
        description: `Complete Oral Examination (${dentition || 'Permanent'} Dentition)`,
        source,
        confidence: dentition ? 'exact' : 'verify',
        note: dentition ? undefined : '01103 Permanent | 01102 Mixed | 01101 Primary',
      });
    }
    getExamRadiographCodes(fields, source, items, warnings);
    return;
  }

  if (id === 'recall-exam') {
    items.push({
      code: '01202',
      description: 'Recall / Limited Oral Exam (Previous Patient)',
      source,
      confidence: 'exact',
    });
    getExamRadiographCodes(fields, source, items, warnings);
    return;
  }

  if (id === 'emergency-exam') {
    items.push({
      code: '01205',
      description: 'Emergency Oral Examination',
      source,
      confidence: 'exact',
    });
    getExamRadiographCodes(fields, source, items, warnings);
    return;
  }

  if (id === 'direct-restoration') {
    codeDirectRestorations(fields, groups, source, items, warnings);
    return;
  }

  if (id === 'crown-prep') {
    const tooth = asString(fields.tooth);
    const design = asString(fields.restoration_design);
    const material = asString(fields.material);
    const core = asString(fields.core_buildup);

    if (core && !core.startsWith('Existing')) {
      if (core.includes('Cast Post')) {
        items.push({
          code: '25751',
          tooth: tooth || undefined,
          lab: true,
          description: 'Cast Post and Core (verify 1 vs multiple posts)',
          source,
          confidence: 'verify',
        });
      } else if (core.includes('Prefabricated')) {
        items.push({
          code: '25731',
          tooth: tooth || undefined,
          description: 'Prefabricated Post & Core (verify canal/post count)',
          source,
          confidence: 'verify',
        });
      } else {
        items.push({
          code: core.includes('Bonded') ? '23602' : '23601',
          tooth: tooth || undefined,
          description: `Core Build-up (${core})`,
          source,
          confidence: 'verify',
        });
      }
    }

    if (design) {
      let crownCode = '27201';
      let crownDesc = `Crown, Porcelain/Ceramic (${material || 'All-Ceramic'})`;
      if (design === 'Porcelain Veneer') {
        crownCode = '27602';
        crownDesc = 'Porcelain / Ceramic Veneer';
      } else if (design === 'Onlay') {
        crownCode = '25512';
        crownDesc = 'Porcelain / Ceramic Onlay (verify surfaces)';
      } else if (design === 'Inlay') {
        crownCode = '25122';
        crownDesc = 'Porcelain / Ceramic Inlay (verify surfaces)';
      } else if (material.includes('PFM')) {
        crownCode = '27211';
        crownDesc = 'Crown, Porcelain/Ceramic Fused to Metal (PFM)';
      } else if (material.includes('Gold')) {
        crownCode = '27301';
        crownDesc = 'Crown, Full Cast Metal (Gold / High Noble)';
      }

      items.push({
        code: crownCode,
        tooth: tooth || undefined,
        lab: true,
        description: crownDesc,
        source,
        confidence: design === 'Onlay' || design === 'Inlay' ? 'verify' : 'exact',
        note: 'Bill at prep OR delivery per your clinic policy (+L lab line)',
      });
    }
    return;
  }

  if (id === 'crown-delivery') {
    const tooth = asString(fields.tooth);
    const outcome = asString(fields.delivery_outcome);
    if (outcome === 'Definitive Cementation') {
      items.push({
        code: '27201',
        tooth: tooth || undefined,
        lab: true,
        description: 'Crown Delivery (skip if already billed on prep date)',
        source,
        confidence: 'verify',
        note: 'Only enter if your clinic bills crowns on delivery rather than prep',
      });
    }
    return;
  }

  if (id === 'root-canal-therapy') {
    codeRootCanal(fields, source, items, warnings);
    return;
  }

  if (id === 'extraction-oral-surgery') {
    codeExtractions(fields, groups, source, items, warnings);
    return;
  }

  if (id === 'dentures-removable') {
    const dType = asString(fields.denture_type);
    const arch = asString(fields.arch);
    const stage = asString(fields.visit_stage);
    const isMax = arch.includes('Maxillary');
    const isMand = arch.includes('Mandibular');

    if (stage.includes('Reline')) {
      const isPartial = dType.includes('Partial') || dType.includes('RPD');
      if (isMax) {
        items.push({
          code: isPartial ? '56241' : '56231',
          lab: true,
          description: `Denture Reline, Maxillary (${isPartial ? 'Partial' : 'Complete'} - verify chairside vs lab)`,
          source,
          confidence: 'verify',
        });
      }
      if (isMand) {
        items.push({
          code: isPartial ? '56242' : '56232',
          lab: true,
          description: `Denture Reline, Mandibular (${isPartial ? 'Partial' : 'Complete'} - verify chairside vs lab)`,
          source,
          confidence: 'verify',
        });
      }
    } else if (stage.includes('Delivery')) {
      const isCastRpd = dType.includes('Cast');
      const isAcrylicRpd = dType.includes('Acrylic') || dType.includes('Flipper');
      const isImmediate = dType.includes('Immediate');

      const pushArch = (maxCode: string, mandCode: string, label: string) => {
        if (isMax) items.push({ code: maxCode, lab: true, description: `${label} - Maxillary`, source, confidence: 'verify' });
        if (isMand) items.push({ code: mandCode, lab: true, description: `${label} - Mandibular`, source, confidence: 'verify' });
      };

      if (isCastRpd) pushArch('53101', '53102', 'Cast Partial Denture');
      else if (isAcrylicRpd) pushArch('52301', '52302', 'Acrylic Partial Denture');
      else if (isImmediate) pushArch('51301', '51302', 'Immediate Complete Denture');
      else if (dType) pushArch('51101', '51102', 'Complete Denture');
    }
    return;
  }

  if (id === 'occlusal-appliance') {
    const appType = asString(fields.appliance_type);
    const arch = asString(fields.arch);
    const stage = asString(fields.visit_stage);
    const isMand = arch.includes('Mandibular');

    if (stage === 'Adjustment / Follow-up') {
      items.push({
        code: '14621',
        description: 'Bruxism / Occlusal Appliance — Adjustment / Maintenance',
        source,
        confidence: 'verify',
      });
    } else if (stage === 'Impression / Scan' || stage === 'Delivery / Insertion') {
      const isSports = appType.includes('Sports');
      const isTmj =
        appType.includes('Michigan') ||
        appType.includes('Anterior Bite Plane') ||
        appType.includes('NTI');
      const code = isSports
        ? '13701'
        : isTmj
          ? isMand
            ? '78102'
            : '78101'
          : isMand
            ? '14612'
            : '14611';
      items.push({
        code,
        lab: true,
        description: `${appType || 'Bruxism / Occlusal Appliance'} (${arch || 'Maxillary'})`,
        source,
        confidence: 'verify',
        note: `Stage: ${stage} — verify 14611/14612 (Bruxism) vs 78101/78102 (TMJ) vs 43711`,
      });
    }
    return;
  }

  if (id === 'implant-placement') {
    const rad = asString(fields.radiographs);
    if (rad.includes('CBCT')) {
      items.push({ code: '07041', description: 'CBCT Acquisition (verify FOV)', source, confidence: 'verify' });
    }
    if (rad.includes('PA')) {
      items.push({
        code: rad.includes('Pre-op PA + Post-op PA') ? '02112' : '02111',
        description: 'Periapical Radiograph(s)',
        source,
        confidence: 'exact',
      });
    } else if (rad.includes('Pan')) {
      items.push({ code: '02601', description: 'Panoramic Radiograph', source, confidence: 'exact' });
    }

    for (const row of groups.implants ?? []) {
      const tooth = asString(row.tooth);
      const graft = asString(row.graft_done);
      if (tooth) {
        items.push({
          code: '79931',
          tooth,
          description: 'Endosseous Implant Placement (Surgical Stage 1)',
          source,
          confidence: 'exact',
        });
      }
      if (graft && graft !== 'None') {
        if (graft.includes('Sinus')) {
          items.push({
            code: '79921',
            tooth: tooth || undefined,
            description: `Sinus Lift / Bone Augmentation (${graft})`,
            source,
            confidence: 'verify',
          });
        } else if (graft.includes('Membrane')) {
          items.push({
            code: '73431',
            tooth: tooth || undefined,
            description: 'Alveolar Bone Graft (Allograft / Xenograft)',
            source,
            confidence: 'verify',
          });
          items.push({
            code: '42621',
            tooth: tooth || undefined,
            description: 'Guided Tissue Regeneration — Membrane',
            source,
            confidence: 'verify',
          });
        } else {
          items.push({
            code: '73431',
            tooth: tooth || undefined,
            description: `Bone Graft / Socket Preservation (${graft})`,
            source,
            confidence: 'verify',
          });
        }
      }
    }
    return;
  }

  if (id === 'implant-followup') {
    const tooth = asString(fields.tooth);
    const visitType = asString(fields.visit_type);
    const rad = asString(fields.radiographs);

    if (rad === 'PA') {
      items.push({ code: '02111', tooth: tooth || undefined, description: 'Periapical Radiograph (1 film)', source, confidence: 'exact' });
    } else if (rad === 'Pan') {
      items.push({ code: '02601', description: 'Panoramic Radiograph', source, confidence: 'exact' });
    } else if (rad === 'CBCT') {
      items.push({ code: '07041', tooth: tooth || undefined, description: 'CBCT Acquisition (Small FOV)', source, confidence: 'verify' });
    }

    if (visitType.includes('Uncovery')) {
      items.push({
        code: '79932',
        tooth: tooth || undefined,
        description: 'Implant Stage 2 Uncovery / Healing Abutment',
        source,
        confidence: 'exact',
      });
    } else if (visitType.includes('Delivery')) {
      items.push({
        code: '27206',
        tooth: tooth || undefined,
        lab: true,
        description: 'Implant-Supported Crown (Porcelain / Ceramic / Zirconia)',
        source,
        confidence: 'verify',
        note: '27206 Ceramic | 27216 PFM; add 25761/25762 if abutment billed separately',
      });
    }
    return;
  }

  if (id === 'invisalign-initial') {
    const visitType = asString(fields.visit_type);
    const tier = asString(fields.case_tier);
    const rad = asString(fields.radiographs);

    if (rad === 'Pan + Ceph') {
      items.push({ code: '02601', description: 'Panoramic Radiograph', source, confidence: 'exact' });
      items.push({ code: '02701', description: 'Cephalometric Radiograph', source, confidence: 'exact' });
    } else if (rad === 'Pan Only') {
      items.push({ code: '02601', description: 'Panoramic Radiograph', source, confidence: 'exact' });
    } else if (rad === 'CBCT') {
      items.push({ code: '07043', description: 'CBCT Acquisition (verify FOV)', source, confidence: 'verify' });
    }

    if (visitType === 'Initial Ortho Consult') {
      items.push({ code: '01401', description: 'Orthodontic Examination', source, confidence: 'exact' });
    } else if (visitType.includes('Records')) {
      items.push({
        code: '04911',
        lab: true,
        description: 'Diagnostic Casts / Digital Ortho Scan (ClinCheck)',
        source,
        confidence: 'verify',
      });
    } else if (visitType.includes('Delivery')) {
      const isLite = tier === 'Lite' || tier === 'Express';
      items.push({
        code: isLite ? '84101' : '85101',
        lab: true,
        description: `Invisalign / Clear Aligner Therapy (${tier || 'Comprehensive'})`,
        source,
        confidence: 'verify',
        note: '85101 Comprehensive / Moderate | 84101 Lite / Express',
      });
    }
    return;
  }

  if (id === 'invisalign-followup') {
    const visitType = asString(fields.visit_type);
    const rad = asString(fields.radiographs);
    if (rad === 'Pan') {
      items.push({ code: '02601', description: 'Panoramic Radiograph', source, confidence: 'exact' });
    }

    if (visitType.includes('Debond')) {
      items.push({
        code: '80641',
        description: 'Removal of Attachments / Fixed Ortho Appliance',
        source,
        confidence: 'verify',
      });
      items.push({
        code: '83101',
        lab: true,
        description: 'Removable Retainer (Essix / Vivera)',
        source,
        confidence: 'verify',
        note: 'Add 83201 if bonded lingual wire also placed',
      });
    } else if (visitType) {
      items.push({
        code: '80601',
        description: 'Orthodontic Observation & Adjustment (Invisalign Check)',
        source,
        confidence: 'exact',
      });
    }
    return;
  }

  if (id === 'minimal-sedation-ontario') {
    codeSedation(fields, source, items, warnings);
  }
}

export function generateAbeldentCodes(session: CombinedWorkflowSession | null): AbeldentCodingResult {
  if (!session) return { items: [], warnings: [] };
  const items: AbeldentCodeItem[] = [];
  const warnings: string[] = [];

  codeInstance(session.primary, 'primary', items, warnings);
  if (session.addOn) {
    codeInstance(session.addOn, 'addOn', items, warnings);
  }

  return { items, warnings };
}