import { TodoTask, TodoFilter, TodoStats } from './types';

export const STORAGE_KEY = 'auzaar_todo_tasks';

/**
 * Extracts and cleans the current page's hostname (e.g. 'chatgpt.com')
 */
export function getCurrentDomain(): string {
  try {
    if (typeof window !== 'undefined' && window.location?.hostname) {
      const host = window.location.hostname.toLowerCase();
      return host.replace(/^www\./, '');
    }
  } catch {
    // Fallback
  }
  return 'general';
}

/**
 * Loads tasks from localStorage
 */
export function loadTasksFromStorage(): TodoTask[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('[Auzaar Pro] Failed to load tasks from storage:', err);
  }
  return [];
}

/**
 * Saves tasks to localStorage and synchronizes with chrome.storage if available
 */
export function saveTasksToStorage(tasks: TodoTask[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (err) {
    console.warn('[Auzaar Pro] Failed to save tasks to localStorage:', err);
  }

  // Also sync with chrome.storage.local for cross-context persistence if accessible
  if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
    try {
      chrome.storage.local.set({ [STORAGE_KEY]: tasks });
    } catch {
      // Ignore background sync errors
    }
  }
}

/**
 * Adds a new task to the list
 */
export function addTask(tasks: TodoTask[], domain: string, text: string): TodoTask[] {
  const trimmed = text.trim();
  if (!trimmed) return tasks;

  const newTask: TodoTask = {
    id: `task-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    domain: domain.toLowerCase(),
    text: trimmed,
    completed: false,
    createdAt: Date.now(),
  };

  const updated = [newTask, ...tasks];
  saveTasksToStorage(updated);
  return updated;
}

/**
 * Toggles a task's completion status
 */
export function toggleTask(tasks: TodoTask[], id: string): TodoTask[] {
  const updated = tasks.map((t) =>
    t.id === id ? { ...t, completed: !t.completed, updatedAt: Date.now() } : t
  );
  saveTasksToStorage(updated);
  return updated;
}

/**
 * Edits a task's text
 */
export function editTask(tasks: TodoTask[], id: string, newText: string): TodoTask[] {
  const trimmed = newText.trim();
  if (!trimmed) return tasks;

  const updated = tasks.map((t) =>
    t.id === id ? { ...t, text: trimmed, updatedAt: Date.now() } : t
  );
  saveTasksToStorage(updated);
  return updated;
}

/**
 * Deletes an individual task
 */
export function deleteTask(tasks: TodoTask[], id: string): TodoTask[] {
  const updated = tasks.filter((t) => t.id !== id);
  saveTasksToStorage(updated);
  return updated;
}

/**
 * Marks all tasks for the given domain as completed
 */
export function markAllTasksDone(tasks: TodoTask[], domain: string): TodoTask[] {
  const targetDomain = domain.toLowerCase();
  const updated = tasks.map((t) => {
    if (t.domain === targetDomain) {
      return { ...t, completed: true, updatedAt: Date.now() };
    }
    return t;
  });
  saveTasksToStorage(updated);
  return updated;
}

/**
 * Clears all completed tasks for the given domain
 */
export function clearCompletedTasks(tasks: TodoTask[], domain: string): TodoTask[] {
  const targetDomain = domain.toLowerCase();
  const updated = tasks.filter((t) => !(t.domain === targetDomain && t.completed));
  saveTasksToStorage(updated);
  return updated;
}

/**
 * Filters tasks for a specific domain according to active filter
 */
export function filterTasks(
  tasks: TodoTask[],
  domain: string,
  filter: TodoFilter
): TodoTask[] {
  const targetDomain = domain.toLowerCase();
  const domainTasks = tasks.filter((t) => t.domain === targetDomain);

  switch (filter) {
    case 'open':
      return domainTasks.filter((t) => !t.completed);
    case 'done':
      return domainTasks.filter((t) => t.completed);
    case 'all':
    default:
      return domainTasks;
  }
}

/**
 * Calculates total, open, and done statistics for a domain
 */
export function calculateTodoStats(tasks: TodoTask[], domain: string): TodoStats {
  const targetDomain = domain.toLowerCase();
  let total = 0;
  let open = 0;
  let done = 0;

  tasks.forEach((t) => {
    if (t.domain === targetDomain) {
      total++;
      if (t.completed) done++;
      else open++;
    }
  });

  return { total, open, done };
}
