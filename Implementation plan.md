# Dental Note Generator — Version 1 Implementation Plan

**Objective:** Deliver a standalone, keyboard-first dental documentation application that generates consistent patient notes through encounter-specific JSON workflows.

## Phase 1 — Requirements and workflow discovery

**Goal:** Establish what the application actually needs to do before selecting technology.

Tasks:
1. Identify the most frequently used encounter types.
2. Select one encounter type for the initial prototype.
3. Define every question and possible answer for that encounter.
4. Define conditional branches and skipped questions.
5. Establish required versus optional fields.
6. Define the desired final note format.
7. Identify commonly used abbreviations and clinical terminology.

**Deliverable:** First encounter specification and a documented workflow.

**Exit criteria:** The workflow can be completed on paper without unnecessary questions or ambiguous transitions.

## Phase 2 — JSON template design

**Goal:** Establish a consistent format for independent encounter definitions.

Tasks:
1. Define the JSON schema.
2. Define supported question types.
3. Define answer choices and free-text fields.
4. Define conditional logic.
5. Define validation rules.
6. Define note-generation instructions.
7. Create the first encounter template.

Important design consideration: Templates should be versioned and validated before being loaded.

**Deliverable:** JSON schema and first working encounter definition.

## Phase 3 — Interaction and keyboard prototype

**Goal:** Optimize the workflow for speed.

Tasks:
1. Design the encounter selection screen.
2. Design the question interface.
3. Implement keyboard-only navigation.
4. Implement searchable answer choices.
5. Implement direct text entry.
6. Implement correction and backward navigation.
7. Test the number of keystrokes and interactions required.

**Deliverable:** Functional keyboard-driven prototype.

**Exit criteria:** The workflow can be completed without using a mouse.

## Phase 4 — Workflow engine

**Goal:** Make the application execute encounter templates deterministically.

Tasks:
1. Load the selected JSON template.
2. Track current workflow state.
3. Evaluate conditional branches.
4. Display the next relevant question.
5. Store structured answers.
6. Support corrections and navigation.
7. Validate required fields.
8. Support independent encounter templates.

**Deliverable:** Working deterministic workflow engine.

## Phase 5 — Note generation

**Goal:** Produce a consistent clinical note from structured answers.

Tasks:
1. Define note sections and formatting.
2. Map structured answers to note sections.
3. Insert predefined clinical wording.
4. Suppress irrelevant sections.
5. Handle optional and missing information.
6. Ensure the renderer never creates unsupported clinical statements.

**Deliverable:** Deterministic note generator.

## Phase 6 — Voice input

**Goal:** Reduce typing where speech is more efficient.

Tasks:
1. Evaluate locally runnable speech recognition models.
2. Test recognition against dental terminology and realistic clinical dictation.
3. Evaluate whether an LLM is needed to interpret free-form speech into structured answers.
4. Map recognized speech to the active template's fields.
5. Implement clarification for ambiguous answers.
6. Allow immediate correction through keyboard input.

**Deliverable:** Optional voice input integrated with the existing workflow.

**Important:** Voice recognition and structured answer interpretation should be separate components so either can be replaced independently.

## Phase 7 — Draft recovery and local persistence

**Goal:** Prevent unfinished notes from being lost during interruptions.

Tasks:
1. Automatically save after each answer.
2. Display unfinished drafts.
3. Resume at the last active question.
4. Identify incomplete workflows.
5. Allow drafts to be deleted.
6. Establish a retention policy.
7. Test application crashes and unexpected shutdowns.

**Deliverable:** Reliable draft recovery.

## Phase 8 — Review and clipboard

**Goal:** Complete the documentation workflow.

Tasks:
1. Display the generated note.
2. Allow direct editing.
3. Provide a Copy Note button.
4. Verify clipboard contents.
5. Preserve the note until the user finishes or discards it.

**Deliverable:** Complete review, edit and copy workflow.

## Phase 9 — Testing and release

**Goal:** Verify correctness, reliability and efficiency.

Testing:
- Test every branch in each encounter template.
- Test invalid and incomplete answers.
- Test keyboard navigation without a mouse.
- Test interrupted workflows and recovery.
- Test voice recognition accuracy.
- Test note generation against expected outputs.
- Test clipboard functionality.
- Test that no clinical details are invented.
- Test local privacy and storage behaviour.

Use fictional clinical scenarios only during development and testing.

**Deliverable:** Version 1 release candidate.

## Suggested development priorities

| Priority | Feature |
|---|---|
| P0 | Independent JSON encounter templates |
| P0 | Deterministic workflow engine |
| P0 | Keyboard-first navigation |
| P0 | Deterministic note generation |
| P0 | Edit and clipboard |
| P0 | Draft recovery |
| P1 | Voice input |
| P1 | Dental terminology interpretation |
| P2 | Additional encounter templates |
| Future | Adaptive template recommendations |

P0 and P1 are release requirements, although voice can be developed after the keyboard workflow is established.

## Definition of success

The application should make it substantially faster to create a complete, consistent note than manually typing one.

Success should be measured using:
- Time from encounter selection to copied note.
- Number of keyboard interactions.
- Number of unnecessary questions.
- Frequency of incomplete notes.
- Frequency of corrections required.
- Accuracy of generated documentation.

The application should not optimize for fewer keystrokes at the expense of documentation completeness.
