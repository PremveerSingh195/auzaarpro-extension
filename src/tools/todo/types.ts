/**
 * To-Do List Types & Interfaces
 */

export type TodoFilter = 'all' | 'open' | 'done';

export interface TodoTask {
  id: string;
  domain: string;
  text: string;
  completed: boolean;
  createdAt: number;
  updatedAt?: number;
}

export interface TodoStats {
  total: number;
  open: number;
  done: number;
}
