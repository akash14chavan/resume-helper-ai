import { ResumeAnalysis } from '../types';

const STORAGE_KEY = 'resume_ai_memory_bank';

export const saveAnalysis = (analysis: ResumeAnalysis): void => {
  try {
    const existing = getHistory();
    const updated = [analysis, ...existing].slice(0, 50); // Keep last 50
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (e) {
    console.error("Failed to save to memory bank", e);
  }
};

export const getHistory = (): ResumeAnalysis[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error("Failed to read from memory bank", e);
    return [];
  }
};

export const clearHistory = (): void => {
  localStorage.removeItem(STORAGE_KEY);
};