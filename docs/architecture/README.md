# C4 Architecture — current UI

This folder is the **only** C4 description of the frontend. It documents the SPA as implemented in this repository.

The seller flows in this folder are the running SPA. Product rules stay in the [PDR](../pdrs/PDR.md) and [SPEC](../specs/SPEC.md). They are not duplicated here as a second C4 model.

| Level | Question | Document |
|---|---|---|
| 1 — Context | Who uses the UI, and which systems does it talk to? | [01-context.md](./01-context.md) |
| 2 — Container | Which applications make up the client? | [02-container.md](./02-container.md) |
| 3 — Component | Which modules sit inside the SPA? | [03-component.md](./03-component.md) |
| 4 — Code | How does startup actually run? | [04-code.md](./04-code.md) |

Related: [model](../model/README.md), [flows](../flows/README.md). The approved PDR-008 target (split payments, reference stock, accounting) is in [03-component.md](./03-component.md) under "Approved target" and is not in the client yet.

`purchasing` is a feature module. Screens and routes are in [flows](../flows/README.md) and [SPEC-006](../specs/SPEC-006.md).
