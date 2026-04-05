import { create } from 'zustand';
import type { editor } from 'monaco-editor';
import { getGlobalEditor } from '../components/EditorArea';

interface Bookmark {
    fileId: string;
    lineNumber: number;
}

interface SelectionInfo {
    chars: number;
    lines: number;
}

interface EditorStore {
    editorInstance: editor.IStandaloneCodeEditor | null;
    setEditorInstance: (instance: editor.IStandaloneCodeEditor | null) => void;
    cursorPosition: { lineNumber: number; column: number };
    setCursorPosition: (pos: { lineNumber: number; column: number }) => void;
    cursorOffset: number;
    setCursorOffset: (offset: number) => void;
    selectionInfo: SelectionInfo | null;
    setSelectionInfo: (info: SelectionInfo | null) => void;
    // Bookmarks
    bookmarks: Bookmark[];
    bookmarkDecorations: string[];
    toggleBookmark: (fileId: string, lineNumber: number) => void;
    getNextBookmark: (fileId: string, currentLine: number) => Bookmark | null;
    getPreviousBookmark: (fileId: string, currentLine: number) => Bookmark | null;
    clearAllBookmarks: (fileId?: string) => void;
    getBookmarksForFile: (fileId: string) => number[];
    updateBookmarkDecorations: (fileId: string) => void;
    copyBookmarkedLines: (fileId: string) => string;
    cutBookmarkedLines: (fileId: string) => string;
}

export const useEditorStore = create<EditorStore>((set, get) => ({
    editorInstance: null,
    setEditorInstance: (instance) => {
        console.log('[Editor Debug] setEditorInstance called, instance:', !!instance);
        set({ editorInstance: instance });
    },
    cursorPosition: { lineNumber: 1, column: 1 },
    setCursorPosition: (pos) => set({ cursorPosition: pos }),
    cursorOffset: 0,
    setCursorOffset: (offset) => set({ cursorOffset: offset }),
    selectionInfo: null,
    setSelectionInfo: (info) => set({ selectionInfo: info }),

    // Bookmarks
    bookmarks: [],
    bookmarkDecorations: [],

    toggleBookmark: (fileId, lineNumber) => {
        const { bookmarks } = get();
        const existingIndex = bookmarks.findIndex(
            b => b.fileId === fileId && b.lineNumber === lineNumber
        );

        let newBookmarks: Bookmark[];
        if (existingIndex >= 0) {
            // Remove bookmark
            newBookmarks = bookmarks.filter((_, i) => i !== existingIndex);
        } else {
            // Add bookmark
            newBookmarks = [...bookmarks, { fileId, lineNumber }];
        }

        set({ bookmarks: newBookmarks });
        get().updateBookmarkDecorations(fileId);
    },

    getNextBookmark: (fileId, currentLine) => {
        const { bookmarks } = get();
        const fileBookmarks = bookmarks
            .filter(b => b.fileId === fileId)
            .sort((a, b) => a.lineNumber - b.lineNumber);

        if (fileBookmarks.length === 0) return null;

        // Find next bookmark after current line
        const next = fileBookmarks.find(b => b.lineNumber > currentLine);
        // If none found, wrap to first
        return next || fileBookmarks[0];
    },

    getPreviousBookmark: (fileId, currentLine) => {
        const { bookmarks } = get();
        const fileBookmarks = bookmarks
            .filter(b => b.fileId === fileId)
            .sort((a, b) => b.lineNumber - a.lineNumber); // Descending

        if (fileBookmarks.length === 0) return null;

        // Find previous bookmark before current line
        const prev = fileBookmarks.find(b => b.lineNumber < currentLine);
        // If none found, wrap to last
        return prev || fileBookmarks[0];
    },

    clearAllBookmarks: (fileId) => {
        const { bookmarks, editorInstance, bookmarkDecorations } = get();

        let newBookmarks: Bookmark[];
        if (fileId) {
            newBookmarks = bookmarks.filter(b => b.fileId !== fileId);
        } else {
            newBookmarks = [];
        }

        // Clear decorations
        if (editorInstance) {
            editorInstance.deltaDecorations(bookmarkDecorations, []);
        }

        set({ bookmarks: newBookmarks, bookmarkDecorations: [] });
    },

    getBookmarksForFile: (fileId) => {
        const { bookmarks } = get();
        return bookmarks
            .filter(b => b.fileId === fileId)
            .map(b => b.lineNumber)
            .sort((a, b) => a - b);
    },

    updateBookmarkDecorations: (fileId) => {
        const { bookmarkDecorations, getBookmarksForFile } = get();
        // Use global editor as fallback
        const editorInstance = get().editorInstance || getGlobalEditor();
        console.log('[Bookmark Debug] updateBookmarkDecorations called, editorInstance:', !!editorInstance);
        if (!editorInstance) return;

        const lines = getBookmarksForFile(fileId);
        console.log('[Bookmark Debug] Lines to decorate:', lines);

        const decorationOptions = lines.map(lineNumber => ({
            range: {
                startLineNumber: lineNumber,
                startColumn: 1,
                endLineNumber: lineNumber,
                endColumn: 1
            },
            options: {
                isWholeLine: true,
                linesDecorationsClassName: 'bookmark-decoration',
                marginClassName: 'bookmark-margin'
            }
        }));

        console.log('[Bookmark Debug] Decoration options:', decorationOptions);

        const newDecorations = editorInstance.deltaDecorations(
            bookmarkDecorations,
            decorationOptions
        );

        console.log('[Bookmark Debug] New decorations IDs:', newDecorations);

        set({ bookmarkDecorations: newDecorations });
    },

    copyBookmarkedLines: (fileId) => {
        const { getBookmarksForFile } = get();
        const editorInstance = get().editorInstance || getGlobalEditor();
        if (!editorInstance) return '';

        const model = editorInstance.getModel();
        if (!model) return '';

        const lines = getBookmarksForFile(fileId);
        if (lines.length === 0) return '';

        const content = lines
            .map(lineNum => model.getLineContent(lineNum))
            .join('\n');

        // Copy to clipboard
        navigator.clipboard.writeText(content);
        return content;
    },

    cutBookmarkedLines: (fileId) => {
        const { getBookmarksForFile, clearAllBookmarks, updateBookmarkDecorations } = get();
        const editorInstance = get().editorInstance || getGlobalEditor();
        if (!editorInstance) return '';

        const model = editorInstance.getModel();
        if (!model) return '';

        const lines = getBookmarksForFile(fileId);
        if (lines.length === 0) return '';

        // Get content first
        const content = lines
            .map(lineNum => model.getLineContent(lineNum))
            .join('\n');

        // Copy to clipboard
        navigator.clipboard.writeText(content);

        // Delete lines in reverse order (to preserve line numbers)
        const sortedLines = [...lines].sort((a, b) => b - a);

        editorInstance.executeEdits('cutBookmarkedLines', sortedLines.map(lineNum => ({
            range: {
                startLineNumber: lineNum,
                startColumn: 1,
                endLineNumber: lineNum + 1,
                endColumn: 1
            },
            text: ''
        })));

        // Clear bookmarks for this file
        clearAllBookmarks(fileId);
        updateBookmarkDecorations(fileId);

        return content;
    }
}));
