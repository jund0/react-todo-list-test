# React Todo List Tutorial (JavaScript)

Nov 14, 2026 · @Alfredo

## Overview

This guide builds a React todo list in plain JavaScript over 10 steps. The finished app lets you add, complete and delete todos, loads a starter list from a mock service on first visit, and saves your list in the browser.

**Prerequisites**

- Node.js 18 or newer
- A code editor (VS Code recommended)
- Basic JavaScript knowledge: arrays, objects, arrow functions, promises

**Final project structure**

```
todo-app/
├── index.html
├── package.json
├── vite.config.js
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── App.css
    ├── index.css
    └── services/
        └── todoService.js
```

Only `App.jsx`, `App.css` and `services/todoService.js` are written by hand. The rest comes from the Vite starter.

## Step 1: Create the project with Vite

Vite generates a ready-to-run React project. It is the standard starter now that Create React App has been retired.

```bash
npm create vite@latest todo-app -- --template react
cd todo-app
npm install
npm run dev
```

Open the URL it prints (usually `http://localhost:5173`). You should see the Vite + React welcome page. Leave the dev server running: it reloads the page every time you save a file.

## Step 2: Clear out the starter code

Replace everything in `src/App.jsx` with a bare component:

```jsx
function App() {
  return (
    <div className="app">
      <h1>My Todo List</h1>
    </div>
  );
}

export default App;
```

Also delete the contents of `src/App.css` and `src/index.css`. You will add your own styles in Step 10.

**What this does:** a React component is a function that returns JSX, an HTML-like syntax. `export default` lets `main.jsx` import and render it.

## Step 3: Add state with useState

The app needs two pieces of state: the list of todos and the text currently typed in the input.

```jsx
import { useState } from "react";

function App() {
  const [todos, setTodos] = useState([]);
  const [text, setText] = useState("");

  return (
    <div className="app">
      <h1>My Todo List</h1>
    </div>
  );
}

export default App;
```

Each todo is an object with three fields:

```js
{ id: "a1b2c3", text: "Buy milk", done: false }
```

**What this does:** `useState` returns the current value and a setter function. Calling the setter stores the new value and re-renders the component, so the screen always matches the data.

## Step 4: Build the add-todo form

Add a submit handler inside `App`, above the `return`:

```jsx
function handleSubmit(e) {
  e.preventDefault(); // stop the browser from reloading the page
  const trimmed = text.trim();
  if (!trimmed) return; // ignore empty input

  setTodos((prev) => [
    ...prev,
    { id: crypto.randomUUID(), text: trimmed, done: false },
  ]);
  setText(""); // clear the input
}
```

Then add the form to the JSX, under the `<h1>`:

```jsx
<form onSubmit={handleSubmit}>
  <input
    value={text}
    onChange={(e) => setText(e.target.value)}
    placeholder="What needs doing?"
  />
  <button type="submit">Add</button>
</form>
```

**What this does:**

- The input is *controlled*: its value comes from state, and every keystroke updates state. React is the single source of truth.
- Wrapping it in a `<form>` means pressing Enter also adds the todo.
- `crypto.randomUUID()` creates a unique string ID, so two todos added in the same millisecond never collide.
- `setTodos((prev) => ...)` is a *functional update*: it receives the latest state rather than a possibly stale copy.

## Step 5: Display the list

Under the form, turn each todo into a list item with `.map()`:

```jsx
<ul>
  {todos.map((todo) => (
    <li key={todo.id}>{todo.text}</li>
  ))}
</ul>
```

Type something and press Enter: it appears in the list.

**What this does:** React needs a unique `key` on each list item so it can tell which items were added, removed or changed. Use a stable ID, never the array index, or items can get mixed up when the list changes.

## Step 6: Toggle and delete todos

Add two functions inside `App`:

```jsx
function toggleTodo(id) {
  setTodos((prev) =>
    prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
  );
}

function deleteTodo(id) {
  setTodos((prev) => prev.filter((t) => t.id !== id));
}
```

Then give each list item a checkbox and a delete button:

