import { useState, memo, useCallback, useEffect } from 'react'
import { fetchTodoList} from './services/todoService.js'
import './App.css'

const TODO_STORAGE_KEY = 'todo';

function loadSavedTodos() {
  try{
    const saved = localStorage.getItem(TODO_STORAGE_KEY)
    if(saved === null) return null;
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : null;
  } catch{
    return null;
  }
}

/*
* Example todo object
* { id: "a1b2c3", text: "Buy milk", done: false }
* */

const TodoItem = memo(function TodoItem({todo, toggleTodo, deleteTodo}) {
  console.log('Render TodoItem')
  return (<li className={todo.done ? 'done' : ''}>
    <input
      type="checkbox"
      checked={todo.done}
      onChange={() => toggleTodo(todo.id)}
    />
    <span>{todo.text}</span>
    <button type="button" onClick={() => deleteTodo(todo.id)}>Delete</button>
  </li>)
});


function App() {
  // read storage todos
  const [savedTodos] = useState(loadSavedTodos)
  // why ?? is better than || ?? because it is ideal for default values that are not 0
  const [todos, setTodos] = useState(savedTodos ?? [])
  const [loading, setLoading] = useState(savedTodos === null)
  const [error, setError] = useState(null)
  const [text, setText] = useState('');

  // fetch the initial list from storage if available
  useEffect(() => {
    if(savedTodos !== null) return;
    let ignore = false;
    fetchTodoList()
      .then((data) => {
        if(!ignore) {
          setTodos(data)
        }
      })
      .catch((err) => {
        if(!ignore) {
          setError(err)
        }
      })
      .finally(() => {
        if(!ignore) {
          setLoading(false)
        }
      })

    return () => {
      ignore = true;
    }

  },[savedTodos])

  // Save on every change, but never on error or loading
  useEffect(() => {
    if(loading || error) return;
    try {
      localStorage.setItem(TODO_STORAGE_KEY, JSON.stringify(todos))
    } catch {
     // storage full or blocked
    }
  }, [todos, loading, error])

  function handleSubmit(e){
    e.preventDefault();
    const trimmed = text.trim();

    if(!trimmed) return;
    // updating array of todo items
    setTodos((prev) => [
      ...prev,
    { id: crypto.randomUUID(), text: trimmed, done: false}
    ])
  }

  const toggleTodo = useCallback(function toggleTodo(id) {
    setTodos((prev) =>
      prev.map((t) => t.id === id ? { ...t, done: !t.done} : t)
    )
  }, [])

  const deleteTodo = useCallback(function deleteTodo(id) {
    setTodos((prev) =>
      prev.filter(t => t.id !== id)
    )
  }, [])

  const remaining = todos.filter((todo) => !todo.done).length

  console.log('Render App')
  return (
    <div className='app'>
      <h1>My Todo List</h1>
      <form onSubmit={handleSubmit}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder='Enter text'
        />
        <button type="submit">Add</button>
      </form>

      {loading && (<p>Loading Todos</p>)}
      {error && (<p clasName="error"> {error}</p>)}

      {!loading && !error && (<>
        <ul>
          {todos.map((todo) => (
            // <li key={todo.id}>
            //   <input
            //     type="checkbox"
            //     checked={todo.done}
            //     onChange={() => toggleTodo(todo.id)}
            //     />
            //   <span>{todo.text}</span>
            //   <button type="button" onClick={() => deleteTodo(todo.id)}>Delete</button>
            // </li>
            <TodoItem
              key={todo.id}
              todo={todo}
              toggleTodo={() => toggleTodo(todo.id)}
              deleteTodo={() => deleteTodo(todo.id)}
            />
          ))}
        </ul>
      </>)}

    </div>
  )
}

export default App
