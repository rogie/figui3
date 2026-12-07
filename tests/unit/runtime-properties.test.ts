import assert from "node:assert/strict";
import { test } from "bun:test";
import { AsyncOperationOwner } from "../../src/internal/async-operation-owner.js";
import { figCreateStateMachine } from "../../src/shared/state-machine.js";
import { figCreatePointerSession } from "../../src/shared/pointer-session.js";
import { figValuesEqual } from "../../src/shared/dom.js";
import {
  figSampleGradientAt,
  gradientToValueShape,
  normalizeGradientConfig,
} from "../../src/core/runtime/gradient.js";

function* traces<T>(alphabet: readonly T[], depth: number, prefix: T[] = []): Generator<T[]> {
  yield prefix;
  if (prefix.length === depth) return;
  for (const action of alphabet) yield* traces(alphabet, depth, [...prefix, action]);
}

test("state generations count accepted transitions and invalidate old tokens", () => {
  for (const trace of traces(["flip", "same", "skip", "dispose"], 6)) {
    const effects: Array<[number, number, number]> = [];
    const machine = figCreateStateMachine({
      initialState: 0,
      transition(state: number, event: string) {
        if (event === "flip" || event === "dispose") return 1 - state;
        if (event === "same") return state;
        return undefined;
      },
      effect({ from, to, generation }) { effects.push([from, to, generation]); },
    });

    let state = 0;
    let generation = 0;
    let disposed = false;
    const expectedEffects: typeof effects = [];
    const captures = [machine.capture()];
    for (const action of trace) {
      if (!disposed && (action === "flip" || action === "dispose")) {
        expectedEffects.push([state, 1 - state, ++generation]);
        state = 1 - state;
        if (action === "dispose") {
          disposed = true;
          generation++;
        }
      }

      if (action === "dispose") machine.dispose(action);
      else assert.equal(machine.dispatch(action), state, trace.join(" "));
      assert.deepEqual([machine.state, machine.generation, machine.disposed], [state, generation, disposed], trace.join(" "));
      assert.deepEqual(effects, expectedEffects, trace.join(" "));
      captures.push(machine.capture());
      for (const token of captures) {
        assert.equal(machine.isCurrent(token), !disposed && token.generation === generation, trace.join(" "));
      }
    }
  }
});

test("resource ownership preserves latest generation, cleanup order, and at-most-once release", () => {
  const actions = ["begin", "own", "own-first", "forget", "release", "cancel", "dispose"] as const;
  for (const trace of traces(actions, 5)) {
    const owner = new AsyncOperationOwner();
    const operations = [{ handle: owner.begin(), generation: 1 }];
    const disposables: Array<{ handle: { dispose(): void; forget(): void }; active: boolean }> = [];
    const pending: number[] = [];
    const actual: number[] = [];
    const expected: number[] = [];
    let generation = 1;
    let disposed = false;

    function release(index: number) {
      const resource = disposables[index];
      if (!resource.active) return;
      resource.active = false;
      expected.push(index);
    }

    for (const action of trace) {
      switch (action) {
        case "begin":
        case "cancel":
        case "dispose": {
          if (!disposed) {
            generation++;
            pending.splice(0).reverse().forEach(release);
            disposed = action === "dispose";
          }
          if (action === "begin") operations.push({ handle: owner.begin(), generation });
          else owner[action]();
          break;
        }
        case "own":
        case "own-first": {
          const operation = action === "own-first" ? operations[0] : operations.at(-1)!;
          const index = disposables.length;
          const current = !disposed && operation.generation === generation;
          disposables.push({ handle: operation.handle.own(() => actual.push(index)), active: true });
          if (current) pending.push(index);
          else release(index);
          break;
        }
        case "forget":
        case "release": {
          const resource = disposables.at(-1);
          if (!resource) break;
          if (action === "forget") {
            resource.active = false;
            resource.handle.forget();
          } else {
            release(disposables.length - 1);
            resource.handle.dispose();
          }
          break;
        }
      }

      assert.deepEqual(actual, expected, trace.join(" "));
      assert.equal(owner.disposed, disposed, trace.join(" "));
      for (const operation of operations) {
        assert.equal(operation.handle.isCurrent(), !disposed && operation.generation === generation, trace.join(" "));
      }
    }
  }
});

