const initialTodoList = [
  { id: "1", text: "Learn React basics", done: true },
  { id: "2", text: "Build a todo list", done: false },
  { id: "3", text: "Add a mock service", done: false },
]

export const fetchTodoList = ({ delay = 800, shouldFail = false} = {}) => {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if(shouldFail) {
        reject(new Error('Failed to load todos'))
        return
      }
      // structuredClone is a deep clone of the data structure
      resolve(structuredClone(initialTodoList))
    }, delay)
  })
}