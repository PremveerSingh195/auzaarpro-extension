import assert from 'assert';
import {
  addTask,
  toggleTask,
  editTask,
  deleteTask,
  markAllTasksDone,
  clearCompletedTasks,
  filterTasks,
  calculateTodoStats,
} from './src/tools/todo/todoEngine.ts';
import { TOOLBOX_TOOLS } from './src/tools/registry.ts';

console.log('🧪 Starting Todo Tool Unit Tests...\n');

let totalTests = 0;
let passedTests = 0;

function runTest(suiteName, testName, fn) {
  totalTests++;
  try {
    fn();
    console.log(`  ✓ ${testName}`);
    passedTests++;
  } catch (err) {
    console.error(`  ❌ FAIL: ${suiteName} -> ${testName}`);
    console.error(err);
    process.exit(1);
  }
}

// Mock localStorage for Node test runner
const storageMap = new Map();
global.localStorage = {
  getItem: (key) => storageMap.get(key) || null,
  setItem: (key, val) => storageMap.set(key, val),
  removeItem: (key) => storageMap.delete(key),
  clear: () => storageMap.clear(),
};

// ========================================================
// 1. Tool Registry Verification
// ========================================================
console.log('--- 1. Registry & Tool Metadata ---');

runTest('Registry', 'todo is registered in TOOLBOX_TOOLS with correct metadata', () => {
  const tool = TOOLBOX_TOOLS.find((t) => t.id === 'todo');
  assert.ok(tool, 'todo tool must exist in registry');
  assert.strictEqual(tool.name, 'Todo');
  assert.strictEqual(tool.category, 'Productivity');
  assert.strictEqual(tool.shortcut, '⌥⇧U');
  assert.strictEqual(tool.accentColor, '#22c55e');
  assert.strictEqual(tool.description, 'Per-site task list · open / done filter');
});

// ========================================================
// 2. Task Creation & Storage
// ========================================================
console.log('--- 2. Task Creation & Storage ---');

runTest('Add Task', 'addTask creates new task with domain, text, and completed: false', () => {
  let tasks = [];
  tasks = addTask(tasks, 'chatgpt.com', 'prompt fix');

  assert.strictEqual(tasks.length, 1);
  assert.strictEqual(tasks[0].domain, 'chatgpt.com');
  assert.strictEqual(tasks[0].text, 'prompt fix');
  assert.strictEqual(tasks[0].completed, false);
  assert.ok(tasks[0].id.startsWith('task-'));
  assert.ok(tasks[0].createdAt > 0);
});

runTest('Add Task', 'addTask ignores empty or whitespace-only tasks', () => {
  let tasks = [];
  tasks = addTask(tasks, 'chatgpt.com', '   ');
  assert.strictEqual(tasks.length, 0);
});

// ========================================================
// 3. Toggle & Edit Tasks
// ========================================================
console.log('--- 3. Toggle & Edit Tasks ---');

runTest('Toggle Task', 'toggleTask toggles completion status between false and true', () => {
  let tasks = [
    { id: '1', domain: 'chatgpt.com', text: 'Task 1', completed: false, createdAt: Date.now() },
  ];

  tasks = toggleTask(tasks, '1');
  assert.strictEqual(tasks[0].completed, true);
  assert.ok(tasks[0].updatedAt);

  tasks = toggleTask(tasks, '1');
  assert.strictEqual(tasks[0].completed, false);
});

runTest('Edit Task', 'editTask updates task text accurately and rejects blank string', () => {
  let tasks = [
    { id: '1', domain: 'chatgpt.com', text: 'Initial', completed: false, createdAt: Date.now() },
  ];

  tasks = editTask(tasks, '1', 'Updated Text');
  assert.strictEqual(tasks[0].text, 'Updated Text');

  // Blank edit should not erase original text
  tasks = editTask(tasks, '1', '   ');
  assert.strictEqual(tasks[0].text, 'Updated Text');
});

// ========================================================
// 4. Delete & Batch Operations
// ========================================================
console.log('--- 4. Delete & Batch Operations ---');

