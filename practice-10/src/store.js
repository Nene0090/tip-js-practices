import { categories as seedCategories, tasks as seedTasks } from './data.js';
import { selectTasks, findTask } from './task-service.js';

const noFilters = { completed: null, priority: null, categoryId: null, q: '' };

export function createStore() {
  let tasks;
  let nextId;
  const categories = seedCategories.map(item => ({ ...item }));

  function reset() {
    tasks = seedTasks.map(item => ({ ...item }));
    nextId = Math.max(0, ...tasks.map(item => item.id)) + 1;
    return { reset: true, total: tasks.length };
  }

  reset();

  return {
    listTasks: (filters = noFilters) => selectTasks(tasks, filters).map(item => ({ ...item })),
    getTask: id => { const task = findTask(tasks, id); return task ? { ...task } : null; },
    listCategories: () => categories.map(item => ({ ...item })),
    reset,
    createTask(value) {
      const newTask = {
        id: nextId,
        title: value.title,
        completed: false,
        priority: value.priority,
        categoryId: value.categoryId,
      };
      nextId += 1;
      tasks.push(newTask);
      return { ...newTask };
    },
    updateTask(id, changes) {
      const index = tasks.findIndex(item => item.id === id);
      if (index === -1) return null;

      const current = tasks[index];
      const updated = {
        id: current.id,
        title: Object.hasOwn(changes, 'title') ? changes.title : current.title,
        completed: Object.hasOwn(changes, 'completed') ? changes.completed : current.completed,
        priority: Object.hasOwn(changes, 'priority') ? changes.priority : current.priority,
        categoryId: Object.hasOwn(changes, 'categoryId') ? changes.categoryId : current.categoryId,
      };
      
      tasks[index] = updated;
      return { ...updated };
    },
    deleteTask(id) {
      const index = tasks.findIndex(item => item.id === id);
      if (index === -1) return false;
      tasks.splice(index, 1);
      return true;
    },
  };
}