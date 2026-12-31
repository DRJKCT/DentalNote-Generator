import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  addGroupItem,
  applyPreset,
  createInitialState,
  getNodeValue,
  getVisibleNodes,
  isAnswered,
  setNodeAnswer,
} from './core/workflow';
import {
  attachAddOnTemplate,
  bootstrapProcedureFromSedation,
  CombinedWorkflowSession,
  getAddOnVisibleNodes,
  getCombinedMissingFields,
  renderSessionSoapNote,
  syncAddOnFromPrimary,
} from './core/composer';
import { validateTemplate } from './core/validator';
import { generateAbeldentCodes } from './core/abeldentCoder';
import { AnswerValue, EncounterTemplate, WorkflowNode } from './core/types';
import { AsclepiusBackdrop } from './components/AsclepiusBackdrop';
import { TxSequenceEditor } from './components/TxSequenceEditor';
import { QuickCodePanel } from './components/QuickCodePanel';

import restoFallback from '../templates/direct-restoration.v1.json';
import emergencyFallback from '../templates/emergency-exam.v1.json';

type Screen = 'launcher' | 'workflow' | 'review' | 'quickcode';
type EncounterPart = 'primary' | 'addOn';

interface UnifiedNavItem {
  uid: string;
  part: EncounterPart;
  node: WorkflowNode;
}

const GROUP_ORDER = [
  'Exams',
  'Restorative & Prosthodontics',
  'Endodontics',
  'Oral Surgery & Implants',
  'Orthodontics',
  'Sedation',
  'Other',
] as const;

type TemplateGroup = (typeof GROUP_ORDER)[number];

const TEMPLATE_GROUP_MAP: Record<string, TemplateGroup> = {
  'new-patient-exam': 'Exams',
  'recall-exam': 'Exams',
  'emergency-exam': 'Exams',
  'direct-restoration': 'Restorative & Prosthodontics',
  'crown-prep': 'Restorative & Prosthodontics',
  'crown-delivery': 'Restorative & Prosthodontics',
  'dentures-removable': 'Restorative & Prosthodontics',
  'occlusal-appliance': 'Restorative & Prosthodontics',
  'root-canal-therapy': 'Endodontics',
  'extraction-oral-surgery': 'Oral Surgery & Implants',
  'implant-placement': 'Oral Surgery & Implants',
  'implant-followup': 'Oral Surgery & Implants',
  'invisalign-initial': 'Orthodontics',
  'invisalign-followup': 'Orthodontics',
  'minimal-sedation-ontario': 'Sedation',
};

const TEMPLATE_SORT_ORDER = [
  'new-patient-exam',
  'recall-exam',
  'emergency-exam',
  'direct-restoration',
  'crown-prep',
  'crown-delivery',
  'dentures-removable',
  'occlusal-appliance',
  'root-canal-therapy',
  'extraction-oral-surgery',
  'implant-placement',
  'implant-followup',
  'invisalign-initial',
  'invisalign-followup',
  'minimal-sedation-ontario',
  'informed-consent',
  'sterilization-packages',
];

const ENCOUNTER_ALIASES: Record<string, string> = {
  'new-patient-exam': 'new patient comprehensive exam coe np overbite overjet',
  'recall-exam': 'recall periodic checkup hygiene exam',
  'emergency-exam': 'pain swelling trauma urgent limited',
  'direct-restoration': 'restorative filling composite amalgam gic nccl veneer',
  'crown-prep': 'crown indirect onlay veneer prep scan temporary',
  'crown-delivery': 'crown cementation delivery insert',
  'dentures-removable': 'denture complete partial rpd overdenture reline try-in',
  'occlusal-appliance': 'nightguard splint bruxism occlusal guard mouthguard tmd',
  'root-canal-therapy': 'rct endo endodontic canal waveone',
  'extraction-oral-surgery': 'extraction exo surgery wisdom tooth suture',
  'implant-placement': 'implant surgery fixture bone graft torque',
  'implant-followup': 'implant suture uncovery scan maintenance',
  'invisalign-initial': 'invisalign ortho aligner itero consult bonding',
  'invisalign-followup': 'invisalign monthly progress tracking ipr',
  'minimal-sedation-ontario': 'sedation nitrous oxide oral triazolam rcdso',
  'sterilization-packages': 'sterilization autoclave cassette kit load pack',
  'informed-consent': 'consent rba risks benefits alternatives',
};

function getBundledTemplates(): EncounterTemplate[] {
  const out: EncounterTemplate[] = [];
  for (const raw of [restoFallback, emergencyFallback]) {
    const check = validateTemplate(raw);
    if (check.valid && check.template) out.push(check.template);
  }
  return out;
}

