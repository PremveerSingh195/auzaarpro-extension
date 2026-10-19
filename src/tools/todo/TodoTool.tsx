import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Pin,
  X,
  Plus,
  Check,
  CheckCheck,
  Trash2,
  Pencil,
  CheckSquare,
} from 'lucide-react';
import { TodoIcon } from './TodoIcon';
import { TodoTask, TodoFilter } from './types';
import {
  getCurrentDomain,
  loadTasksFromStorage,
  addTask,
  toggleTask,
  editTask,
  deleteTask,
  markAllTasksDone,
  clearCompletedTasks,
  filterTasks,
  calculateTodoStats,
} from './todoEngine';

interface TodoToolProps {
  onClose: () => void;
  onSwitchTool?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

export const TodoTool: React.FC<TodoToolProps> = ({
  onClose,
  isPinned = false,
  onTogglePin,
}) => {
  const [tasks, setTasks] = useState<TodoTask[]>([]);
  const [inputText, setInputText] = useState<string>('');
  const [filter, setFilter] = useState<TodoFilter>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState<string>('');
  const [hoveredTaskId, setHoveredTaskId] = useState<string | null>(null);
  const [isInputFocused, setIsInputFocused] = useState<boolean>(false);

  const domain = useMemo(() => getCurrentDomain(), []);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const editInputRef = useRef<HTMLInputElement | null>(null);

  // Load tasks on mount
  useEffect(() => {
    const loaded = loadTasksFromStorage();
    setTasks(loaded);
  }, []);

  // Focus edit input when editing begins
  useEffect(() => {
    if (editingId && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingId]);

  // Handle Add Task
  const handleAddTask = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed) return;

    const updated = addTask(tasks, domain, trimmed);
    setTasks(updated);
    setInputText('');
  };

  // Handle Toggle Task
  const handleToggle = (id: string) => {
    const updated = toggleTask(tasks, id);
    setTasks(updated);
  };

  // Handle Start Edit
  const handleStartEdit = (task: TodoTask) => {
    setEditingId(task.id);
    setEditingText(task.text);
  };

  // Handle Save Edit
  const handleSaveEdit = () => {
    if (editingId && editingText.trim()) {
      const updated = editTask(tasks, editingId, editingText);
      setTasks(updated);
    }
    setEditingId(null);
  };

  // Handle Cancel Edit
  const handleCancelEdit = () => {
    setEditingId(null);
  };

  // Handle Delete
  const handleDelete = (id: string) => {
    const updated = deleteTask(tasks, id);
    setTasks(updated);
  };

  // Handle Mark All Done
  const handleMarkAllDone = () => {
    const updated = markAllTasksDone(tasks, domain);
    setTasks(updated);
  };

  // Handle Clear Completed
  const handleClearCompleted = () => {
    const updated = clearCompletedTasks(tasks, domain);
    setTasks(updated);
  };