test("pointer sessions ignore foreign pointers and finish each gesture once", () => {
  const actions = ["start", "start-other", "near", "far", "foreign", "commit", "cancel"] as const;
  const point = (pointerId: number, clientX = 0) => ({ pointerId, clientX, clientY: 0 });
  for (const trace of traces(actions, 5)) {
    const target = new EventTarget();
    const actual: string[] = [];
    const expected: string[] = [];
    const session = figCreatePointerSession({
      threshold: 5,
      listenerTarget: target,
      cancelOnBlur: false,
      onActivate: () => actual.push("activate"),
      onMove: () => actual.push("move"),
      onCommit: () => actual.push("commit"),
      onCancel: () => actual.push("cancel"),
      onFinish: () => actual.push("finish"),
    });
    let pointerId: number | null = null;
    let active = false;

    for (const action of trace) {
      const previousSignal = session.signal;
      if (action === "start" || action === "start-other") {
        if (pointerId !== null) expected.push("cancel", "finish");
        pointerId = action === "start" ? 1 : 2;
        active = false;
        assert.equal(session.start(point(pointerId)), true);
        if (previousSignal) assert.equal(previousSignal.aborted, true);
      } else if (action === "near" || action === "far" || action === "foreign") {
        const accepted = pointerId !== null && action !== "foreign" && (active || action === "far");
        if (accepted) {
          if (!active) expected.push("activate");
          active = true;
          expected.push("move");
        }
        assert.equal(session.move(point(action === "foreign" ? 3 : pointerId ?? 1, action === "near" ? 4 : 5)), accepted);
      } else {
        const accepted = pointerId !== null;
        if (accepted) expected.push(action, "finish");
        if (action === "commit") assert.equal(session.commit(point(pointerId ?? 1)), accepted);
        else assert.equal(session.abort(), accepted);
        if (previousSignal) assert.equal(previousSignal.aborted, true);
        pointerId = null;
        active = false;
      }
      assert.deepEqual(actual, expected, trace.join(" "));
      assert.equal(session.state, pointerId === null ? "idle" : active ? "active" : "pending", trace.join(" "));
      assert.equal(session.pointerId, pointerId, trace.join(" "));
    }
    session.abort();
  }
});