export function App() {
  const [templates, setTemplates] = useState<EncounterTemplate[]>(() => getBundledTemplates());
  const [loadErrors, setLoadErrors] = useState<string[]>([]);
  const [screen, setScreen] = useState<Screen>('launcher');

  const [showFilter, setShowFilter] = useState(false);
  const [launcherQuery, setLauncherQuery] = useState('');
  const [launcherIdx, setLauncherIdx] = useState(0);

  const [session, setSession] = useState<CombinedWorkflowSession | null>(null);
  const [activePart, setActivePart] = useState<EncounterPart>('primary');
  const [quickJumpOpen, setQuickJumpOpen] = useState(false);

  const [searchText, setSearchText] = useState('');
  const [textDraft, setTextDraft] = useState('');
  const [multiDraft, setMultiDraft] = useState<string[]>([]);
  const [stepperDraft, setStepperDraft] = useState<number>(1);
  const [highlightIdx, setHighlightIdx] = useState(0);

  const [editedNote, setEditedNote] = useState('');
  const [noteDirty, setNoteDirty] = useState(false);
  const [copiedFlash, setCopiedFlash] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const launcherInputRef = useRef<HTMLInputElement>(null);
  const questionInputRef = useRef<HTMLInputElement>(null);
  const reviewTextareaRef = useRef<HTMLTextAreaElement>(null);

  // Upgrade from portable USB server if available; keep bundled templates otherwise
  useEffect(() => {
    async function loadFromServer() {
      try {
        const res = await fetch('/api/templates');
        if (!res.ok) return;
        const rawList = (await res.json()) as unknown[];
        const loaded: EncounterTemplate[] = [];
        const errors: string[] = [];
        for (const raw of rawList) {
          const check = validateTemplate(raw);
          if (check.valid && check.template) loaded.push(check.template);
          else errors.push(...check.errors);
        }
        if (loaded.length > 0) setTemplates(loaded);
        setLoadErrors(errors);
      } catch {
        // Running Vite standalone without server.mjs; bundled templates already loaded
      }
    }
    loadFromServer();
  }, []);

  const sedationTemplate = useMemo(
    () => templates.find((t) => t.id === 'minimal-sedation-ontario') ?? null,
    [templates]
  );

  const linkableProcedureTemplates = useMemo(
    () => templates.filter((t) => t.id !== 'minimal-sedation-ontario'),
    [templates]
  );

  const { groupedTemplates, filteredTemplates } = useMemo(() => {
    const q = launcherQuery.trim().toLowerCase();

    const matches = templates.filter((t) => {
      if (!q) return true;
      const groupName = TEMPLATE_GROUP_MAP[t.id] ?? 'Other';
      const hay = `${groupName} ${t.name} ${t.shortCode} ${t.description ?? ''} ${
        ENCOUNTER_ALIASES[t.id] ?? ''
      }`.toLowerCase();
      return hay.includes(q);
    });

    const buckets = new Map<TemplateGroup, EncounterTemplate[]>();
    for (const g of GROUP_ORDER) buckets.set(g, []);

    for (const t of matches) {
      const group = TEMPLATE_GROUP_MAP[t.id] ?? 'Other';
      buckets.get(group)!.push(t);
    }

    const groups: Array<{
      group: TemplateGroup;
      items: Array<{ template: EncounterTemplate; globalIdx: number }>;
    }> = [];
    const flattened: EncounterTemplate[] = [];

    for (const g of GROUP_ORDER) {
      const list = buckets.get(g) ?? [];
      if (list.length === 0) continue;

      list.sort((a, b) => {
        const ai = TEMPLATE_SORT_ORDER.indexOf(a.id);
        const bi = TEMPLATE_SORT_ORDER.indexOf(b.id);
        if (ai !== -1 && bi !== -1) return ai - bi;
        if (ai !== -1) return -1;
        if (bi !== -1) return 1;
        return a.name.localeCompare(b.name);
      });

      const items = list.map((template) => {
        const globalIdx = flattened.length;
        flattened.push(template);
        return { template, globalIdx };
      });

      groups.push({ group: g, items });
    }

    return { groupedTemplates: groups, filteredTemplates: flattened };
  }, [templates, launcherQuery]);

  const navItems: UnifiedNavItem[] = useMemo(() => {
    if (!session) return [];
    const primaryNodes = getVisibleNodes(session.primary.template, session.primary.state).map(
      (node) => ({
        uid: `primary::${node.key}`,
        part: 'primary' as const,
        node,
      })
    );

    if (!session.addOn) return primaryNodes;

    const addOnNodes = getAddOnVisibleNodes(session.primary, session.addOn).map((node) => ({
      uid: `addOn::${node.key}`,
      part: 'addOn' as const,
      node,
    }));

    return [...primaryNodes, ...addOnNodes];
  }, [session]);

  const allVisibleItems: UnifiedNavItem[] = useMemo(() => {
    if (!session) return [];
    const primaryNodes = getVisibleNodes(
      session.primary.template,
      session.primary.state,
      false
    ).map((node) => ({
      uid: `primary::${node.key}`,
      part: 'primary' as const,
      node,
    }));

    if (!session.addOn) return primaryNodes;

    const addOnNodes = getAddOnVisibleNodes(session.primary, session.addOn, false).map((node) => ({
      uid: `addOn::${node.key}`,
      part: 'addOn' as const,
      node,
    }));

    return [...primaryNodes, ...addOnNodes];
  }, [session]);

  const currentNavItem: UnifiedNavItem | null = useMemo(() => {
    if (!session || navItems.length === 0) return null;
    const targetKey =
      activePart === 'addOn' && session.addOn
        ? session.addOn.state.currentNodeKey
        : session.primary.state.currentNodeKey;

    const matched = navItems.find(
      (item) => item.part === activePart && item.node.key === targetKey
    );
    return matched ?? navItems[0];
  }, [navItems, session, activePart]);

  const currentNode = currentNavItem?.node ?? null;
  const activePartTemplate =
    currentNavItem?.part === 'addOn' && session?.addOn
      ? session.addOn.template
      : session?.primary.template ?? null;
  const activePartState =
    currentNavItem?.part === 'addOn' && session?.addOn
      ? session.addOn.state
      : session?.primary.state ?? null;

  const generatedNote = useMemo(() => {
    if (!session) return '';
    return renderSessionSoapNote(session);
  }, [session]);

  const abeldentResult = useMemo(() => {
    return generateAbeldentCodes(session);
  }, [session]);

  const missingRequired = useMemo(() => {
    if (!session) return [];
    return getCombinedMissingFields(session);
  }, [session]);

  useEffect(() => {
    if (!noteDirty) setEditedNote(generatedNote);
  }, [generatedNote, noteDirty]);

  useEffect(() => {
    if (!activePartState || !currentNode) return;
    setSearchText('');
    setHighlightIdx(0);
    if (currentNode.kind === 'group_action') return;

    const existing = getNodeValue(activePartState, currentNode);
    const qt = currentNode.field.questionType;
    if (qt === 'text' || qt === 'fdi_tooth') {
      setTextDraft(typeof existing === 'string' ? existing : '');
    } else if (qt === 'multi_select') {
      setMultiDraft(Array.isArray(existing) ? existing : []);
    } else if (qt === 'number_stepper') {
      setStepperDraft(
        typeof existing === 'number' ? existing : currentNode.field.defaultValue ?? 1
      );
    }
    if (qt !== 'tx_sequence') {
      setTimeout(() => questionInputRef.current?.focus(), 0);
    }
  }, [currentNavItem?.uid]);

  useEffect(() => {
    if (screen === 'launcher' && showFilter) launcherInputRef.current?.focus();
    if (screen === 'review') reviewTextareaRef.current?.focus();
  }, [screen, showFilter]);

  function startEncounter(tpl: EncounterTemplate, withPreset = false) {
    let initial = createInitialState(tpl);
    if (withPreset && tpl.presets?.standard) {
      initial = applyPreset(tpl, initial, 'standard');
    }
    setSession({
      primary: { template: tpl, state: initial },
      addOn: null,
    });
    setActivePart('primary');
    setNoteDirty(false);
    setQuickJumpOpen(false);
    setShowFilter(false);
    setLauncherQuery('');
    setLauncherIdx(0);
    setScreen('workflow');
  }

  function toggleSedationAddOn() {
    if (!session || !sedationTemplate) return;
    if (session.primary.template.id === sedationTemplate.id) return;

    if (session.addOn?.template.id === sedationTemplate.id) {
      setSession({ primary: session.primary, addOn: null });
      setActivePart('primary');
      return;
    }

    const nextSession = attachAddOnTemplate(session.primary, sedationTemplate);
    setSession(nextSession);
    if (screen === 'review') setScreen('workflow');
  }

  function handleBootstrapProcedure(procId: string) {
    if (!session || !procId) return;
    const procTpl = linkableProcedureTemplates.find((t) => t.id === procId);
    if (!procTpl) return;

    const nextSession = bootstrapProcedureFromSedation(session.primary, procTpl);
    setSession(nextSession);
    setActivePart('primary');
    setScreen('workflow');
  }

  function focusNavItem(target: UnifiedNavItem, baseSession: CombinedWorkflowSession) {
    setActivePart(target.part);
    if (target.part === 'primary') {
      setSession({
        ...baseSession,
        primary: {
          ...baseSession.primary,
          state: { ...baseSession.primary.state, currentNodeKey: target.node.key },
        },
      });
    } else if (baseSession.addOn) {
      setSession({
        ...baseSession,
        addOn: {
          ...baseSession.addOn,
          state: { ...baseSession.addOn.state, currentNodeKey: target.node.key },
        },
      });
    }
  }

  function moveStep(delta: number) {
    if (!session || navItems.length === 0) return;
    const idx = navItems.findIndex((n) => n.uid === currentNavItem?.uid);
    const nextIdx = idx + delta;
    if (nextIdx >= navItems.length) {
      setScreen('review');
      return;
    }
    if (nextIdx < 0) return;
    focusNavItem(navItems[nextIdx], session);
  }

  function handleAddGroupItem(groupId: string) {
    if (!session || !currentNavItem) return;
    if (currentNavItem.part === 'primary') {
      const nextPrimaryState = addGroupItem(
        session.primary.template,
        session.primary.state,
        groupId
      );
      const nextPrimary = { template: session.primary.template, state: nextPrimaryState };
      const nextAddOn = session.addOn ? syncAddOnFromPrimary(nextPrimary, session.addOn) : null;
      setSession({ primary: nextPrimary, addOn: nextAddOn });
      setActivePart('primary');
    } else if (session.addOn) {
      const nextAddOnState = addGroupItem(session.addOn.template, session.addOn.state, groupId);
      setSession({
        ...session,
        addOn: { template: session.addOn.template, state: nextAddOnState },
      });
      setActivePart('addOn');
    }
  }

  function updateCurrentAnswerLive(value: AnswerValue) {
    if (!session || !currentNavItem) return;
    if (currentNavItem.part === 'primary') {
      const updated = setNodeAnswer(
        session.primary.template,
        session.primary.state,
        currentNavItem.node,
        value
      );
      const nextPrimary = { template: session.primary.template, state: updated };
      const nextAddOn = session.addOn ? syncAddOnFromPrimary(nextPrimary, session.addOn) : null;
      setSession({ primary: nextPrimary, addOn: nextAddOn });
    } else if (session.addOn) {
      const updated = setNodeAnswer(
        session.addOn.template,
        session.addOn.state,
        currentNavItem.node,
        value
      );
      setSession({
        primary: session.primary,
        addOn: { template: session.addOn.template, state: updated },
      });
    }
  }

  function commitAnswerAndAdvance(value: AnswerValue) {
    if (!session || !currentNavItem) return;

    let nextSession: CombinedWorkflowSession;

    if (currentNavItem.part === 'primary') {
      const updatedPrimaryState = setNodeAnswer(
        session.primary.template,
        session.primary.state,
        currentNavItem.node,
        value
      );
      const nextPrimary = { template: session.primary.template, state: updatedPrimaryState };
      const nextAddOn = session.addOn ? syncAddOnFromPrimary(nextPrimary, session.addOn) : null;
      nextSession = { primary: nextPrimary, addOn: nextAddOn };
    } else if (session.addOn) {
      const updatedAddOnState = setNodeAnswer(
        session.addOn.template,
        session.addOn.state,
        currentNavItem.node,
        value
      );
      nextSession = {
        primary: session.primary,
        addOn: { template: session.addOn.template, state: updatedAddOnState },
      };
    } else {
      return;
    }

    const nextPrimaryNav = getVisibleNodes(
      nextSession.primary.template,
      nextSession.primary.state
    ).map((node) => ({ uid: `primary::${node.key}`, part: 'primary' as const, node }));
    const nextAddOnNav = nextSession.addOn
      ? getAddOnVisibleNodes(nextSession.primary, nextSession.addOn).map((node) => ({
          uid: `addOn::${node.key}`,
          part: 'addOn' as const,
          node,
        }))
      : [];
    const nextNav = [...nextPrimaryNav, ...nextAddOnNav];

    const idx = nextNav.findIndex((n) => n.uid === currentNavItem.uid);
    const nextItem = nextNav[idx + 1];

    if (!nextItem) {
      setSession(nextSession);
      setScreen('review');
    } else {
      focusNavItem(nextItem, nextSession);
    }
  }

  function applyStandardPresetAll() {
    setSession((prev) => {
      if (!prev) return prev;
      const pTpl = prev.primary.template;
      const nextPState = pTpl.presets?.standard
        ? applyPreset(pTpl, prev.primary.state, 'standard')
        : prev.primary.state;
      const nextPrimary = { template: pTpl, state: nextPState };

      let nextAddOn = prev.addOn;
      if (nextAddOn) {
        const aTpl = nextAddOn.template;
        const aState = aTpl.presets?.standard
          ? applyPreset(aTpl, nextAddOn.state, 'standard')
          : nextAddOn.state;
        nextAddOn = syncAddOnFromPrimary(nextPrimary, { template: aTpl, state: aState });
      }
      return { primary: nextPrimary, addOn: nextAddOn };
    });
  }

  function toggleSkipPresetAll() {
    setSession((prev) => {
      if (!prev) return prev;
      const nextSkip = !prev.primary.state.skipPresetFilled;
      return {
        primary: {
          ...prev.primary,
          state: { ...prev.primary.state, skipPresetFilled: nextSkip },
        },
        addOn: prev.addOn
          ? {
              ...prev.addOn,
              state: { ...prev.addOn.state, skipPresetFilled: nextSkip },
            }
          : null,
      };
    });
  }

  async function copyNoteToClipboard() {
    const raw = noteDirty ? editedNote : generatedNote;
    const windowsText = raw.replace(/\r?\n/g, '\r\n');
    await navigator.clipboard.writeText(windowsText);
    setCopiedFlash(true);
    setTimeout(() => setCopiedFlash(false), 2000);
  }

  async function copySingleCode(code: string) {
    await navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 1200);
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'F1') {
        e.preventDefault();
        setScreen((prev) =>
          prev === 'quickcode' ? (session ? 'workflow' : 'launcher') : 'quickcode'
        );
        return;
      }

      if (screen === 'quickcode') {
        if (e.key === 'Escape') {
          e.preventDefault();
          setScreen(session ? 'workflow' : 'launcher');
        }
        return;
      }

      if (e.ctrlKey && e.key === 'Enter' && session) {
        e.preventDefault();
        if (screen !== 'review') setScreen('review');
        copyNoteToClipboard();
        return;
      }

      if (screen === 'launcher') {
        if (e.key === '/' && !showFilter) {
          e.preventDefault();
          setShowFilter(true);
          return;
        }
        if (e.key === 'Escape' && showFilter) {
          e.preventDefault();
          setShowFilter(false);
          setLauncherQuery('');
          setLauncherIdx(0);
          return;
        }
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          setLauncherIdx((i) => Math.min(i + 1, Math.max(0, filteredTemplates.length - 1)));
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          setLauncherIdx((i) => Math.max(0, i - 1));
        } else if (e.key === 'Enter' && filteredTemplates[launcherIdx]) {
          e.preventDefault();
          startEncounter(filteredTemplates[launcherIdx], e.shiftKey);
        } else if (/^[1-9]$/.test(e.key) && document.activeElement !== launcherInputRef.current) {
          const picked = filteredTemplates[Number(e.key) - 1];
          if (picked) {
            e.preventDefault();
            startEncounter(picked, e.shiftKey);
          }
        }
        return;
      }

      if (!session) return;

      if (e.ctrlKey && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        setQuickJumpOpen((v) => !v);
        return;
      }

      if (e.key === 'F2') {
        e.preventDefault();
        applyStandardPresetAll();
        return;
      }

      if (e.key === 'F3') {
        e.preventDefault();
        toggleSkipPresetAll();
        return;
      }

      if (e.key === 'F4' && sedationTemplate && session.primary.template.id !== sedationTemplate.id) {
        e.preventDefault();
        toggleSedationAddOn();
        return;
      }

      if (screen === 'review') {
        if (e.key === 'Escape') {
          e.preventDefault();
          setScreen('workflow');
        }
        return;
      }

      if (quickJumpOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setQuickJumpOpen(false);
        }
        return;
      }

      if (!currentNode) return;
      const inTextInput =
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA' ||
        document.activeElement?.tagName === 'SELECT';

      if (e.key === 'Escape' || (e.key === 'Backspace' && !inTextInput)) {
        e.preventDefault();
        moveStep(-1);
        return;
      }

      if (currentNode.kind === 'group_action') {
        if (e.key === '1' && currentNode.canAddMore) {
          e.preventDefault();
          handleAddGroupItem(currentNode.groupId);
        } else if (e.key === '2' || e.key === 'Enter') {
          e.preventDefault();
          moveStep(1);
        }
        return;
      }

      const field = currentNode.field;
      const options = field.options ?? [];

      if (field.questionType === 'tx_sequence') {
        return;
      } else if (field.questionType === 'single_select') {
        if (/^[1-9]$/.test(e.key)) {
          const opt = options[Number(e.key) - 1];
          if (opt) {
            e.preventDefault();
            commitAnswerAndAdvance(opt.value);
          }
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          setHighlightIdx((i) => Math.min(i + 1, options.length - 1));
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          setHighlightIdx((i) => Math.max(0, i - 1));
        } else if (e.key === 'Enter' && options[highlightIdx]) {
          e.preventDefault();
          commitAnswerAndAdvance(options[highlightIdx].value);
        }
      } else if (field.questionType === 'multi_select') {
        if (/^[1-9]$/.test(e.key)) {
          const opt = options[Number(e.key) - 1];
          if (opt) {
            e.preventDefault();
            setMultiDraft((prev) =>
              prev.includes(opt.value) ? prev.filter((v) => v !== opt.value) : [...prev, opt.value]
            );
          }
        } else if (e.key === 'Enter') {
          e.preventDefault();
          if (multiDraft.length > 0 || !field.required) {
            commitAnswerAndAdvance(multiDraft);
          }
        }
      } else if (field.questionType === 'searchable_select') {
        const filtered = options.filter((o) =>
          o.label.toLowerCase().includes(searchText.trim().toLowerCase())
        );
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          setHighlightIdx((i) => Math.min(i + 1, Math.max(0, filtered.length - 1)));
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          setHighlightIdx((i) => Math.max(0, i - 1));
        } else if (e.key === 'Enter' && filtered[highlightIdx]) {
          e.preventDefault();
          commitAnswerAndAdvance(filtered[highlightIdx].value);
        }
      } else if (field.questionType === 'number_stepper') {
        const step = field.step ?? 0.5;
        const min = field.min ?? 0;
        const max = field.max ?? 10;
        const useDirectNumberInput = max > 10;

        if (!useDirectNumberInput && /^[1-8]$/.test(e.key)) {
          e.preventDefault();
          const num = Math.min(max, Math.max(min, Number(e.key)));
          setStepperDraft(num);
        } else if (
          e.key === 'ArrowUp' ||
          (!inTextInput && (e.key === '+' || e.key === 'ArrowRight'))
        ) {
          e.preventDefault();
          setStepperDraft((v) => Math.min(max, Number((v + step).toFixed(2))));
        } else if (
          e.key === 'ArrowDown' ||
          (!inTextInput && (e.key === '-' || e.key === 'ArrowLeft'))
        ) {
          e.preventDefault();
          setStepperDraft((v) => Math.max(min, Number((v - step).toFixed(2))));
        } else if (e.key === 'Enter') {
          e.preventDefault();
          const clamped = Math.min(
            max,
            Math.max(min, Number.isNaN(stepperDraft) ? min : stepperDraft)
          );
          commitAnswerAndAdvance(clamped);
        }
      } else if (field.questionType === 'text' || field.questionType === 'fdi_tooth') {
        if (e.key === 'Enter') {
          e.preventDefault();
          if (isAnswered(field, textDraft) || (!field.required && textDraft.trim() === '')) {
            commitAnswerAndAdvance(textDraft.trim());
          }
        }
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (screen === 'quickcode') {
    return <QuickCodePanel onClose={() => setScreen(session ? 'workflow' : 'launcher')} />;
  }

  if (screen === 'launcher') {
    return (
      <div className="shell">
        <div className="card launcher launcher-glass">
          <AsclepiusBackdrop />
          <div className="launcher-content">
            <div className="preview-header" style={{ marginBottom: 6 }}>
              <h1 style={{ margin: 0 }}>Select Encounter</h1>
              <button className="primary-btn" onClick={() => setScreen('quickcode')}>
                Quick Codes (F1)
              </button>
            </div>
            <p className="muted">
              Press <strong>1–9</strong> (or <strong>Shift+1–9</strong> with F2 Standard Protocol),{' '}
              <strong>↑/↓ + Enter</strong>, <strong>/</strong> to filter, or <strong>F1</strong>{' '}
              for Quick ABELdent Code Lookup.
            </p>
            {loadErrors.length > 0 && <div className="warn">{loadErrors.join(' | ')}</div>}

            {showFilter && (
              <input
                ref={launcherInputRef}
                className="search-input"
                value={launcherQuery}
                onChange={(e) => {
                  setLauncherQuery(e.target.value);
                  setLauncherIdx(0);
                }}
                placeholder="Filter (e.g., exams, restorative, denture, nightguard, rct, sedation, consent) — Esc to clear"
              />
            )}

            <div style={{ marginTop: 14 }}>
              {groupedTemplates.map(({ group, items }) => (
                <div key={group} style={{ marginBottom: 14 }}>
                  <div className="section-label" style={{ marginBottom: 6 }}>
                    {group}
                  </div>
                  <div className="option-list">
                    {items.map(({ template: t, globalIdx }) => (
                      <button
                        key={t.id}
                        className={`option-btn ${globalIdx === launcherIdx ? 'active' : ''}`}
                        onClick={() => startEncounter(t)}
                      >
                        <span className="kbd">{globalIdx < 9 ? globalIdx + 1 : '•'}</span>
                        <div style={{ flex: 1 }}>
                          <div>
                            <strong>
                              [{t.shortCode}] {t.name}
                            </strong>
                          </div>
                          <div className="muted">{t.description}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              {groupedTemplates.length === 0 && (
                <p className="muted">No matching templates. Press Esc to clear filter.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="workspace">
      <div className="left-pane">
        <header className="topbar">
          <div>
            <strong>
              {session?.primary.template.name}
              {session?.addOn ? ` + ${session.addOn.template.shortCode}` : ''}
            </strong>
            {session?.primary.state.activePresetId && (
              <span className="badge">F2 Standard Active</span>
            )}
            {session?.addOn && <span className="badge">Sedation Linked</span>}
          </div>
          <div className="topbar-actions">
            {sedationTemplate && session?.primary.template.id !== sedationTemplate.id && (
              <button onClick={toggleSedationAddOn}>
                {session?.addOn ? 'Remove Sedation (F4)' : '+ Add Sedation (F4)'}
              </button>
            )}
            {session?.primary.template.id === 'minimal-sedation-ontario' &&
              linkableProcedureTemplates.length > 0 && (
                <select
                  value=""
                  onChange={(e) => handleBootstrapProcedure(e.target.value)}
                  aria-label="Link procedure template"
                >
                  <option value="" disabled>
                    + Link Procedure...
                  </option>
                  {linkableProcedureTemplates.map((t) => (
                    <option key={t.id} value={t.id}>
                      [{t.shortCode}] {t.name}
                    </option>
                  ))}
                </select>
              )}
            <button onClick={() => setScreen('quickcode')}>Quick Codes (F1)</button>
            <button onClick={() => setScreen('launcher')}>Encounters</button>
            <button onClick={() => setQuickJumpOpen((v) => !v)}>Jump (Ctrl+G)</button>
            <button onClick={() => setScreen(screen === 'review' ? 'workflow' : 'review')}>
              {screen === 'review' ? 'Back to Q&A' : 'Review'}
            </button>
          </div>
        </header>

        {quickJumpOpen && (
          <div className="jump-panel">
            <h3>Jump to any field (All visible fields)</h3>
            <div className="jump-grid">
              {allVisibleItems
                .filter((item) => item.node.kind !== 'group_action')
                .map((item) => {
                  const node = item.node;
                  if (node.kind === 'group_action') return null;
                  const prefix =
                    item.part === 'addOn' && session?.addOn
                      ? `[${session.addOn.template.shortCode}] `
                      : '';
                  return (
                    <button
                      key={item.uid}
                      className={`jump-item ${item.uid === currentNavItem?.uid ? 'active' : ''}`}
                      onClick={() => {
                        if (!session) return;
                        const updatedSession: CombinedWorkflowSession = {
                          primary: {
                            ...session.primary,
                            state: {
                              ...session.primary.state,
                              skipPresetFilled: false,
                              currentNodeKey:
                                item.part === 'primary'
                                  ? node.key
                                  : session.primary.state.currentNodeKey,
                            },
                          },
                          addOn: session.addOn
                            ? {
                                ...session.addOn,
                                state: {
                                  ...session.addOn.state,
                                  skipPresetFilled: false,
                                  currentNodeKey:
                                    item.part === 'addOn'
                                      ? node.key
                                      : session.addOn.state.currentNodeKey,
                                },
                              }
                            : null,
                        };
                        setActivePart(item.part);
                        setSession(updatedSession);
                        setQuickJumpOpen(false);
                        setScreen('workflow');
                      }}
                    >
                      <small>
                        {prefix}
                        {node.section}
                      </small>
                      <div>{node.field.label}</div>
                    </button>
                  );
                })}
            </div>
          </div>
        )}

        {screen === 'workflow' && currentNode && activePartTemplate && activePartState && (
          <div className="card question-card">
            <div className="section-label">
              {currentNavItem?.part === 'addOn' ? `[${activePartTemplate.shortCode}] ` : ''}
              {currentNode.section}
            </div>

            {currentNode.kind === 'group_action' ? (
              <div>
                <h2>
                  {currentNode.itemLabel} #{currentNode.itemIndex + 1} Complete
                </h2>
                <div className="option-list">
                  {currentNode.canAddMore && (
                    <button
                      className="option-btn active"
                      onClick={() => handleAddGroupItem(currentNode.groupId)}
                    >
                      <span className="kbd">1</span> Add another{' '}
                      {currentNode.itemLabel.toLowerCase()}
                    </button>
                  )}
                  <button className="option-btn" onClick={() => moveStep(1)}>
                    <span className="kbd">2 / Enter</span> Continue
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <h2>
                  {currentNode.field.label}
                  {!currentNode.field.required && <span className="muted"> (optional)</span>}
                </h2>

                {currentNode.field.questionType === 'single_select' && (
                  <div className="option-list">
                    {currentNode.field.options?.map((opt, idx) => (
                      <button
                        key={opt.value}
                        className={`option-btn ${idx === highlightIdx ? 'active' : ''}`}
                        onClick={() => commitAnswerAndAdvance(opt.value)}
                      >
                        <span className="kbd">{idx < 9 ? idx + 1 : '•'}</span> {opt.label}
                      </button>
                    ))}
                  </div>
                )}

                {currentNode.field.questionType === 'multi_select' && (
                  <>
                    <div className="option-list">
                      {currentNode.field.options?.map((opt, idx) => {
                        const checked = multiDraft.includes(opt.value);
                        return (
                          <button
                            key={opt.value}
                            className={`option-btn ${checked ? 'selected' : ''}`}
                            onClick={() =>
                              setMultiDraft((p) =>
                                p.includes(opt.value)
                                  ? p.filter((x) => x !== opt.value)
                                  : [...p, opt.value]
                              )
                            }
                          >
                            <span className="kbd">{idx < 9 ? idx + 1 : '•'}</span>
                            <span>
                              {checked ? '[x]' : '[ ]'} {opt.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <button
                      className="primary-btn"
                      onClick={() => commitAnswerAndAdvance(multiDraft)}
                      disabled={currentNode.field.required && multiDraft.length === 0}
                    >
                      Confirm (Enter)
                    </button>
                  </>
                )}

                {currentNode.field.questionType === 'searchable_select' && (
                  <>
                    <input
                      ref={questionInputRef}
                      className="search-input"
                      value={searchText}
                      onChange={(e) => {
                        setSearchText(e.target.value);
                        setHighlightIdx(0);
                      }}
                      placeholder="Type to filter, then Enter..."
                    />
                    <div className="option-list">
                      {(currentNode.field.options ?? [])
                        .filter((o) =>
                          o.label.toLowerCase().includes(searchText.trim().toLowerCase())
                        )
                        .map((opt, idx) => (
                          <button
                            key={opt.value}
                            className={`option-btn ${idx === highlightIdx ? 'active' : ''}`}
                            onClick={() => commitAnswerAndAdvance(opt.value)}
                          >
                            {opt.label}
                          </button>
                        ))}
                    </div>
                  </>
                )}

                {currentNode.field.questionType === 'number_stepper' && (
                  <div>
                    <p className="muted">
                      {(currentNode.field.max ?? 10) > 10
                        ? `Type a value (${currentNode.field.min ?? 0}–${currentNode.field.max ?? 100}) or use ↑ / ↓ (${currentNode.field.step ?? 1} steps), then Enter.`
                        : `Type a number (1–8) or use ↑ / ↓ for ${currentNode.field.step ?? 0.5} steps, then Enter.`}
                    </p>
                    <div className="stepper-row">
                      <button
                        onClick={() =>
                          setStepperDraft((v) =>
                            Math.max(
                              currentNode.field.min ?? 0,
                              Number((v - (currentNode.field.step ?? 0.5)).toFixed(2))
                            )
                          )
                        }
                      >
                        -
                      </button>
                      {(currentNode.field.max ?? 10) > 10 ? (
                        <input
                          ref={questionInputRef}
                          type="number"
                          className="search-input"
                          style={{ width: 110, textAlign: 'center', margin: 0 }}
                          min={currentNode.field.min}
                          max={currentNode.field.max}
                          step={currentNode.field.step ?? 1}
                          value={Number.isNaN(stepperDraft) ? '' : stepperDraft}
                          onChange={(e) => setStepperDraft(Number(e.target.value))}
                        />
                      ) : (
                        <strong className="stepper-val">{stepperDraft}</strong>
                      )}
                      <button
                        onClick={() =>
                          setStepperDraft((v) =>
                            Math.min(
                              currentNode.field.max ?? 10,
                              Number((v + (currentNode.field.step ?? 0.5)).toFixed(2))
                            )
                          )
                        }
                      >
                        +
                      </button>
                      <button
                        className="primary-btn"
                        onClick={() => {
                          const min = currentNode.field.min ?? 0;
                          const max = currentNode.field.max ?? 10;
                          const clamped = Math.min(
                            max,
                            Math.max(min, Number.isNaN(stepperDraft) ? min : stepperDraft)
                          );
                          commitAnswerAndAdvance(clamped);
                        }}
                      >
                        Confirm (Enter)
                      </button>
                    </div>
                  </div>
                )}

                {(currentNode.field.questionType === 'text' ||
                  currentNode.field.questionType === 'fdi_tooth') && (
                  <div>
                    <input
                      ref={questionInputRef}
                      className="search-input"
                      value={textDraft}
                      onChange={(e) => setTextDraft(e.target.value)}
                      placeholder={
                        currentNode.field.placeholder ?? 'Type answer and press Enter...'
                      }
                    />
                    {currentNode.field.questionType === 'fdi_tooth' && (
                      <p className="muted">
                        FDI notation: 18–11 | 21–28 (upper), 48–41 | 31–38 (lower), or primary
                        51–85
                      </p>
                    )}
                    {currentNode.field.questionType === 'fdi_tooth' &&
                      textDraft.length > 0 &&
                      !isAnswered(currentNode.field, textDraft) && (
                        <p className="warn">Enter a valid 2-digit FDI tooth (11–48 or 51–85).</p>
                      )}
                  </div>
                )}

                {currentNode.field.questionType === 'tx_sequence' && (() => {
                  const srcId = currentNode.field.sourceField ?? 'planned_tx_categories';
                  const srcStep = activePartTemplate.steps.find(
                    (s) => s.kind === 'field' && s.id === srcId
                  );
                  const srcOptions =
                    srcStep && srcStep.kind === 'field' ? srcStep.options ?? [] : [];
                  const selectedRaw = activePartState.answers.fields[srcId];
                  const selectedCats = Array.isArray(selectedRaw) ? selectedRaw : [];
                  const curVal = getNodeValue(activePartState, currentNode);

                  return (
                    <TxSequenceEditor
                      selectedCategories={selectedCats}
                      categoryOptions={srcOptions}
                      valueJson={typeof curVal === 'string' ? curVal : undefined}
                      onChange={(nextJson) => updateCurrentAnswerLive(nextJson)}
                      onConfirm={(finalJson) => commitAnswerAndAdvance(finalJson)}
                    />
                  );
                })()}
              </div>
            )}
          </div>
        )}

        {screen === 'review' && (
          <div className="card">
            <h2>Review & Edit Final SOAP Note</h2>
            {missingRequired.length > 0 && (
              <div className="warn">
                Missing required fields: {missingRequired.map((m) => m.label).join(', ')}
              </div>
            )}
            <textarea
              ref={reviewTextareaRef}
              className="review-box"
              value={noteDirty ? editedNote : generatedNote}
              onChange={(e) => {
                setNoteDirty(true);
                setEditedNote(e.target.value);
              }}
            />
            <div className="review-actions">
              <button className="primary-btn" onClick={copyNoteToClipboard}>
                {copiedFlash ? 'Copied! Alt+Tab to paste' : 'Copy Note (Ctrl+Enter)'}
              </button>
              {noteDirty && <button onClick={() => setNoteDirty(false)}>Reset Edits</button>}
            </div>
          </div>
        )}

        <footer className="shortcut-bar">
          <span>F1 Quick Codes</span>
          <span>1–9 Select</span>
          <span>Enter Confirm</span>
          <span>Esc Back</span>
          <span>F2 Standard Protocol</span>
          <span>F3 Show/Skip Presets</span>
          <span>F4 Toggle Sedation</span>
          <span>Ctrl+G Jump</span>
          <span>Ctrl+Enter Copy</span>
        </footer>
      </div>

      <aside className="right-pane">
        {abeldentResult.items.length > 0 && (
          <div className="abeldent-panel">
            <div className="preview-header" style={{ marginBottom: 6 }}>
              <strong>ABELdent Codes (Ontario)</strong>
              {copiedCode && <span className="badge">Copied {copiedCode}</span>}
            </div>
            <div className="abeldent-list">
              {abeldentResult.items.map((item, idx) => (
                <div
                  key={`${item.code}-${item.tooth ?? idx}-${idx}`}
                  className={`abeldent-row ${item.confidence === 'verify' ? 'verify' : ''}`}
                >
                  <button
                    type="button"
                    className="abeldent-code-btn"
                    onClick={() => copySingleCode(item.code)}
                    title="Click to copy 5-digit code"
                  >
                    {item.code}
                  </button>
                  <div className="abeldent-meta">
                    <div className="abeldent-top">
                      {item.tooth && <span className="abeldent-pill">#{item.tooth}</span>}
                      {item.surfaces && <span className="abeldent-pill">{item.surfaces}</span>}
                      {item.units && <span className="abeldent-pill">{item.units}</span>}
                      {item.lab && <span className="abeldent-lab">+L</span>}
                      <span className="abeldent-desc">{item.description}</span>
                    </div>
                    {item.note && <div className="abeldent-note">{item.note}</div>}
                  </div>
                </div>
              ))}
            </div>
            {abeldentResult.warnings.length > 0 && (
              <div className="abeldent-warn">
                {abeldentResult.warnings.map((w, i) => (
                  <div key={i}>• {w}</div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="preview-header">
          <strong>Live SOAP Preview</strong>
          {copiedFlash && <span className="badge">Copied!</span>}
        </div>
        <pre className="soap-preview">
          {noteDirty
            ? editedNote
            : generatedNote || '(Answer questions to generate SOAP note...)'}
        </pre>
      </aside>
    </div>
  );
}