```jsx
<li key={todo.id} className={todo.done ? "done" : ""}>
  <input
    type="checkbox"
    checked={todo.done}
    onChange={() => toggleTodo(todo.id)}
  />
  <span>{todo.text}</span>
  <button onClick={() => deleteTodo(todo.id)}>✕</button>
</li>
```

**What this does:** neither function changes the existing array. `map` and `filter` return new arrays, and `{ ...t, done: !t.done }` copies the todo with one field changed. React compares references to detect changes, so these *immutable updates* are what trigger a re-render. Mutating the array in place would leave the screen out of date.

## Step 7: Extract a memoized TodoItem component

Right now every keystroke in the input updates `text`, which re-renders `App` and every list item. Moving each item into a memoized component lets React skip the ones that haven't changed.

Add this above `App`, and change the `react` import to bring in `useCallback` and `memo`:

```jsx
import { useState, useCallback, memo } from "react";

const TodoItem = memo(function TodoItem({ todo, onToggle, onDelete }) {
  return (
    <li className={todo.done ? "done" : ""}>
      <input
        type="checkbox"
        checked={todo.done}
        onChange={() => onToggle(todo.id)}
      />
      <span>{todo.text}</span>
      <button onClick={() => onDelete(todo.id)}>✕</button>
    </li>
  );
});
```

Wrap the two handlers in `useCallback` so they keep the same identity between renders:

```jsx
const toggleTodo = useCallback((id) => {
  setTodos((prev) =>
    prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
  );
}, []);

const deleteTodo = useCallback((id) => {
  setTodos((prev) => prev.filter((t) => t.id !== id));
}, []);
```

And render the list with the new component:

```jsx
<ul>
  {todos.map((todo) => (
    <TodoItem
      key={todo.id}
      todo={todo}
      onToggle={toggleTodo}
      onDelete={deleteTodo}
    />
  ))}
</ul>
```

**What this does:**

- `memo` skips re-rendering a `TodoItem` when its props are the same as last time.
- `useCallback` with an empty dependency array returns the same function every render. This works because the functional updates from Step 6 never read `todos` directly.
- Toggling creates a new object only for the changed todo, so only that one item re-renders.

For a list this small the speed-up is not noticeable. It matters as lists grow. On React 19, the React Compiler can apply this memoization automatically at build time.

## Step 8: Create the mock todo service

Create `src/services/todoService.js`. It simulates a server request that returns a starter list after a short delay:

```js
// Simulated "database" of starting todos
const initialTodos = [
  { id: "1", text: "Learn React basics", done: true },
  { id: "2", text: "Build a todo list", done: false },
  { id: "3", text: "Add a mock service", done: false },
];

/**
 * Simulates a network request that resolves with the initial todo list.
 * @param {Object} options
 * @param {number} options.delay - simulated latency in ms
 * @param {boolean} options.shouldFail - force an error, for testing the error UI
 * @returns {Promise<Array<{id: string, text: string, done: boolean}>>}
 */
export function fetchTodos({ delay = 800, shouldFail = false } = {}) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (shouldFail) {
        reject(new Error("Failed to load todos"));
        return;
      }
      // Return a deep copy so the app can't mutate the mock data
      resolve(structuredClone(initialTodos));
    }, delay);
  });
}
```

**What this does:**

- `setTimeout` mimics network latency, so you can see the loading state.
- `structuredClone` returns a fresh copy on every call, the way a real API sends fresh JSON.
- `shouldFail` lets you test error handling without a real server.
- When you connect a real backend later, only this file changes: swap the `setTimeout` for `fetch("/api/todos").then((res) => res.json())`.

## Step 9: Load from localStorage or the service, and save changes

On startup the app uses the list saved in the browser if there is one, and calls `fetchTodos()` only when nothing is saved. Every change is then saved back.

**9a. Add a safe loader** above `TodoItem` in `App.jsx`:

```jsx
const STORAGE_KEY = "todos";

// Returns the saved array, or null if nothing valid is saved
function loadSavedTodos() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === null) return null;
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null; // corrupt JSON or storage blocked: fall back to the service
  }
}
```

**9b. Replace the state at the top of `App`**, and import `useEffect` and `fetchTodos`:

```jsx
import { useState, useEffect, useCallback, memo } from "react";
import { fetchTodos } from "./services/todoService";

// inside App:
const [savedTodos] = useState(loadSavedTodos); // read storage once

const [todos, setTodos] = useState(savedTodos ?? []);
const [loading, setLoading] = useState(savedTodos === null);
const [error, setError] = useState(null);
const [text, setText] = useState("");
```

**9c. Fetch only when nothing was saved:**

```jsx
useEffect(() => {
  if (savedTodos !== null) return;

  let ignore = false;

  fetchTodos()
    .then((data) => {
      if (!ignore) setTodos(data);
    })
    .catch((err) => {
      if (!ignore) setError(err.message);
    })
    .finally(() => {
      if (!ignore) setLoading(false);
    });

  return () => {
    ignore = true;
  };
}, [savedTodos]);
```

**9d. Save every change**, except while loading or after a failed load:

```jsx
useEffect(() => {
  if (loading || error) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
  } catch {
    // storage full or blocked: the app still works, it just won't persist
  }
}, [todos, loading, error]);
```

**9e. Show loading and error states.** Disable the form while loading, and only render the list once it is ready:

```jsx
<form onSubmit={handleSubmit}>
  <input
    value={text}
    onChange={(e) => setText(e.target.value)}
    placeholder="What needs doing?"
    disabled={loading}
  />
  <button type="submit" disabled={loading}>Add</button>
</form>

{loading && <p>Loading todos…</p>}
{error && <p className="error">{error}</p>}

{!loading && !error && (
  <>
    <ul>{/* TodoItem list from Step 7 */}</ul>
    <p>{remaining} item{remaining !== 1 && "s"} left</p>
  </>
)}
```

Add `const remaining = todos.filter((t) => !t.done).length;` above the `return`.

**What this does:**

- `useState(loadSavedTodos)` runs the loader only on the first render. Both `todos` and `loading` come from that one read, so they always agree.
- With a saved list, `loading` starts `false` and the fetch effect exits immediately: no loading flash.
- The `ignore` flag discards results if the component unmounts or the effect re-runs. In development, Strict Mode runs effects twice on purpose, and this keeps only the second result.
- The save effect skips while loading so the empty `[]` placeholder never overwrites storage. It also skips after an error: otherwise `[]` would be saved and the app would never try fetching again.

## Step 10: Add styling

Put this in `src/App.css`. `App.jsx` already imports it with `import "./App.css";`.

```css
.app {
  max-width: 420px;
  margin: 60px auto;
  padding: 0 16px;
  font-family: system-ui, sans-serif;
}
form { display: flex; gap: 8px; margin-bottom: 16px; }
input:not([type="checkbox"]) { flex: 1; padding: 8px; font-size: 16px; }
button { padding: 8px 12px; cursor: pointer; }
ul { list-style: none; padding: 0; }
li {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 0;
  border-bottom: 1px solid #ddd;
}
li span { flex: 1; }
li.done span { text-decoration: line-through; color: #999; }
li button { background: none; border: none; color: #c00; }
.error { color: #c00; }
```

**What this does:** `.done` strikes through completed todos, using the class set in `TodoItem`. The `16px` side padding keeps the layout readable on phones.

## Complete source code

The finished JavaScript version. `main.jsx`, `index.html` and `vite.config.js` stay as Vite generated them.

**`src/services/todoService.js`**

```js
const initialTodos = [
  { id: "1", text: "Learn React basics", done: true },
  { id: "2", text: "Build a todo list", done: false },
  { id: "3", text: "Add a mock service", done: false },
];

/**
 * Simulates a network request that resolves with the initial todo list.
 * @param {Object} options
 * @param {number} options.delay - simulated latency in ms
 * @param {boolean} options.shouldFail - force an error, for testing the error UI
 * @returns {Promise<Array<{id: string, text: string, done: boolean}>>}
 */
export function fetchTodos({ delay = 800, shouldFail = false } = {}) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (shouldFail) {
        reject(new Error("Failed to load todos"));
        return;
      }
      resolve(structuredClone(initialTodos));
    }, delay);
  });
}
```

**`src/App.jsx`**

