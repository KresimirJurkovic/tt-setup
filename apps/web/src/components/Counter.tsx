import { useState } from "preact/hooks";

/** Phase 0 smoke test: proves Preact islands hydrate. Removed in Phase 5. */
export default function Counter() {
  const [count, setCount] = useState(0);
  return (
    <button type="button" onClick={() => setCount(count + 1)}>
      Clicked {count} times
    </button>
  );
}
