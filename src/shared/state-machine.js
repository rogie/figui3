/*
MIT License
Copyright (c) 2026 Rogie King
License: https://github.com/rogie/figui3/blob/main/LICENSE
*/

/**
 * Create a small synchronous state controller.
 *
 * Transitions are serialized, including events dispatched by an effect.
 * Every accepted transition advances the generation so delayed work can
 * cheaply prove that it still belongs to the current state.
 */
function figCreateStateMachine({
  initialState,
  transition,
  effect = () => {},
}) {
  if (typeof transition !== "function") {
    throw new TypeError("figCreateStateMachine requires a transition function");
  }

  let state = initialState;
  let generation = 0;
  let disposed = false;
  let disposalRequested = false;
  let dispatching = false;
  const queue = [];

  function enqueue(event, terminal = false) {
    if (disposed) return state;
    // The terminal event follows work already in the queue and closes it to new events.
    if (!disposalRequested) {
      queue.push({ event, terminal });
      disposalRequested = terminal;
    }
    if (dispatching) return state;

    dispatching = true;
    try {
      while (queue.length) {
        const next = queue.shift();
        try {
          const nextState = transition(state, next.event);
          if (
            nextState === undefined ||
            nextState === null ||
            Object.is(nextState, state)
          ) {
            continue;
          }

          const previousState = state;
          state = nextState;
          generation += 1;
          effect({
            event: next.event,
            from: previousState,
            to: nextState,
            generation,
            machine,
          });
        } finally {
          if (next.terminal) {
            disposed = true;
            generation += 1;
          }
        }
      }
    } finally {
      dispatching = false;
    }
    return state;
  }

  const machine = {
    get state() {
      return state;
    },

    get generation() {
      return generation;
    },

    get disposed() {
      return disposed;
    },

    dispatch(event) {
      return enqueue(event);
    },

    capture() {
      return { generation, state };
    },

    isCurrent(token, expectedState = token?.state) {
      return (
        !disposed &&
        token?.generation === generation &&
        (expectedState === undefined || Object.is(state, expectedState))
      );
    },

    dispose(event = { type: "DISPOSE" }) {
      enqueue(event, true);
    },
  };

  return machine;
}

export { figCreateStateMachine };
