import { useEffect, useCallback } from 'react';
import { useFileStore } from '../store/useFileStore';
import { useUIStore } from '../store/useUIStore';
import { useEditorStore } from '../store/useEditorStore';
import { openFile, saveFileForId, saveFileAs } from '../utils/fileSystem';

export const useKeyboardShortcuts = () => {
    const { files, activeFileId, addFile, removeFile, closeAllFiles, setActiveFile, openFileByPath } = useFileStore();
    const { goToNextResult, goToPreviousResult, openSearchResults, openFindDialog } = useUIStore();
    const { editorInstance, toggleBookmark, getNextBookmark, getPreviousBookmark, cursorPosition } = useEditorStore();

    const handleNew = useCallback(() => {
        addFile({
            id: Date.now().toString(),
            name: 'new 1',
            content: '',
            language: 'plaintext',
            isDirty: true
        });
    }, [addFile]);

    const handleSaveAll = useCallback(async () => {
        for (const f of files) {
            if (f.isDirty) {
                await saveFileForId(f.id);
            }
        }
    }, [files]);

    const handleSwitchTab = useCallback((direction: 'next' | 'prev') => {
        if (files.length <= 1 || !activeFileId) return;
        const currentIndex = files.findIndex(f => f.id === activeFileId);
        let newIndex: number;
        if (direction === 'next') {
            newIndex = (currentIndex + 1) % files.length;
        } else {
            newIndex = (currentIndex - 1 + files.length) % files.length;
        }
        setActiveFile(files[newIndex].id);
    }, [files, activeFileId, setActiveFile]);

    const handleNavigateSearchResult = useCallback(async (direction: 'next' | 'prev') => {
        const result = direction === 'next' ? goToNextResult() : goToPreviousResult();
        if (result) {
            await openFileByPath(result.file_path, result.line_number);
            setTimeout(() => {
                if (editorInstance) {
                    editorInstance.revealLineInCenter(result.line_number);
                    editorInstance.setPosition({ lineNumber: result.line_number, column: 1 });
                    editorInstance.focus();
                }
            }, 100);
        }
    }, [goToNextResult, goToPreviousResult, openFileByPath, editorInstance]);

    const handleBookmarkNavigation = useCallback((direction: 'next' | 'prev') => {
        if (!activeFileId || !editorInstance) return;
        const bookmark = direction === 'next'
            ? getNextBookmark(activeFileId, cursorPosition.lineNumber)
            : getPreviousBookmark(activeFileId, cursorPosition.lineNumber);
        if (bookmark) {
            editorInstance.revealLineInCenter(bookmark.lineNumber);
            editorInstance.setPosition({ lineNumber: bookmark.lineNumber, column: 1 });
            editorInstance.focus();
        }
    }, [activeFileId, editorInstance, getNextBookmark, getPreviousBookmark, cursorPosition.lineNumber]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            const ctrl = e.ctrlKey || e.metaKey;
            const shift = e.shiftKey;
            const alt = e.altKey;
            const key = e.key.toLowerCase();

            // F2 - Bookmark shortcuts
            if (e.key === 'F2' && !alt) {
                console.log('[Bookmark Debug] F2 pressed, ctrl:', ctrl, 'shift:', shift, 'activeFileId:', activeFileId, 'line:', cursorPosition.lineNumber);
                e.preventDefault();
                e.stopPropagation();
                if (ctrl) {
                    // Ctrl+F2 - Toggle bookmark
                    console.log('[Bookmark Debug] Toggling bookmark');
                    if (activeFileId) {
                        toggleBookmark(activeFileId, cursorPosition.lineNumber);
                    }
                } else if (shift) {
                    // Shift+F2 - Previous bookmark
                    console.log('[Bookmark Debug] Previous bookmark');
                    handleBookmarkNavigation('prev');
                } else {
                    // F2 - Next bookmark
                    console.log('[Bookmark Debug] Next bookmark');
                    handleBookmarkNavigation('next');
                }
                return;
            }

            // F-key shortcuts (no modifiers needed)
            if (e.key === 'F4' && !ctrl && !alt) {
                e.preventDefault();
                if (shift) {
                    handleNavigateSearchResult('prev');
                } else {
                    handleNavigateSearchResult('next');
                }
                return;
            }

            if (e.key === 'F7' && !ctrl && !alt && !shift) {
                e.preventDefault();
                openSearchResults();
                return;
            }

            // Prevent default for our custom shortcuts
            if (ctrl) {
                switch (key) {
                    case 'n': // New file
                        e.preventDefault();
                        handleNew();
                        break;
                    case 'o': // Open file
                        e.preventDefault();
                        openFile();
                        break;
                    case 's': // Save / Save All
                        e.preventDefault();
                        if (shift) {
                            handleSaveAll();
                        } else if (alt && activeFileId) {
                            saveFileAs(activeFileId);
                        } else if (activeFileId) {
                            saveFileForId(activeFileId);
                        }
                        break;
                    case 'w': // Close / Close All
                        e.preventDefault();
                        if (shift) {
                            closeAllFiles();
                        } else if (activeFileId) {
                            removeFile(activeFileId);
                        }
                        break;
                    case 'tab': // Switch tabs
                        e.preventDefault();
                        handleSwitchTab(shift ? 'prev' : 'next');
                        break;
                    case 'pagedown': // Switch to next tab
                        e.preventDefault();
                        handleSwitchTab('next');
                        break;
                    case 'pageup': // Switch to previous tab
                        e.preventDefault();
                        handleSwitchTab('prev');
                        break;
                    case 'f': // Find - Open custom Find dialog
                        e.preventDefault();
                        e.stopPropagation();
                        openFindDialog('find');
                        break;
                    case 'h': // Replace - Open custom Replace dialog
                        e.preventDefault();
                        e.stopPropagation();
                        openFindDialog('replace');
                        break;
                    case 'p': // Print
                        e.preventDefault();
                        window.print();
                        break;
                    // Edit Menu Shortcuts
                    case 'd': // Duplicate Line
                        // Ctrl+D is standard "Add Selection to Next Find Match" in VSCode/Monaco
                        // Notepad++ uses Ctrl+D for Duplicate Line.
                        // We need to decide policy. User asked for Notepad++ parity.
                        // Implemented: Override Ctrl+D for Duplicate Line if we strictly want NP++ behavior.
                        // However, Monaco's default Ctrl+D is very useful.
                        // Let's stick to NP++ map: Ctrl+D = Duplicate Line.
                        // But wait, Monaco handles its own shortcuts when focused.
                        // These global listeners only catch events if Monaco doesn't swallow them first?
                        // Or if we preventDefault, we steal them.
                        if (!shift && !alt) {
                            // Let's rely on Monaco's internal keybindings for editor actions where possible
                            // but we need to configure them IN Monaco.
                            // This hook is for app-level shortcuts.
                            // See EditorArea.tsx for Monaco-specific bindings.
                            // We should probably NOT put editor-specific shortcuts here if they require editor context.
                        }
                        break;
                }
            }
        };

        // Use capture phase to intercept F-key events before Monaco Editor handles them
        window.addEventListener('keydown', handleKeyDown, true);
        return () => window.removeEventListener('keydown', handleKeyDown, true);
    }, [activeFileId, handleNew, handleSaveAll, handleSwitchTab, closeAllFiles, removeFile, handleNavigateSearchResult, openSearchResults, handleBookmarkNavigation, toggleBookmark, cursorPosition.lineNumber, openFindDialog]);

    return null;
};