runTest('Delete Task', 'deleteTask removes specified task from list', () => {
  let tasks = [
    { id: '1', domain: 'chatgpt.com', text: 'Task 1', completed: false, createdAt: 1 },
    { id: '2', domain: 'chatgpt.com', text: 'Task 2', completed: false, createdAt: 2 },
  ];

  tasks = deleteTask(tasks, '1');
  assert.strictEqual(tasks.length, 1);
  assert.strictEqual(tasks[0].id, '2');
});

runTest('Mark All Done', 'markAllTasksDone marks all tasks for the current domain as completed', () => {
  let tasks = [
    { id: '1', domain: 'chatgpt.com', text: 'Task 1', completed: false, createdAt: 1 },
    { id: '2', domain: 'chatgpt.com', text: 'Task 2', completed: false, createdAt: 2 },
    { id: '3', domain: 'github.com', text: 'Other domain task', completed: false, createdAt: 3 },
  ];

  tasks = markAllTasksDone(tasks, 'chatgpt.com');
  assert.strictEqual(tasks.find((t) => t.id === '1').completed, true);
  assert.strictEqual(tasks.find((t) => t.id === '2').completed, true);
  // Other domain should remain unchanged
  assert.strictEqual(tasks.find((t) => t.id === '3').completed, false);
});

runTest('Clear Completed', 'clearCompletedTasks clears only completed tasks for the current domain', () => {
  let tasks = [
    { id: '1', domain: 'chatgpt.com', text: 'Done Task', completed: true, createdAt: 1 },
    { id: '2', domain: 'chatgpt.com', text: 'Open Task', completed: false, createdAt: 2 },
    { id: '3', domain: 'github.com', text: 'Other Done', completed: true, createdAt: 3 },
  ];

  tasks = clearCompletedTasks(tasks, 'chatgpt.com');
  assert.strictEqual(tasks.length, 2);
  assert.ok(!tasks.some((t) => t.id === '1'), 'Completed task for chatgpt.com should be removed');
  assert.ok(tasks.some((t) => t.id === '2'), 'Open task for chatgpt.com should remain');
  assert.ok(tasks.some((t) => t.id === '3'), 'Other domain task should remain');
});

// ========================================================
// 5. Filtering & Statistics
// ========================================================
console.log('--- 5. Filtering & Statistics ---');

runTest('Filtering', 'filterTasks correctly filters by all, open, and done', () => {
  const sample = [
    { id: '1', domain: 'chatgpt.com', text: 'Task A', completed: false, createdAt: 1 },
    { id: '2', domain: 'chatgpt.com', text: 'Task B', completed: true, createdAt: 2 },
    { id: '3', domain: 'other.com', text: 'Task C', completed: false, createdAt: 3 },
  ];

  const all = filterTasks(sample, 'chatgpt.com', 'all');
  assert.strictEqual(all.length, 2);

  const open = filterTasks(sample, 'chatgpt.com', 'open');
  assert.strictEqual(open.length, 1);
  assert.strictEqual(open[0].id, '1');

  const done = filterTasks(sample, 'chatgpt.com', 'done');
  assert.strictEqual(done.length, 1);
  assert.strictEqual(done[0].id, '2');
});

runTest('Statistics', 'calculateTodoStats returns accurate total, open, and done counts', () => {
  const sample = [
    { id: '1', domain: 'chatgpt.com', text: '1', completed: false, createdAt: 1 },
    { id: '2', domain: 'chatgpt.com', text: '2', completed: true, createdAt: 2 },
    { id: '3', domain: 'chatgpt.com', text: '3', completed: false, createdAt: 3 },
  ];

  const stats = calculateTodoStats(sample, 'chatgpt.com');
  assert.strictEqual(stats.total, 3);
  assert.strictEqual(stats.open, 2);
  assert.strictEqual(stats.done, 1);
});

console.log(`\n🎉 All ${passedTests} tests passed successfully! (${totalTests} total)\n`);
