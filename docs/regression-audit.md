# Regression audit

Run the inventory from a complete checkout to see each candidate and its review status.

```sh
node scripts/audit-regressions.mjs --summary
node scripts/audit-regressions.mjs --unmapped
```

The inventory scans the current branch's Git history and walks all changelog releases. It includes bullets under **Fixed** and **Bug Fixes**, fix verbs in other sections, and commit subjects with fix, bug, or regression wording. Confirmed commits can also be added by hash. A commit and its changelog note can describe the same repair. An unmapped record means its test evidence has yet to be reviewed. `existingTestLeads` lists test files still present in the checkout that changed in the same commit. Each lead needs verification against the stated repair. Some records are dependency refreshes, visual changes, or repairs to removed APIs and need a different verification strategy. Untitled fixes and bugs outside the repository cannot be recovered by these sources alone.

## Executable coverage

| Behavior | Property or test domain |
| --- | --- |
| State-machine transitions | All 5,461 prefixes of length up to six over four actions, compared with a reference model after every action. |
| Async resources | All 19,608 prefixes of length up to five over seven actions, checking current ownership, order of cleanup, and at-most-once cleanup. |
| Pointer gestures | All 19,608 prefixes of length up to five over seven actions, including replacement, threshold boundaries, and foreign pointer movement. |
| Gradients | Normalization and public representation are idempotent. Sampling preserves endpoints, leaves input order intact, and gives the same midpoint for distinct positions regardless of initial order. |
| Solid colors and fills | All 256 alpha bytes at three RGB values, checking the hex field, opacity field, swatch color, and exact alpha after each update. |
| Number inputs | Binding changes preserve the literal value and emit exactly once per requested distinct transition. Double-click selection works for multiple numeric strings and nesting depths. |
| Chips | Each variant and size in LTR and RTL, under a width limit, while switching between trailing modes. Height, truncation, padding, and exclusive generated controls are checked. |
| Toolbelt | Every authored selection set of four items, with automatic and app-managed selection. |
| Palette | Color count, preview, controls, and events across all combinations of four lengths, fixed state, and disabled state. |
| Parent disabled state | Every authored disabled set of three children, through repeated toggles in tabs, segmented controls, and toolbelts. |
| Component reconnect | Eight reconnect cycles per component in the shared lifecycle fixture, checking that each generated internal stays unique. |

Use `npm test` for the standard suite. The generated browser cases are in `tests/figui/regression-properties.spec.ts`. The runtime trace models, lifecycle regressions, and numeric comparison counterexample are in `tests/unit/runtime-properties.test.ts`. Trace bounds and browser matrices describe tested domains. The arguments below establish narrower, unbounded-in-trace-length claims under explicit assumptions.

## Proofs and their assumptions

### State generations

Let an accepted transition be one whose result is neither null nor undefined and differs from the current state by `Object.is`. Assume callbacks return normally, the queue reaches the terminal event if one is requested, and the number of generation increments stays within JavaScript's exact integer range.

Let `T(n)` count accepted transitions through the first `n` processed events, including a terminal transition if it is accepted. Let `D(n)` be 1 after disposal finalizes and 0 before. Then the generation is `T(n) + D(n)`.

**Base case.** All three values are zero on construction.

**Inductive step.** A rejected transition leaves the generation and `T` unchanged. An accepted transition increments both by one before its effect runs. A disposal request appends one terminal event after pending work and prevents later events from entering the queue. Processing that entry increments both the generation and `D` once, even when its transition is rejected. The disposed check prevents further processing. A capture made by the same machine before a later accepted transition has a strictly smaller generation and fails `isCurrent`. After disposal the explicit disposed check rejects every capture.

### Resource release

Assume the cleanup handle has been returned and generation increments stay within the exact integer range.

Each cleanup handle has one private Boolean `active`, initially true. The only calls that can clear it are disposal and forgetting. Both make the flag false before performing any other work. Only disposal calls the cleanup, and it first requires an active handle. Therefore each handle invokes its cleanup at most once, regardless of how often it is disposed, forgotten, canceled, or released. Each `begin()` reserves a generation before draining old resources. A reentrant `begin()` advances the counter again, making the outer handle stale even before that handle is returned. Registrations through stale handles dispose immediately. Each drain extracts and reverses its batch before invoking callbacks. Within a batch, handles still active when visited are released in reverse registration order, unless a callback releases one explicitly first.

### Pointer terminal delivery

From pending or active, a matching terminal event sets the gesture to committing or canceled before invoking callbacks. Both states fail the guard for another terminal event. The nested `finally` blocks call the finish callback and reset the session if it still owns the finishing gesture, even if the terminal callback throws. Starting a replacement resets the old gesture first and assigns a fresh controller. The old finalizer's identity check then preserves the replacement. Thus a matching terminal action delivers at most one terminal callback per gesture and leaves the session idle when no replacement was started.

### Numeric comparison

On ordinary finite, acyclic JSON-shaped values, `figValuesEqual` is reflexive and symmetric. For primitive leaves, `Object.is` and the numeric tolerance are each symmetric, and reflexivity follows from `Object.is`. Equal-length arrays use pairwise comparison at each position. Objects require equal sorted key lists and pairwise comparison of values under matching keys. Induction on the maximum input depth gives both properties for nested arrays and objects.

Transitivity fails by design of the tolerance. For `a = 1`, `b = 1 + 12 * Number.EPSILON`, and `c = 1 + 24 * Number.EPSILON`, both adjacent pairs are equal by the tolerance, and the outer pair is unequal. This comparison cannot define equivalence classes.

## Fixed lifecycle regressions

The runtime suite runs these as normal regression tests.

| Scenario | Verified behavior |
| --- | --- |
| An old cleanup calls `begin()` during an outer `begin()`. | Only the nested handle remains current. The outer handle releases new resources immediately. |
| A state-machine effect requests disposal. | The terminal event runs after previously queued events. Disposal happens once, including when the terminal transition leaves state unchanged. |
| `onFinish` starts a second pointer gesture. | The old gesture releases its resources. The replacement retains its listeners, signal, and pointer capture. |

The inventory is a backlog, not a certification. Existing tests are only mapped when their relationship to a fix has been checked. Historical repairs can require reconstructing the original failure before defining a property.