  // Statistics and Filtered Tasks
  const stats = useMemo(() => calculateTodoStats(tasks, domain), [tasks, domain]);
  const displayedTasks = useMemo(
    () => filterTasks(tasks, domain, filter),
    [tasks, domain, filter]
  );

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        maxHeight: '100%',
        background: '#141518',
        color: '#f8fafc',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        boxSizing: 'border-box',
        overflow: 'hidden',
      }}
    >
      {/* ================= 1. HEADER BAR ================= */}
      <div
        data-popup-header="true"
        style={{
          height: 48,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 14px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
          flexShrink: 0,
          background: '#141518',
        }}
      >
        {/* Left: Icon Badge + Tool Name */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <div
            style={{
              width: 26,
              height: 26,
              borderRadius: 7,
              background: '#1c1d22',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <TodoIcon size={16} stroke="#22c55e" />
          </div>
          <span
            style={{
              fontSize: 13,
              fontWeight: 600,
              color: '#f8fafc',
              letterSpacing: '-0.01em',
            }}
          >
            Todo
          </span>
        </div>

        {/* Right: Pin & Close Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {onTogglePin && (
            <button
              onClick={onTogglePin}
              title={isPinned ? 'Unpin' : 'Pin'}
              style={{
                background: isPinned ? 'rgba(34, 197, 94, 0.15)' : 'transparent',
                border: isPinned ? '1px solid rgba(34, 197, 94, 0.35)' : 'none',
                color: isPinned ? '#22c55e' : '#94a3b8',
                borderRadius: 6,
                width: 28,
                height: 28,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <Pin size={14} fill={isPinned ? 'currentColor' : 'none'} style={{ transform: isPinned ? 'rotate(45deg)' : 'none' }} />
            </button>
          )}

          <button
            onClick={onClose}
            title="Close"
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              borderRadius: 6,
              width: 28,
              height: 28,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = '#ffffff';
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = '#94a3b8';
              e.currentTarget.style.background = 'transparent';
            }}
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* ================= 2. MAIN SCROLLABLE CONTENT ================= */}
      <div
        style={{
          flex: 1,
          padding: '14px',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          boxSizing: 'border-box',
        }}
      >
        {/* TASK INPUT ROW */}
        <form
          onSubmit={handleAddTask}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <div style={{ flex: 1, position: 'relative' }}>
            <input
              ref={inputRef}
              type="text"
              placeholder="Add a task and press Enter..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onFocus={() => setIsInputFocused(true)}
              onBlur={() => setIsInputFocused(false)}
              style={{
                width: '100%',
                height: 36,
                background: '#1c1d22',
                border: isInputFocused
                  ? '1px solid #3b82f6'
                  : '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: 8,
                padding: '0 12px',
                fontSize: 12,
                color: '#f8fafc',
                outline: 'none',
                boxSizing: 'border-box',
                transition: 'border-color 0.15s ease',
              }}
            />
          </div>

          <button
            type="submit"
            disabled={!inputText.trim()}
            style={{
              height: 36,
              padding: '0 14px',
              borderRadius: 18,
              background: '#3f4148',
              border: 'none',
              color: '#f8fafc',
              fontSize: 12,
              fontWeight: 600,
              cursor: !inputText.trim() ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              flexShrink: 0,
              opacity: !inputText.trim() ? 0.6 : 1,
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => {
              if (inputText.trim()) {
                e.currentTarget.style.background = '#4e515a';
              }
            }}
            onMouseLeave={(e) => {
              if (inputText.trim()) {
                e.currentTarget.style.background = '#3f4148';
              }
            }}
          >
            <Plus size={14} strokeWidth={2.5} />
            <span>Add</span>
          </button>
        </form>

        {/* FILTERS & BATCH ACTIONS ROW */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          {/* Filter Pills (All, Open, Done) */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              background: '#1c1d22',
              borderRadius: 16,
              padding: '2px 3px',
              border: '1px solid rgba(255, 255, 255, 0.06)',
            }}
          >
            {/* All */}
            <button
              onClick={() => setFilter('all')}
              style={{
                padding: '3px 10px',
                borderRadius: 13,
                border: 'none',
                background: filter === 'all' ? '#2c2d33' : 'transparent',
                color: filter === 'all' ? '#ffffff' : '#94a3b8',
                fontSize: 11,
                fontWeight: filter === 'all' ? 600 : 500,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                transition: 'all 0.15s ease',
              }}
            >
              <span>All</span>
              <span
                style={{
                  fontSize: 10,
                  color: filter === 'all' ? '#cbd5e1' : '#64748b',
                  background: 'rgba(255, 255, 255, 0.08)',
                  padding: '1px 5px',
                  borderRadius: 8,
                }}
              >
                {stats.total}
              </span>
            </button>

            {/* Open */}
            <button
              onClick={() => setFilter('open')}
              style={{
                padding: '3px 10px',
                borderRadius: 13,
                border: 'none',
                background: filter === 'open' ? '#2c2d33' : 'transparent',
                color: filter === 'open' ? '#ffffff' : '#94a3b8',
                fontSize: 11,
                fontWeight: filter === 'open' ? 600 : 500,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                transition: 'all 0.15s ease',
              }}
            >
              <span>Open</span>
              <span
                style={{
                  fontSize: 10,
                  color: filter === 'open' ? '#cbd5e1' : '#64748b',
                  background: 'rgba(255, 255, 255, 0.08)',
                  padding: '1px 5px',
                  borderRadius: 8,
                }}
              >
                {stats.open}
              </span>
            </button>

            {/* Done */}
            <button
              onClick={() => setFilter('done')}
              style={{
                padding: '3px 10px',
                borderRadius: 13,
                border: 'none',
                background: filter === 'done' ? '#2c2d33' : 'transparent',
                color: filter === 'done' ? '#ffffff' : '#94a3b8',
                fontSize: 11,
                fontWeight: filter === 'done' ? 600 : 500,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                transition: 'all 0.15s ease',
              }}
            >
              <span>Done</span>
              <span
                style={{
                  fontSize: 10,
                  color: filter === 'done' ? '#cbd5e1' : '#64748b',
                  background: 'rgba(255, 255, 255, 0.08)',
                  padding: '1px 5px',
                  borderRadius: 8,
                }}
              >
                {stats.done}
              </span>
            </button>
          </div>

          {/* Batch Actions: Mark All Done & Clear Completed */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {/* Mark All Done */}
            <button
              onClick={handleMarkAllDone}
              disabled={stats.open === 0}
              title="Mark all as done"
              style={{
                width: 28,
                height: 28,
                borderRadius: '50%',
                background: '#1c1d22',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                color: stats.open > 0 ? '#94a3b8' : '#475569',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: stats.open > 0 ? 'pointer' : 'not-allowed',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                if (stats.open > 0) {
                  e.currentTarget.style.color = '#22c55e';
                  e.currentTarget.style.background = '#2c2d33';
                }
              }}
              onMouseLeave={(e) => {
                if (stats.open > 0) {
                  e.currentTarget.style.color = '#94a3b8';
                  e.currentTarget.style.background = '#1c1d22';
                }
              }}
            >
              <CheckCheck size={13} />
            </button>

            {/* Clear Completed */}
            <button
              onClick={handleClearCompleted}
              disabled={stats.done === 0}
              title="Clear completed tasks"
              style={{
                width: 28,
                height: 28,
                borderRadius: '50%',
                background: '#1c1d22',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                color: stats.done > 0 ? '#94a3b8' : '#475569',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: stats.done > 0 ? 'pointer' : 'not-allowed',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                if (stats.done > 0) {
                  e.currentTarget.style.color = '#ef4444';
                  e.currentTarget.style.background = '#2c2d33';
                }
              }}
              onMouseLeave={(e) => {
                if (stats.done > 0) {
                  e.currentTarget.style.color = '#94a3b8';
                  e.currentTarget.style.background = '#1c1d22';
                }
              }}
            >
              <Trash2 size={13} />
            </button>
          </div>
        </div>

        {/* ================= 3. DOMAIN TASKS CONTAINER ================= */}
        <div
          style={{
            background: '#18191d',
            borderRadius: 12,
            border: '1px solid rgba(255, 255, 255, 0.05)',
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            minHeight: 180,
          }}
        >
          {/* Domain Hostname Header */}
          <div
            style={{
              fontSize: 12,
              fontFamily: "'JetBrains Mono', monospace",
              color: '#f8fafc',
              marginBottom: 4,
              userSelect: 'none',
            }}
          >
            {domain}
          </div>

          {/* Tasks List or Empty State */}
          {displayedTasks.length === 0 ? (
            /* EMPTY STATE matching Screenshot 2 */
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '36px 12px',
                gap: 8,
              }}
            >
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  border: '1.5px solid #475569',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#64748b',
                }}
              >
                <Check size={16} strokeWidth={2.5} />
              </div>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#f8fafc',
                  marginTop: 2,
                }}
              >
                No tasks yet
              </div>
            </div>
          ) : (
            /* TASKS LIST matching Screenshot 3 */
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {displayedTasks.map((task) => {
                const isEditing = editingId === task.id;

                return (
                  <div
                    key={task.id}
                    onMouseEnter={() => setHoveredTaskId(task.id)}
                    onMouseLeave={() => setHoveredTaskId(null)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      background: '#24252a',
                      borderRadius: 8,
                      padding: '8px 10px',
                      position: 'relative',
                      gap: 8,
                      transition: 'background 0.15s ease',
                    }}
                  >
                    {/* Left: Proper Checkbox + Task Text */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        minWidth: 0,
                        flex: 1,
                      }}
                    >
                      {/* Proper Checkbox: Square/rounded with checkmark (never an X) */}
                      <button
                        type="button"
                        onClick={() => handleToggle(task.id)}
                        title={task.completed ? 'Mark incomplete' : 'Mark complete'}
                        style={{
                          width: 17,
                          height: 17,
                          borderRadius: 4,
                          background: task.completed ? '#22c55e' : 'transparent',
                          border: task.completed
                            ? '1.5px solid #22c55e'
                            : '1.5px solid #64748b',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          padding: 0,
                          flexShrink: 0,
                          transition: 'all 0.15s ease',
                        }}
                      >
                        {task.completed && (
                          <Check size={11} strokeWidth={2.8} color="#ffffff" />
                        )}
                      </button>

                      {/* Text or Inline Edit */}
                      {isEditing ? (
                        <input
                          ref={editInputRef}
                          type="text"
                          value={editingText}
                          onChange={(e) => setEditingText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSaveEdit();
                            if (e.key === 'Escape') handleCancelEdit();
                          }}
                          onBlur={handleSaveEdit}
                          style={{
                            flex: 1,
                            background: '#1c1d22',
                            border: '1px solid #3b82f6',
                            borderRadius: 4,
                            padding: '2px 6px',
                            fontSize: 12,
                            color: '#f8fafc',
                            outline: 'none',
                          }}
                        />
                      ) : (
                        <span
                          onDoubleClick={() => handleStartEdit(task)}
                          title="Double-click to edit"
                          style={{
                            fontSize: 12,
                            color: task.completed ? '#64748b' : '#f8fafc',
                            textDecoration: task.completed ? 'line-through' : 'none',
                            wordBreak: 'break-word',
                            cursor: 'default',
                            flex: 1,
                            lineHeight: 1.4,
                          }}
                        >
                          {task.text}
                        </span>
                      )}
                    </div>

                    {/* Right: Edit & Delete Action Buttons */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                        flexShrink: 0,
                      }}
                    >
                      {/* Edit Button */}
                      <button
                        onClick={() => handleStartEdit(task)}
                        title="Edit task"
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: 4,
                          background: 'transparent',
                          border: 'none',
                          color: '#94a3b8',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.color = '#ffffff';
                          e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.color = '#94a3b8';
                          e.currentTarget.style.background = 'transparent';
                        }}
                      >
                        <Pencil size={12} />
                      </button>

                      {/* Delete Button */}
                      <button
                        onClick={() => handleDelete(task.id)}
                        title="Delete task"
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: 4,
                          background: 'transparent',
                          border: 'none',
                          color: '#94a3b8',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.color = '#ef4444';
                          e.currentTarget.style.background = 'rgba(239, 68, 68, 0.12)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.color = '#94a3b8';
                          e.currentTarget.style.background = 'transparent';
                        }}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>

                    {/* Double-click tooltip matching Screenshot 3 */}
                    {hoveredTaskId === task.id && !isEditing && (
                      <div
                        style={{
                          position: 'absolute',
                          top: 'calc(100% + 4px)',
                          left: '50%',
                          transform: 'translateX(-50%)',
                          background: '#1c1d22',
                          border: '1px solid rgba(255, 255, 255, 0.12)',
                          color: '#f8fafc',
                          fontSize: 11,
                          fontWeight: 500,
                          padding: '3px 8px',
                          borderRadius: 6,
                          boxShadow: '0 6px 20px rgba(0,0,0,0.5)',
                          pointerEvents: 'none',
                          zIndex: 20,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        Double-click to edit
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