test("gradient normalization is idempotent and endpoint sampling preserves distinct stops", () => {
  for (const space of [undefined, "SRGB", "srgb-linear", "display-p3", "oklab", "oklch", "hsl", "unknown"]) {
    for (const hue of [undefined, "SHORTER", "longer", "increasing", "decreasing", "invalid"]) {
      const normalized = normalizeGradientConfig({ interpolationSpace: space, hueInterpolation: hue });
      assert.deepEqual(normalizeGradientConfig(normalized), normalized);
      const publicValue = gradientToValueShape(normalized);
      assert.deepEqual(gradientToValueShape(publicValue), publicValue);
      assert.equal("hueInterpolation" in publicValue, ["oklch", "hsl"].includes(normalized.interpolationSpace));

      for (const start of [0, 10, 20]) {
        for (const end of [50, 75, 100]) {
          const stops = [{ position: end, color: "#A04030" }, { position: start, color: "#1030AF" }];
          const sample = (position: number, entries = stops) =>
            figSampleGradientAt(entries, position, normalized.interpolationSpace, normalized.hueInterpolation);
          assert.equal(sample(start / 100), "#1030AF");
          assert.equal(sample(end / 100), "#A04030");
          const midpoint = (start + end) / 200;
          assert.match(sample(midpoint), /^#[\dA-F]{6}$/);
          assert.equal(sample(midpoint), sample(midpoint, [...stops].reverse()));
          assert.deepEqual(stops.map(({ position }) => position), [end, start]);
        }
      }
    }
  }
});

test("approximate numeric equality is not transitive", () => {
  const first = 1;
  const second = 1 + 12 * Number.EPSILON;
  const third = 1 + 24 * Number.EPSILON;
  assert.ok(figValuesEqual(first, second));
  assert.ok(figValuesEqual(second, third));
  assert.equal(figValuesEqual(first, third), false);
});

test("reentrant cleanup leaves only the newest operation current", () => {
  const owner = new AsyncOperationOwner();
  const released: string[] = [];
  let nested: ReturnType<AsyncOperationOwner["begin"]> | undefined;
  owner.begin().own(() => {
    nested = owner.begin();
    nested.own(() => released.push("nested"));
  });
  const outer = owner.begin();
  if (!nested) throw new Error("Expected cleanup to start a nested operation");
  assert.deepEqual([outer.isCurrent(), nested.isCurrent()], [false, true]);
  outer.own(() => released.push("outer"));
  assert.deepEqual(released, ["outer"]);
  owner.dispose();
  assert.deepEqual(released, ["outer", "nested"]);
});

test("disposal during an effect runs after queued events and finalizes once", () => {
  for (const terminalState of ["closed", "open"]) {
    const transitions: string[] = [];
    const effects: string[] = [];
    const machine = figCreateStateMachine({
      initialState: "closed",
      transition(_state: string, event: string) {
        transitions.push(event);
        return event;
      },
      effect({ to, machine: current }) {
        effects.push(to);
        if (to === "opening") {
          current.dispatch("open");
          current.dispose(terminalState);
          current.dispose("duplicate");
          current.dispatch("late");
        }
      },
    });
    assert.equal(machine.dispatch("opening"), terminalState);
    assert.equal(machine.disposed, true);
    assert.deepEqual(transitions, ["opening", "open", terminalState]);
    assert.deepEqual(effects, terminalState === "open" ? ["opening", "open"] : transitions);
    assert.equal(machine.generation, effects.length + 1);
    assert.equal(machine.isCurrent(machine.capture()), false);
  }
});

test("a gesture started by onFinish keeps its listeners and capture", () => {
  for (const finish of ["commit", "abort", "replace"]) {
    const target = new EventTarget();
    const captured = new Set<number>();
    const captureTarget = Object.assign(new EventTarget(), {
      setPointerCapture: (id: number) => captured.add(id),
      hasPointerCapture: (id: number) => captured.has(id),
      releasePointerCapture: (id: number) => captured.delete(id),
    });
    const moves: number[] = [];
    const session = figCreatePointerSession({
      listenerTarget: target,
      cancelOnBlur: false,
      capture: true,
      onMove({ pointerId }) { moves.push(pointerId); },
      onFinish({ pointerId, session: current }) {
        if (pointerId === 1) {
          current.start({ pointerId: 2 }, { captureTarget });
        }
      },
    });
    session.start({ pointerId: 1 }, { captureTarget });
    const firstSignal = session.signal;
    if (finish === "commit") session.commit({ pointerId: 1 });
    else if (finish === "abort") session.abort();
    else assert.equal(session.start({ pointerId: 3 }, { captureTarget }), false);

    assert.deepEqual([session.state, session.pointerId], ["active", 2], finish);
    assert.equal(firstSignal?.aborted, true);
    const secondSignal = session.signal;
    assert.equal(secondSignal?.aborted, false);
    assert.deepEqual([...captured], [2]);
    for (const pointerId of [1, 2]) {
      target.dispatchEvent(Object.assign(new Event("pointermove"), { pointerId }));
    }
    assert.deepEqual(moves, [2]);

    session.abort();
    assert.equal(secondSignal?.aborted, true);
    assert.equal(session.state, "idle");
    assert.equal(captured.size, 0);
  }
});
