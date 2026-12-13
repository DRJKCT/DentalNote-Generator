# ADR-001: Architecture for a Standalone Dental Note Generation Application

**Status:** Proposed  
**Version:** 1.0  
**Date:** December 9, 2026

## 1. Context

A general dentist in Ontario requires a more efficient way to create consistent, complete patient notes.

Dental documentation frequently follows recurring structures and contains repeated clinical information. Manually composing these notes takes time, particularly during busy clinical days. Interruptions can result in unfinished documentation or omitted details.

The application will reduce repetitive typing through structured, encounter-specific workflows.

The application is not intended to replace clinical judgment, provide treatment recommendations, prescribe medications, or integrate with an electronic medical record (EMR).

## 2. Goals

- Reduce the time required to produce a complete patient note.
- Improve consistency and completeness of documentation.
- Minimize repetitive typing.
- Support keyboard-first navigation.
- Provide optional voice input.
- Recover unfinished work after interruptions.
- Produce editable, copyable plain-text notes.
- Keep the initial implementation simple and maintainable.

## 3. Non-goals

Version 1 will not:

- Connect to an EMR.
- Read or write patient charts.
- Maintain a patient database.
- Make clinical decisions.
- Generate undocumented clinical findings.
- Automatically select encounter templates using machine learning.
- Learn from historical patient records.
- Automatically submit or transmit notes.

## 4. Architectural decisions

### 4.1 Independent JSON encounter templates

Each encounter type will have its own JSON template.

Examples include restorative, extraction, endodontic, crown and bridge, examination, and emergency encounters.

Each template defines:
- Questions and answer fields.
- Question ordering.
- Conditional branching.
- Permitted answer types and choices.
- Required and optional fields.
- Field-specific validation.
- Rules for generating the final note.

Only the selected encounter template is loaded into the active workflow.

The application will not use one universal encounter questionnaire.

### 4.2 Shared deterministic workflow engine

A common workflow engine interprets the selected JSON template.

It determines:
- Which question appears next.
- Which questions are skipped.
- Which fields require completion.
- How answers are stored.
- When the workflow is complete.

The engine must not invent questions or clinical information.

### 4.3 Keyboard-first interface

Keyboard navigation is a primary requirement.

The interface should support:
- Number-key selection for predefined choices.
- Enter to advance.
- Tab and Shift+Tab navigation.
- Arrow-key selection.
- Direct text entry.
- Searchable answer choices.
- Rapid correction and backward navigation.
- Minimal mouse interaction.

The interface should optimize for the fewest practical interactions rather than displaying a large questionnaire.

### 4.4 Optional voice input

Voice is an alternative input method, not the primary workflow controller.

A speech recognition and language interpretation component may convert spoken answers into structured field values.

The voice component must:
- Populate existing fields.
- Respect the active encounter template.
- Identify ambiguous answers.
- Request confirmation when necessary.
- Never invent clinical facts.

Local processing is preferred, subject to technical feasibility and recognition accuracy.

### 4.5 Deterministic note generation

The final note is generated from structured answers and predefined templates.

The note renderer must:
- Use approved wording.
- Include only relevant sections.
- Avoid unsupported clinical statements.
- Identify missing required information.
- Produce consistent formatting.

An LLM must not independently compose or embellish clinical findings.

### 4.6 Draft persistence and interruption recovery

The application must preserve work in progress.

A user should be able to:
- Leave an unfinished note.
- Resume from the last completed interaction.
- Identify incomplete sections.
- Correct previous answers.
- Explicitly complete a note.

The storage implementation and retention policy remain technical decisions to be evaluated.

### 4.7 Review and clipboard output

After completing the workflow, the user receives an editable final note.

The user can:
1. Review the generated note.
2. Edit the text.
3. Press Copy Note.
4. Paste the result manually into the EMR.

No EMR integration is required.

## 5. Data and privacy principles

- No patient identifiers are required by the application.
- No patient database is maintained.
- Local processing is preferred.
- Draft persistence should be minimized and controlled.
- Voice recordings should not be retained unnecessarily.
- Clinical text must be treated as potentially sensitive even without direct identifiers.

The privacy and security implications of any cloud-based voice processing must be evaluated before adoption.

## 6. Future considerations: Version 2

A future version may introduce an optional learning and recommendation layer.

Potential capabilities:
- Suggesting the most likely encounter template based on initial selections.
- Suggesting likely field values.
- Recommending commonly used workflow paths.

This component must remain separate from the deterministic workflow engine.

Suggestions affecting clinical documentation must require user confirmation.

No machine-learning functionality is included in Version 1.

## 7. Consequences

**Positive:**
- Predictable workflow.
- Encounter-specific questions.
- Reduced irrelevant navigation.
- Consistent note structure.
- Easier testing and maintenance.
- Clear separation between clinical input and generated text.
- Future extensibility without requiring a redesign.

**Trade-offs:**
- Encounter templates require initial design and maintenance.
- Voice recognition requires testing against dental terminology.
- Keyboard shortcuts require careful design to avoid accidental advancement.
- Draft recovery introduces local storage and privacy considerations.

## 8. Acceptance criteria

Version 1 is acceptable when:
- Multiple independent encounter templates can be loaded.
- Each template follows its own branching logic.
- Keyboard navigation works throughout the workflow.
- Answers can be corrected without restarting.
- Drafts survive application interruption.
- Final notes are generated deterministically.
- Final notes can be edited.
- Clipboard copying works reliably.
- No EMR integration or patient database is present.
- Clinical facts are not invented by the application.
