import { create } from 'zustand';

interface SearchResult {
    file_path: string;
    line_number: number;
    line_content: string;
}

interface ReplaceResult {
    file_path: string;
    replacements_count: number;
}

interface UIState {
    isCharacterPanelOpen: boolean;
    openCharacterPanel: () => void;
    closeCharacterPanel: () => void;
    isColumnEditorOpen: boolean;
    openColumnEditor: () => void;
    closeColumnEditor: () => void;
    isClipboardHistoryOpen: boolean;
    openClipboardHistory: () => void;
    closeClipboardHistory: () => void;
    // Find Dialog (Notepad++ style)
    isFindDialogOpen: boolean;
    findDialogTab: 'find' | 'replace' | 'findInFiles' | 'findInProjects' | 'mark';
    openFindDialog: (tab?: 'find' | 'replace' | 'findInFiles' | 'findInProjects' | 'mark') => void;
    closeFindDialog: () => void;
    // Find in Files
    isFindInFilesOpen: boolean;
    openFindInFiles: () => void;
    closeFindInFiles: () => void;
    searchResults: SearchResult[];
    currentResultIndex: number;
    isSearchResultsOpen: boolean;
    openSearchResults: () => void;
    closeSearchResults: () => void;
    performFindInFiles: (directory: string, query: string, matchCase: boolean, wholeWord: boolean) => Promise<void>;
    setSearchResults: (results: SearchResult[]) => void;
    goToNextResult: () => SearchResult | null;
    goToPreviousResult: () => SearchResult | null;
    setCurrentResultIndex: (index: number) => void;
    // Replace in Files
    isReplaceInFilesOpen: boolean;
    openReplaceInFiles: () => void;
    closeReplaceInFiles: () => void;
    performReplaceInFiles: (directory: string, findQuery: string, replaceWith: string, matchCase: boolean, wholeWord: boolean) => Promise<ReplaceResult[]>;
    // Sidebar/Explorer
    isSidebarPinned: boolean;
    isSidebarHovered: boolean;
    toggleSidebarPin: () => void;
    setSidebarHovered: (hovered: boolean) => void;
}

export const useUIStore = create<UIState>((set, get) => ({
    isCharacterPanelOpen: false,
    openCharacterPanel: () => set({ isCharacterPanelOpen: true }),
    closeCharacterPanel: () => set({ isCharacterPanelOpen: false }),
    isColumnEditorOpen: false,
    openColumnEditor: () => set({ isColumnEditorOpen: true }),
    closeColumnEditor: () => set({ isColumnEditorOpen: false }),
    isClipboardHistoryOpen: false,
    openClipboardHistory: () => set({ isClipboardHistoryOpen: true }),
    closeClipboardHistory: () => set({ isClipboardHistoryOpen: false }),

    // Find Dialog (Notepad++ style)
    isFindDialogOpen: false,
    findDialogTab: 'find',
    openFindDialog: (tab = 'find') => set({ isFindDialogOpen: true, findDialogTab: tab }),
    closeFindDialog: () => set({ isFindDialogOpen: false }),

    // Find in Files
    isFindInFilesOpen: false,
    openFindInFiles: () => set({ isFindInFilesOpen: true }),
    closeFindInFiles: () => set({ isFindInFilesOpen: false }),
    searchResults: [],
    currentResultIndex: -1,
    isSearchResultsOpen: false,
    openSearchResults: () => set({ isSearchResultsOpen: true }),
    closeSearchResults: () => set({ isSearchResultsOpen: false }),
    performFindInFiles: async (directory, query, matchCase, wholeWord) => {
        try {
            // @ts-ignore - Rust command
            const results = await window.__TAURI_INTERNALS__.invoke('search_in_files', { directory, query, matchCase, wholeWord });
            set({ searchResults: results as SearchResult[], isSearchResultsOpen: true, currentResultIndex: results.length > 0 ? 0 : -1 });
        } catch (e) {
            console.error(e);
            throw e;
        }
    },
    setSearchResults: (results) => set({ searchResults: results, isSearchResultsOpen: true, currentResultIndex: results.length > 0 ? 0 : -1 }),
    goToNextResult: () => {
        const { searchResults, currentResultIndex } = get();
        if (searchResults.length === 0) return null;
        const nextIndex = currentResultIndex < searchResults.length - 1 ? currentResultIndex + 1 : 0;
        set({ currentResultIndex: nextIndex, isSearchResultsOpen: true });
        return searchResults[nextIndex];
    },
    goToPreviousResult: () => {
        const { searchResults, currentResultIndex } = get();
        if (searchResults.length === 0) return null;
        const prevIndex = currentResultIndex > 0 ? currentResultIndex - 1 : searchResults.length - 1;
        set({ currentResultIndex: prevIndex, isSearchResultsOpen: true });
        return searchResults[prevIndex];
    },
    setCurrentResultIndex: (index) => set({ currentResultIndex: index }),

    // Replace in Files
    isReplaceInFilesOpen: false,
    openReplaceInFiles: () => set({ isReplaceInFilesOpen: true }),
    closeReplaceInFiles: () => set({ isReplaceInFilesOpen: false }),
    performReplaceInFiles: async (directory, findQuery, replaceWith, matchCase, wholeWord) => {
        try {
            // @ts-ignore - Rust command
            const results = await window.__TAURI_INTERNALS__.invoke('replace_in_files', {
                directory,
                findQuery,
                replaceWith,
                matchCase,
                wholeWord
            });
            return results as ReplaceResult[];
        } catch (e) {
            console.error(e);
            throw e;
        }
    },

    // Sidebar/Explorer
    isSidebarPinned: true, // Start pinned by default
    isSidebarHovered: false,
    toggleSidebarPin: () => set((state) => ({ isSidebarPinned: !state.isSidebarPinned })),
    setSidebarHovered: (hovered) => set({ isSidebarHovered: hovered })
}));