```jsx
import { useState, useEffect, useCallback, memo } from "react";
import { fetchTodos } from "./services/todoService";
import "./App.css";

const STORAGE_KEY = "todos";

// Returns the saved array, or null if nothing valid is saved
function loadSavedTodos() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === null) return null;
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

const TodoItem = memo(function TodoItem({ todo, onToggle, onDelete }) {
  return (
    <li className={todo.done ? "done" : ""}>
      <input
        type="checkbox"
        checked={todo.done}
        onChange={() => onToggle(todo.id)}
      />
      <span>{todo.text}</span>
      <button onClick={() => onDelete(todo.id)}>✕</button>
    </li>
  );
});

function App() {
  // Read storage exactly once, on first render
  const [savedTodos] = useState(loadSavedTodos);

  const [todos, setTodos] = useState(savedTodos ?? []);
  const [loading, setLoading] = useState(savedTodos === null);
  const [error, setError] = useState(null);
  const [text, setText] = useState("");

  // Fetch the initial list only when localStorage had nothing
  useEffect(() => {
    if (savedTodos !== null) return;

    let ignore = false;

    fetchTodos()
      .then((data) => {
        if (!ignore) setTodos(data);
      })
      .catch((err) => {
        if (!ignore) setError(err.message);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [savedTodos]);

  // Save on every change, but never while loading or after a failed load
  useEffect(() => {
    if (loading || error) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
    } catch {
      // storage full or blocked
    }
  }, [todos, loading, error]);

  function handleSubmit(e) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    setTodos((prev) => [
      ...prev,
      { id: crypto.randomUUID(), text: trimmed, done: false },
    ]);
    setText("");
  }

  const toggleTodo = useCallback((id) => {
    setTodos((prev) =>
      prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
    );
  }, []);

  const deleteTodo = useCallback((id) => {
    setTodos((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const remaining = todos.filter((t) => !t.done).length;

  return (
    <div className="app">
      <h1>My Todo List</h1>

      <form onSubmit={handleSubmit}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="What needs doing?"
          disabled={loading}
        />
        <button type="submit" disabled={loading}>Add</button>
      </form>

      {loading && <p>Loading todos…</p>}
      {error && <p className="error">{error}</p>}

      {!loading && !error && (
        <>
          <ul>
            {todos.map((todo) => (
              <TodoItem
                key={todo.id}
                todo={todo}
                onToggle={toggleTodo}
                onDelete={deleteTodo}
              />
            ))}
          </ul>
          <p>{remaining} item{remaining !== 1 && "s"} left</p>
        </>
      )}
    </div>
  );
}

export default App;
```

**`src/App.css`**: see Step 10.

## Testing and troubleshooting

Run through these checks with the dev server running.

- [ ] **First visit:** "Loading todos…" shows for about 800 ms, then the 3 starter todos appear.
- [ ] **Refresh:** your list appears instantly, with no loading message.
- [ ] **Add:** typing and pressing Enter adds a todo; empty or spaces-only input is ignored.
- [ ] **Toggle:** ticking a checkbox strikes the todo through and updates the "items left" count.
- [ ] **Delete:** ✕ removes the todo, and it stays gone after a refresh.
- [ ] **Error state:** change the call to `fetchTodos({ shouldFail: true })`, clear storage, refresh, and the red error message shows. Change it back afterwards.
- [ ] **Production build:** `npm run build` then `npm run preview` runs without errors.

| Problem | Cause | Fix |
| --- | --- | --- |
| Starter todos never come back | A list (even an empty one) is saved | Run `localStorage.removeItem("todos")` in the browser console, then refresh |
| Fetch seems to run twice in development | React Strict Mode runs effects twice on purpose | Expected; the `ignore` flag keeps only one result. It runs once in production |
| Warning: each child should have a unique "key" | A list item is missing `key` | Pass `key={todo.id}` to each `TodoItem` |
| List doesn't update after a change | State was mutated in place | Always return new arrays and objects from `map`, `filter` and spread |
| `crypto.randomUUID is not a function` | Page served over plain HTTP on a non-localhost address | Use `localhost` or HTTPS, where it is available |
| Todos don't persist in private browsing | Some browsers block or limit storage | Expected; the app still works, it just won't save |

To profile performance, install the React Developer Tools browser extension and record in its **Profiler** tab. It shows which components re-rendered and how long each took.
