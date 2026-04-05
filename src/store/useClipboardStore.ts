import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface ClipboardItem {
    id: string;
    text: string;
    timestamp: number;
}

interface ClipboardStore {
    history: ClipboardItem[];
    addToHistory: (text: string) => void;
    clearHistory: () => void;
    removeItem: (id: string) => void;
}

export const useClipboardStore = create<ClipboardStore>()(
    persist(
        (set) => ({
            history: [],
            addToHistory: (text) => set((state) => {
                // Remove if exists to move to top
                const filtered = state.history.filter(item => item.text !== text);
                const newItem = {
                    id: crypto.randomUUID(),
                    text,
                    timestamp: Date.now()
                };
                // Keep max 25 items
                return { history: [newItem, ...filtered].slice(0, 25) };
            }),
            clearHistory: () => set({ history: [] }),
            removeItem: (id) => set((state) => ({
                history: state.history.filter(item => item.id !== id)
            })),
        }),
        {
            name: 'notepad-clone-clipboard',
        }
    )
);
