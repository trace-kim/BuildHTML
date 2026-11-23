# Document modes

Choose the reader's activity before choosing the layout. The following are useful structures, not templates to fill mechanically. Honor requested section names, length, and combinations.

## Lecture notes

Build prerequisite → mechanism → worked example → application. Put definitions close to first use. Derive results in enough steps that a reader can reconstruct them. Add a compact recap or glossary only when it helps navigation.

For a useful self-check, ask the reader to predict an outcome or explain a change. Supply the answer with reasoning, optionally in a disclosure. Avoid trivia, unexplained multiple-choice scores, or an exercise whose answer requires material never taught.

Example: for request retries, trace server commit → lost reply → client timeout → retry. Ask what the client can infer at timeout and what an idempotency key must identify.

## Interactive explanation

Identify the learning question and the smallest useful model before writing controls. Define inputs, units, valid ranges, state transitions, outputs, and simplifications. A control should alter the model or reveal a meaningful step; a decorative theme switch is not the explanation.

- Display initial values and a deterministic default scenario.
- Use labels and native inputs/buttons; include textual outcomes alongside graphics.
- Validate domain constraints, such as nonnegative queue length. Handle zero, extremes, and invalid numeric input without `NaN`, infinity, or misleading values.
- Keep rendering derived from a single model state so tables, labels, and charts agree.
- Distinguish aggregate quantities from the identities of individual items. A constant FIFO queue length can coexist with earlier jobs completing and new jobs arriving. Explain net arrival/completion rates without implying a different service order or claiming the same jobs remain indefinitely. Check prose against the stated ordering rules as well as the computed totals.
- Offer reset for stateful exploration. Use step-by-step control for traces; avoid mandatory autoplay.
- Explain one revealing experiment: what to change, what to observe, and why it happens.
- Label modeled, synthetic, and measured data accurately. Do not imply a toy model is a forecast or benchmark.
- Supply a meaningful static default and explanation when scripts are disabled or the page is printed.

Example: queue growth can use `q_next = max(0, q + arrivals - capacity)` per discrete interval. State that this is a deterministic fluid/count approximation; it does not model burst timing, service-time variability, or latency distributions. Do not call queue depth divided by capacity an exact individual waiting time.

## In-depth discussion

Lead with the question or claim. Develop premises → mechanism/evidence → strongest relevant alternative → tradeoffs → conditional conclusion. Distinguish what is established from what is assumed or disputed. Address a counterargument that could actually change the recommendation.

Depth requires explaining intermediate causes, scope, and consequences. Avoid long catalogs of terms or repeated summaries. Put supporting derivations in optional detail only when the core argument remains complete.

## Workflow review

Use the actual inputs, actors, steps, outputs, and completion evidence. Show where ownership changes and where work can wait, fail, repeat, or be abandoned. Distinguish the current workflow from a proposed version.

A trace or swimlane can show sequence and ownership. A table can show step, owner, entry condition, completion evidence, exception, and recovery. Include only columns supported by the evidence or clearly mark missing facts. Do not fabricate durations or percentages.

Prioritize findings by consequence and supporting evidence. For each material issue, explain the triggering condition, impact, proposed change, tradeoff, and how to verify improvement. Do not assign blame or ownership beyond the supplied context.

## Architecture review

Establish scope and review criteria: the relevant workload, reliability needs, trust boundaries, consistency needs, or operational constraints. Read the available design or code. Missing evidence is an open question, not proof of a defect.

Show components with responsibilities and directional relationships. Label arrows with the request, event, or data being transferred. Distinguish synchronous calls, asynchronous events, stores, and relevant failure/trust boundaries. Keep the diagram's abstraction level consistent.

Walk one normal request and one failure path through the actual components. Trace data ownership, state changes, and partial failures. For each finding, connect:

`evidence → triggering scenario → consequence → recommendation → remaining cost/risk → verification`

Compare alternatives against explicit criteria rather than declaring a universal best practice. A recommendation should say when it would change. Keep proposals visually and textually distinct from current behavior. When reviewing a repository, cite relevant relative paths and lines or symbols; do not embed secrets or unrelated source files.

## Combining modes

A lecture can include one small simulation; an architecture review can include a teaching sidebar. Keep the main reading path aligned with the user's purpose. Do not add a quiz to an executive review or a dashboard to a printable essay simply because the format supports it.
