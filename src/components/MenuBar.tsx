import { useState, useRef, useEffect } from 'react';
import { openFile, saveFileForId, saveFileAs, reloadFromDisk, openContainingFolder, renameFileOnDisk, saveSession, loadSession, openInDefaultViewer, openFolderAsWorkspace } from '../utils/fileSystem';
import { useFileStore } from '../store/useFileStore';
import { useEditorStore } from '../store/useEditorStore';
import { useUIStore } from '../store/useUIStore';
import {
    FileUp, FilePlus, Save, FolderOpen, ArrowDownAZ, Scissors, Search, Replace,
    Printer, Copy, Scissors as Cut, Clipboard, Undo, Redo, ZoomIn, ZoomOut,
    X, Play, ChevronRight
} from 'lucide-react';

export const MenuBar = () => {
    return (
        <div className="flex flex-col border-b border-border select-none relative z-[9999]">
            <TopMenu />
            <Toolbar />
        </div>
    );
};

const TopMenu = () => {
    const [openMenu, setOpenMenu] = useState<string | null>(null);
    const menus = ['File', 'Edit', 'Search', 'View', 'Encoding', 'Language', 'Settings', 'Tools', 'Macro', 'Run', 'Plugins', 'Window', '?'];
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setOpenMenu(null);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    return (
        <div ref={menuRef} className="flex items-center h-5 bg-white text-black text-[11px] px-1 gap-1 relative">
            {menus.map(menu => (
                <div key={menu} className="relative">
                    <div
                        className={`px-1.5 hover:bg-[#3399ff] hover:text-white cursor-pointer rounded-sm ${openMenu === menu ? 'bg-[#3399ff] text-white' : ''}`}
                        onClick={() => setOpenMenu(openMenu === menu ? null : menu)}
                    >
                        {menu}
                    </div>
                    {openMenu === menu && menu === 'File' && <FileMenu closeMenu={() => setOpenMenu(null)} />}
                    {openMenu === menu && menu === 'Edit' && <EditMenu closeMenu={() => setOpenMenu(null)} />}
                    {openMenu === menu && menu === 'Search' && <SearchMenu closeMenu={() => setOpenMenu(null)} />}

                </div>
            ))}
        </div>
    );
};

const FileMenu = ({ closeMenu }: { closeMenu: () => void }) => {
    const { addFile, files, activeFileId, removeFile, closeAllFiles } = useFileStore();

    const handleAction = (action: () => void) => {
        closeMenu();
        // Use setTimeout to allow menu close animation/state update to process before blocking actions like prompt
        setTimeout(() => {
            action();
        }, 10);
    };

    const handleCloseOthers = () => {
        if (!activeFileId) return;
        files.filter(f => f.id !== activeFileId).forEach(f => removeFile(f.id));
    };

    const handleCloseLeft = () => {
        if (!activeFileId) return;
        const index = files.findIndex(f => f.id === activeFileId);
        if (index > 0) {
            files.slice(0, index).forEach(f => removeFile(f.id));
        }
    };

    const handleCloseRight = () => {
        if (!activeFileId) return;
        const index = files.findIndex(f => f.id === activeFileId);
        if (index >= 0 && index < files.length - 1) {
            files.slice(index + 1).forEach(f => removeFile(f.id));
        }
    };

    const handleRename = () => {
        if (!activeFileId) return;
        const file = files.find(f => f.id === activeFileId);
        if (!file) return;

        const newName = window.prompt("Enter new name:", file.name);
        if (newName && newName !== file.name) {
            renameFileOnDisk(activeFileId, newName);
        }
    };

    const handleNew = () => {
        addFile({
            id: Date.now().toString(),
            name: `new ${files.length + 1}`,
            content: '',
            language: 'plaintext',
            isDirty: false
        });
    };

    const handleSaveAll = async () => {
        for (const f of files) {
            if (f.isDirty) {
                await saveFileForId(f.id);
            }
        }
    };

    const activeFile = files.find(f => f.id === activeFileId);
    const hasPath = activeFile && !!activeFile.path;

    return (
        <div className="absolute top-5 left-0 w-64 bg-white border border-[#a0a0a0] shadow-lg text-black text-xs py-1 flex flex-col z-[100]">
            <MenuItem label="New" shortcut="Ctrl+N" onClick={() => handleAction(handleNew)} />
            <MenuItem label="Open..." shortcut="Ctrl+O" onClick={() => handleAction(openFile)} />
            <MenuItem label="Open Containing Folder" onClick={() => activeFileId && handleAction(() => openContainingFolder(activeFileId))} disabled={!hasPath} />
            <MenuItem label="Open in Default Viewer" onClick={() => activeFileId && handleAction(() => openInDefaultViewer(activeFileId))} disabled={!hasPath} />
            <MenuItem label="Open Folder as Workspace..." onClick={() => handleAction(openFolderAsWorkspace)} />
            <Separator />
            <MenuItem label="Reload from Disk" shortcut="Ctrl+R" onClick={() => activeFileId && hasPath && handleAction(() => reloadFromDisk(activeFileId))} disabled={!hasPath} />
            <MenuItem label="Save" shortcut="Ctrl+S" onClick={() => activeFileId && handleAction(() => saveFileForId(activeFileId))} disabled={!activeFileId} />
            <MenuItem label="Save As..." shortcut="Ctrl+Alt+S" onClick={() => activeFileId && handleAction(() => saveFileAs(activeFileId))} disabled={!activeFileId} />
            <MenuItem label="Save a Copy As..." disabled={!activeFileId} />
            <MenuItem label="Save All" shortcut="Ctrl+Shift+S" onClick={() => handleAction(handleSaveAll)} />
            <MenuItem label="Rename..." onClick={() => activeFileId && handleAction(handleRename)} disabled={!activeFileId} />
            <MenuItem label="Close" shortcut="Ctrl+W" onClick={() => activeFileId && handleAction(() => removeFile(activeFileId))} disabled={!activeFileId} />
            <MenuItem label="Close All" shortcut="Ctrl+Shift+W" onClick={() => handleAction(closeAllFiles)} />
            <MenuItem label="Close Multiple Documents" hasSubmenu onSubmenuAction={(action) => {
                if (action === 'all-but-this') handleCloseOthers();
                if (action === 'left') handleCloseLeft();
                if (action === 'right') handleCloseRight();
            }} />
            <MenuItem label="Move to Recycle Bin" disabled />
            <Separator />
            <MenuItem label="Load Session..." onClick={() => handleAction(loadSession)} />
            <MenuItem label="Save Session..." onClick={() => handleAction(saveSession)} />
            <Separator />
            <MenuItem label="Print..." shortcut="Ctrl+P" onClick={() => handleAction(() => window.print())} />
            <MenuItem label="Print Now" onClick={() => handleAction(() => window.print())} />
            <Separator />
        </div>
    );
};




const EditMenu = ({ closeMenu }: { closeMenu: () => void }) => {
    const { activeFileId, files, toggleReadOnly } = useFileStore();
    const { editorInstance } = useEditorStore();
    const { openCharacterPanel, openColumnEditor, openClipboardHistory } = useUIStore();
    const activeFile = files.find(f => f.id === activeFileId);

    const handleAction = (action: () => void) => {
        closeMenu();
        setTimeout(() => action(), 10);
    };

    // Insert Date/Time handlers (E3)
    const insertTextAtCursor = (text: string) => {
        editorInstance?.trigger('source', 'type', { text });
    };
    const handleInsertDateTime = () => {
        const now = new Date();
        insertTextAtCursor(now.toLocaleString());
    };
    const handleInsertDate = () => {
        const now = new Date();
        insertTextAtCursor(now.toLocaleDateString());
    };
    const handleInsertTime = () => {
        const now = new Date();
        insertTextAtCursor(now.toLocaleTimeString());
    };
    const handleInsertISODateTime = () => {
        const now = new Date();
        insertTextAtCursor(now.toISOString());
    };

    // Copy to Clipboard handlers (E5, E6, E7)
    const handleCopyFullPath = async () => {
        if (activeFile?.path) {
            await navigator.clipboard.writeText(activeFile.path);
        }
    };
    const handleCopyFilename = async () => {
        if (activeFile?.name) {
            await navigator.clipboard.writeText(activeFile.name);
        }
    };
    const handleCopyDirectory = async () => {
        if (activeFile?.path) {
            const separator = activeFile.path.includes('\\') ? '\\' : '/';
            const dir = activeFile.path.substring(0, activeFile.path.lastIndexOf(separator));
            await navigator.clipboard.writeText(dir);
        }
    };

    // Monaco editor commands
    const handleUndo = () => editorInstance?.trigger('source', 'undo', null);
    const handleRedo = () => editorInstance?.trigger('source', 'redo', null);
    const handleCut = () => {
        editorInstance?.focus();
        document.execCommand('cut');
    };
    const handleCopy = () => {
        editorInstance?.focus();
        document.execCommand('copy');
    };
    const handlePaste = async () => {
        editorInstance?.focus();
        const text = await navigator.clipboard.readText();
        editorInstance?.trigger('source', 'type', { text });
    };
    const handleDelete = () => {
        editorInstance?.trigger('source', 'deleteRight', null);
    };
    const handleSelectAll = () => {
        editorInstance?.trigger('source', 'editor.action.selectAll', null);
    };

    // Convert Case functions
    const handleUpperCase = () => {
        const selection = editorInstance?.getSelection();
        if (!selection || !editorInstance) return;
        const model = editorInstance.getModel();
        if (!model) return;
        const text = model.getValueInRange(selection);
        editorInstance.executeEdits('', [{ range: selection, text: text.toUpperCase() }]);
    };
    const handleLowerCase = () => {
        const selection = editorInstance?.getSelection();
        if (!selection || !editorInstance) return;
        const model = editorInstance.getModel();
        if (!model) return;
        const text = model.getValueInRange(selection);
        editorInstance.executeEdits('', [{ range: selection, text: text.toLowerCase() }]);
    };
    const handleTitleCase = () => {
        const selection = editorInstance?.getSelection();
        if (!selection || !editorInstance) return;
        const model = editorInstance.getModel();
        if (!model) return;
        const text = model.getValueInRange(selection);
        const titleCase = text.replace(/\w\S*/g, (txt) => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase());
        editorInstance.executeEdits('', [{ range: selection, text: titleCase }]);
    };

    // Line Operations
    const handleDuplicateLine = () => editorInstance?.trigger('source', 'editor.action.copyLinesDownAction', null);
    const handleDeleteLine = () => editorInstance?.trigger('source', 'editor.action.deleteLines', null);

    const handleRemoveDuplicateLines = () => {
        if (!editorInstance) return;
        const model = editorInstance.getModel();
        if (!model) return;

        const lineCount = model.getLineCount();
        const lines: string[] = [];
        for (let i = 1; i <= lineCount; i++) {
            lines.push(model.getLineContent(i));
        }

        const uniqueLines = [...new Set(lines)];
        editorInstance.executeEdits('remove-duplicates', [{
            range: model.getFullModelRange(),
            text: uniqueLines.join('\n')
        }]);
    };

    const handleRemoveConsecutiveDuplicateLines = () => {
        if (!editorInstance) return;
        const model = editorInstance.getModel();
        if (!model) return;

        const lineCount = model.getLineCount();
        const lines: string[] = [];
        for (let i = 1; i <= lineCount; i++) {
            lines.push(model.getLineContent(i));
        }

        const newLines = lines.filter((line, index) => index === 0 || line !== lines[index - 1]);
        editorInstance.executeEdits('remove-consecutive-duplicates', [{
            range: model.getFullModelRange(),
            text: newLines.join('\n')
        }]);
    };

    const handleSplitLines = () => editorInstance?.trigger('source', 'type', { text: '\n' });
    const handleJoinLines = () => editorInstance?.trigger('source', 'editor.action.joinLines', null);

    const handleMoveLineUp = () => editorInstance?.trigger('source', 'editor.action.moveLinesUpAction', null);
    const handleMoveLineDown = () => editorInstance?.trigger('source', 'editor.action.moveLinesDownAction', null);

    const handleInsertBlankLineAbove = () => editorInstance?.trigger('source', 'editor.action.insertLineBefore', null);
    const handleInsertBlankLineBelow = () => editorInstance?.trigger('source', 'editor.action.insertLineAfter', null);

    const handleReverseLineOrder = () => {
        if (!editorInstance) return;
        const model = editorInstance.getModel();
        if (!model) return;
        const selection = editorInstance.getSelection();

        let startLine = 1;
        let endLine = model.getLineCount();

        if (selection && !selection.isEmpty()) {
            startLine = selection.startLineNumber;
            endLine = selection.endLineNumber;
        }

        const lines = [];
        for (let i = startLine; i <= endLine; i++) {
            lines.push(model.getLineContent(i));
        }

        lines.reverse();

        const range = new (window as any).monaco.Range(startLine, 1, endLine, model.getLineMaxColumn(endLine));
        editorInstance.executeEdits('reverse-lines', [{ range, text: lines.join('\n') }]);
    };

    const handleRandomizeLineOrder = () => {
        if (!editorInstance) return;
        const model = editorInstance.getModel();
        if (!model) return;
        const selection = editorInstance.getSelection();

        let startLine = 1;
        let endLine = model.getLineCount();

        if (selection && !selection.isEmpty()) {
            startLine = selection.startLineNumber;
            endLine = selection.endLineNumber;
        }

        const lines = [];
        for (let i = startLine; i <= endLine; i++) {
            lines.push(model.getLineContent(i));
        }

        for (let i = lines.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [lines[i], lines[j]] = [lines[j], lines[i]];
        }

        const range = new (window as any).monaco.Range(startLine, 1, endLine, model.getLineMaxColumn(endLine));
        editorInstance.executeEdits('randomize-lines', [{ range, text: lines.join('\n') }]);
    };

    const handleSortLines = (descending = false, ignoreCase = false, type: 'lexicographical' | 'integer' | 'decimal' | 'length' = 'lexicographical') => {
        if (!editorInstance) return;
        const model = editorInstance.getModel();
        if (!model) return;
        const selection = editorInstance.getSelection();

        let startLine = 1;
        let endLine = model.getLineCount();

        if (selection && !selection.isEmpty()) {
            startLine = selection.startLineNumber;
            endLine = selection.endLineNumber;
        }

        const lines = [];
        for (let i = startLine; i <= endLine; i++) {
            lines.push(model.getLineContent(i));
        }

        lines.sort((a, b) => {
            let valA: any = a;
            let valB: any = b;

            if (type === 'integer') {
                valA = parseInt(a.trim()) || 0;
                valB = parseInt(b.trim()) || 0;
            } else if (type === 'decimal') {
                // Try to parse dot or comma decimal
                const cleanA = a.replace(',', '.');
                const cleanB = b.replace(',', '.');
                valA = parseFloat(cleanA) || 0;
                valB = parseFloat(cleanB) || 0;
            } else if (type === 'length') {
                valA = a.length;
                valB = b.length;
            } else {
                if (ignoreCase) {
                    valA = valA.toLowerCase();
                    valB = valB.toLowerCase();
                }
            }

            if (valA < valB) return descending ? 1 : -1;
            if (valA > valB) return descending ? -1 : 1;
            return 0;
        });

        const range = new (window as any).monaco.Range(startLine, 1, endLine, model.getLineMaxColumn(endLine));
        editorInstance.executeEdits('sort-lines', [{ range, text: lines.join('\n') }]);
    };

    // Indent
    const handleIndent = () => editorInstance?.trigger('source', 'editor.action.indentLines', null);
    const handleOutdent = () => editorInstance?.trigger('source', 'editor.action.outdentLines', null);

    // Comment
    const handleToggleComment = () => editorInstance?.trigger('source', 'editor.action.commentLine', null);
    const handleToggleBlockComment = () => editorInstance?.trigger('source', 'editor.action.blockComment', null);

    // Auto-Completion (E8-E10)
    const handleTriggerSuggest = () => editorInstance?.trigger('source', 'editor.action.triggerSuggest', null);
    const handleTriggerWordCompletion = () => editorInstance?.trigger('source', 'editor.action.wordHighlight.next', null);
    const handleTriggerSnippet = () => editorInstance?.trigger('source', 'editor.action.insertSnippet', null);

    // Multi-Select (E27-E30)
    const handleSelectAllOccurrences = () => editorInstance?.trigger('source', 'editor.action.selectHighlights', null);
    const handleSelectNextOccurrence = () => editorInstance?.trigger('source', 'editor.action.addSelectionToNextFindMatch', null);
    const handleUndoLastSelection = () => editorInstance?.trigger('source', 'cursorUndo', null);
    const handleSkipToNextOccurrence = () => editorInstance?.trigger('source', 'editor.action.moveSelectionToNextFindMatch', null);

    // Blank Operations (E14-E20)
    const transformAllText = (transformer: (text: string) => string) => {
        if (!editorInstance) return;
        const model = editorInstance.getModel();
        if (!model) return;
        const fullRange = model.getFullModelRange();
        const text = model.getValue();
        editorInstance.executeEdits('', [{ range: fullRange, text: transformer(text) }]);
    };

    const handleTrimTrailing = () => transformAllText(text =>
        text.split('\n').map(line => line.trimEnd()).join('\n')
    );
    const handleTrimLeading = () => transformAllText(text =>
        text.split('\n').map(line => line.trimStart()).join('\n')
    );
    const handleTrimBoth = () => transformAllText(text =>
        text.split('\n').map(line => line.trim()).join('\n')
    );
    const handleRemoveEmptyLines = () => transformAllText(text =>
        text.split('\n').filter(line => line.length > 0).join('\n')
    );
    const handleRemoveBlankLines = () => transformAllText(text =>
        text.split('\n').filter(line => line.trim().length > 0).join('\n')
    );
    const handleTabToSpace = () => transformAllText(text =>
        text.replace(/\t/g, '    ')
    );
    const handleSpaceToTab = () => transformAllText(text =>
        text.replace(/    /g, '\t')
    );

    // EOL Conversion (E11-E13)
    const normalizeLineEndings = (text: string): string => {
        // First normalize all line endings to LF
        return text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    };
    const handleEOLWindows = () => transformAllText(text =>
        normalizeLineEndings(text).replace(/\n/g, '\r\n')
    );
    const handleEOLUnix = () => transformAllText(text =>
        normalizeLineEndings(text)
    );
    const handleEOLMac = () => transformAllText(text =>
        normalizeLineEndings(text).replace(/\n/g, '\r')
    );

    // On Selection (E24-E26)
    const getSelectedText = (): string => {
        if (!editorInstance) return '';
        const selection = editorInstance.getSelection();
        if (!selection) return '';
        const model = editorInstance.getModel();
        if (!model) return '';
        return model.getValueInRange(selection).trim();
    };

    const handleClearReadOnlyFlag = async () => {
        if (!activeFile?.path) return;
        try {
            // Access Tauri's internal invoke function
            const tauriInvoke = (window as any).__TAURI_INTERNALS__?.invoke;
            if (tauriInvoke) {
                await tauriInvoke('clear_read_only_flag', { path: activeFile.path });
                // Also clear the app-level flag if set
                if (activeFile.isReadOnly) {
                    toggleReadOnly(activeFileId!);
                }
            }
        } catch (err) {
            console.error('Failed to clear read-only flag:', err);
        }
    };

    const handleOpenFilePath = async () => {
        const text = getSelectedText();
        if (text) {
            try {
                const { invoke } = await import('@tauri-apps/api/core');
                await invoke('open_file_in_default_viewer', { path: text });
            } catch (err) {
                console.error('Failed to open file:', err);
            }
        }
    };

    const handleOpenURL = async () => {
        const text = getSelectedText();
        if (text) {
            let url = text;
            if (!url.startsWith('http://') && !url.startsWith('https://')) {
                url = 'https://' + url;
            }
            try {
                const { invoke } = await import('@tauri-apps/api/core');
                await invoke('open_url', { url });
            } catch (err) {
                console.error('Failed to open URL:', err);
            }
        }
    };

    const handleSearchGoogle = async () => {
        const text = getSelectedText();
        if (text) {
            const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(text)}`;
            try {
                const { invoke } = await import('@tauri-apps/api/core');
                await invoke('open_url', { url: searchUrl });
            } catch (err) {
                console.error('Failed to search:', err);
            }
        }
    };

    const handlePasteHTML = async () => {
        if (!editorInstance) return;
        try {
            const items = await navigator.clipboard.read();
            for (const item of items) {
                if (item.types.includes('text/html')) {
                    const blob = await item.getType('text/html');
                    const text = await blob.text();
                    const selection = editorInstance.getSelection();
                    if (selection) {
                        editorInstance.executeEdits('paste-html', [{
                            range: selection,
                            text: text,
                            forceMoveMarkers: true
                        }]);
                    }
                    return;
                }
            }
            console.warn('No HTML content in clipboard');
        } catch (err) {
            console.error('Failed to read clipboard:', err);
        }
    };

    const handlePasteRTF = async () => {
        if (!editorInstance) return;
        try {
            const items = await navigator.clipboard.read();
            for (const item of items) {
                if (item.types.includes('text/rtf')) {
                    const blob = await item.getType('text/rtf');
                    const text = await blob.text();
                    const selection = editorInstance.getSelection();
                    if (selection) {
                        editorInstance.executeEdits('paste-rtf', [{
                            range: selection,
                            text: text,
                            forceMoveMarkers: true
                        }]);
                    }
                    return;
                }
            }
            console.warn('No RTF content in clipboard');
        } catch (err) {
            console.error('Failed to read clipboard:', err);
        }
    };

    const handlePasteBinary = async () => {
        // Placeholder for binary paste - standard clipboard API is text-centric
        // We'll try to get ANY textual representation that isn't standard text/plain if possible
        // Or just fallback to paste
        handlePaste();
    };

    return (
        <div className="absolute top-5 left-0 w-72 bg-white border border-[#a0a0a0] shadow-lg text-black text-xs py-1 flex flex-col z-[100]">
            <MenuItem label="Undo" shortcut="Ctrl+Z" onClick={() => handleAction(handleUndo)} disabled={!activeFileId} />
            <MenuItem label="Redo" shortcut="Ctrl+Y" onClick={() => handleAction(handleRedo)} disabled={!activeFileId} />
            <Separator />
            <MenuItem label="Cut" shortcut="Ctrl+X" onClick={() => handleAction(handleCut)} disabled={!activeFileId} />
            <MenuItem label="Copy" shortcut="Ctrl+C" onClick={() => handleAction(handleCopy)} disabled={!activeFileId} />
            <MenuItem label="Paste" shortcut="Ctrl+V" onClick={() => handleAction(handlePaste)} disabled={!activeFileId} />
            <MenuItem label="Delete" shortcut="Del" onClick={() => handleAction(handleDelete)} disabled={!activeFileId} />
            <MenuItem label="Select All" shortcut="Ctrl+A" onClick={() => handleAction(handleSelectAll)} disabled={!activeFileId} />
            <Separator />
            <SubMenu label="Insert">
                <SubMenuItem label="Date/Time" onClick={() => handleAction(handleInsertDateTime)} shortcut="F5" />
                <SubMenuItem label="Date Only" onClick={() => handleAction(handleInsertDate)} />
                <SubMenuItem label="Time Only" onClick={() => handleAction(handleInsertTime)} />
                <SubMenuItem label="ISO Date/Time" onClick={() => handleAction(handleInsertISODateTime)} />
                <SubMenuItem label="Special Characters..." onClick={() => handleAction(openCharacterPanel)} />
            </SubMenu>
            <SubMenu label="Copy to Clipboard">
                <SubMenuItem label="Copy Current Full File Path" onClick={() => handleAction(handleCopyFullPath)} />
                <SubMenuItem label="Copy Current Filename" onClick={() => handleAction(handleCopyFilename)} />
                <SubMenuItem label="Copy Current Directory Path" onClick={() => handleAction(handleCopyDirectory)} />
            </SubMenu>
            <SubMenu label="Paste Special">
                <SubMenuItem label="Paste HTML Content" onClick={() => handleAction(handlePasteHTML)} />
                <SubMenuItem label="Paste RTF Content" onClick={() => handleAction(handlePasteRTF)} />
                <SubMenuItem label="Paste Binary Content" onClick={() => handleAction(handlePasteBinary)} />
            </SubMenu>
            <SubMenu label="Convert Case to">
                <SubMenuItem label="UPPERCASE" onClick={() => handleAction(handleUpperCase)} />
                <SubMenuItem label="lowercase" onClick={() => handleAction(handleLowerCase)} />
                <SubMenuItem label="Title Case" onClick={() => handleAction(handleTitleCase)} />
            </SubMenu>
            <SubMenu label="Line Operations">
                <SubMenuItem label="Duplicate Current Line" onClick={() => handleAction(handleDuplicateLine)} shortcut="Ctrl+D" />
                <SubMenuItem label="Delete Current Line" onClick={() => handleAction(handleDeleteLine)} shortcut="Ctrl+Shift+K" />
                <SubMenuItem label="Remove Duplicate Lines" onClick={() => handleAction(handleRemoveDuplicateLines)} />
                <SubMenuItem label="Remove Consecutive Duplicate Lines" onClick={() => handleAction(handleRemoveConsecutiveDuplicateLines)} />
                <SubMenuItem label="Split Lines" onClick={() => handleAction(handleSplitLines)} shortcut="Ctrl+I" />
                <SubMenuItem label="Join Lines" onClick={() => handleAction(handleJoinLines)} shortcut="Ctrl+J" />
                <SubMenuItem label="Move Up Current Line" onClick={() => handleAction(handleMoveLineUp)} shortcut="Ctrl+Shift+Up" />
                <SubMenuItem label="Move Down Current Line" onClick={() => handleAction(handleMoveLineDown)} shortcut="Ctrl+Shift+Down" />
                <SubMenuItem label="Remove Empty Lines" onClick={() => handleAction(handleRemoveEmptyLines)} />
                <SubMenuItem label="Remove Empty Lines (Containing Blank characters)" onClick={() => handleAction(handleRemoveBlankLines)} />
                <SubMenuItem label="Insert Blank Line Above Current" onClick={() => handleAction(handleInsertBlankLineAbove)} shortcut="Ctrl+Alt+Enter" />
                <SubMenuItem label="Insert Blank Line Below Current" onClick={() => handleAction(handleInsertBlankLineBelow)} shortcut="Ctrl+Alt+Shift+Enter" />
                <SubMenuItem label="Reverse Line Order" onClick={() => handleAction(handleReverseLineOrder)} />
                <SubMenuItem label="Randomize Line Order" onClick={() => handleAction(handleRandomizeLineOrder)} />
                <Separator />
                <SubMenuItem label="Sort Lines Lexicographically Ascending" onClick={() => handleAction(() => handleSortLines(false, false, 'lexicographical'))} />
                <SubMenuItem label="Sort Lines Lex. Ascending Ignoring Case" onClick={() => handleAction(() => handleSortLines(false, true, 'lexicographical'))} />
                <SubMenuItem label="Sort Lines As Integers Ascending" onClick={() => handleAction(() => handleSortLines(false, false, 'integer'))} />
                <SubMenuItem label="Sort Lines As Decimals (Comma) Ascending" onClick={() => handleAction(() => handleSortLines(false, false, 'decimal'))} />
                <SubMenuItem label="Sort Lines As Decimals (Dot) Ascending" onClick={() => handleAction(() => handleSortLines(false, false, 'decimal'))} />
                <SubMenuItem label="Sort Lines By Length Ascending" onClick={() => handleAction(() => handleSortLines(false, false, 'length'))} />
                <Separator />
                <SubMenuItem label="Sort Lines Lexicographically Descending" onClick={() => handleAction(() => handleSortLines(true, false, 'lexicographical'))} />
                <SubMenuItem label="Sort Lines Lex. Descending Ignoring Case" onClick={() => handleAction(() => handleSortLines(true, true, 'lexicographical'))} />
                <SubMenuItem label="Sort Lines As Integers Descending" onClick={() => handleAction(() => handleSortLines(true, false, 'integer'))} />
                <SubMenuItem label="Sort Lines As Decimals (Comma) Descending" onClick={() => handleAction(() => handleSortLines(true, false, 'decimal'))} />
                <SubMenuItem label="Sort Lines As Decimals (Dot) Descending" onClick={() => handleAction(() => handleSortLines(true, false, 'decimal'))} />
                <SubMenuItem label="Sort Lines By Length Descending" onClick={() => handleAction(() => handleSortLines(true, false, 'length'))} />
            </SubMenu>
            <SubMenu label="Indent">
                <SubMenuItem label="Increase Line Indent" onClick={() => handleAction(handleIndent)} shortcut="Tab" />
                <SubMenuItem label="Decrease Line Indent" onClick={() => handleAction(handleOutdent)} shortcut="Shift+Tab" />
            </SubMenu>
            <SubMenu label="Comment/Uncomment">
                <SubMenuItem label="Toggle Line Comment" onClick={() => handleAction(handleToggleComment)} shortcut="Ctrl+/" />
                <SubMenuItem label="Toggle Block Comment" onClick={() => handleAction(handleToggleBlockComment)} shortcut="Ctrl+Shift+/" />
            </SubMenu>
            <SubMenu label="Auto-Completion">
                <SubMenuItem label="Function Completion" onClick={() => handleAction(handleTriggerSuggest)} shortcut="Ctrl+Space" />
                <SubMenuItem label="Word Completion" onClick={() => handleAction(handleTriggerWordCompletion)} shortcut="Ctrl+Shift+Space" />
                <SubMenuItem label="Snippet Insertion" onClick={() => handleAction(handleTriggerSnippet)} />
            </SubMenu>
            <SubMenu label="Blank Operations">
                <SubMenuItem label="Trim Trailing Space" onClick={() => handleAction(handleTrimTrailing)} />
                <SubMenuItem label="Trim Leading Space" onClick={() => handleAction(handleTrimLeading)} />
                <SubMenuItem label="Trim Leading and Trailing Space" onClick={() => handleAction(handleTrimBoth)} />
                <SubMenuItem label="Remove Empty Lines" onClick={() => handleAction(handleRemoveEmptyLines)} />
                <SubMenuItem label="Remove Empty Lines (Containing Blank)" onClick={() => handleAction(handleRemoveBlankLines)} />
                <SubMenuItem label="Tab to Space" onClick={() => handleAction(handleTabToSpace)} />
                <SubMenuItem label="Space to Tab (Leading)" onClick={() => handleAction(handleSpaceToTab)} />
            </SubMenu>
            <SubMenu label="EOL Conversion">
                <SubMenuItem label="Windows (CR LF)" onClick={() => handleAction(handleEOLWindows)} />
                <SubMenuItem label="Unix (LF)" onClick={() => handleAction(handleEOLUnix)} />
                <SubMenuItem label="Mac (CR)" onClick={() => handleAction(handleEOLMac)} />
            </SubMenu>
            <SubMenu label="On Selection">
                <SubMenuItem label="Open File Path" onClick={() => handleAction(handleOpenFilePath)} />
                <SubMenuItem label="Open URL" onClick={() => handleAction(handleOpenURL)} />
                <SubMenuItem label="Search on Google" onClick={() => handleAction(handleSearchGoogle)} />
            </SubMenu>
            <SubMenu label="Multi-Select">
                <SubMenuItem label="Select All Occurrences" onClick={() => handleAction(handleSelectAllOccurrences)} shortcut="Ctrl+Shift+L" />
                <SubMenuItem label="Add Next Occurrence" onClick={() => handleAction(handleSelectNextOccurrence)} shortcut="Ctrl+D" />
                <SubMenuItem label="Undo Last Selection" onClick={() => handleAction(handleUndoLastSelection)} shortcut="Ctrl+U" />
                <SubMenuItem label="Skip to Next Occurrence" onClick={() => handleAction(handleSkipToNextOccurrence)} shortcut="Ctrl+K D" />
            </SubMenu>
            <Separator />
            <MenuItem label="Column Mode" onClick={() => handleAction(() => editorInstance?.trigger('source', 'editor.action.toggleColumnSelection', null))} />
            <MenuItem label="Column Editor..." shortcut="Alt+C" onClick={() => handleAction(openColumnEditor)} />
            <MenuItem label="Character Panel" onClick={() => handleAction(openCharacterPanel)} />
            <MenuItem label="Clipboard History" onClick={() => handleAction(openClipboardHistory)} />
            <Separator />
            <MenuItem
                label={activeFile?.isReadOnly ? "Clear Read-Only Flag" : "Set Read-Only"}
                onClick={() => {
                    if (activeFileId) {
                        toggleReadOnly(activeFileId);
                        closeMenu();
                    }
                }}
                disabled={!activeFileId}
            />
            <MenuItem
                label="Clear Read-Only Flag from Disk"
                onClick={() => handleAction(handleClearReadOnlyFlag)}
                disabled={!activeFile?.path}
            />
        </div>
    );
};

const SearchMenu = ({ closeMenu }: { closeMenu: () => void }) => {
    const { editorInstance, toggleBookmark, getNextBookmark, getPreviousBookmark, clearAllBookmarks, copyBookmarkedLines, cutBookmarkedLines, cursorPosition } = useEditorStore();
    const { openFindInFiles, openReplaceInFiles, openSearchResults, goToNextResult, goToPreviousResult } = useUIStore();
    const { openFileByPath, activeFileId } = useFileStore();

    const handleAction = (action: () => void) => {
        closeMenu();
        setTimeout(() => action(), 10);
    };

    // Monaco Actions
    const handleFind = () => editorInstance?.trigger('source', 'actions.find', null);
    const handleFindNext = () => editorInstance?.trigger('source', 'editor.action.nextMatchFindAction', null);
    const handleFindPrevious = () => editorInstance?.trigger('source', 'editor.action.previousMatchFindAction', null);
    const handleReplace = () => editorInstance?.trigger('source', 'editor.action.startFindReplaceAction', null); // Monaco combines find/replace
    const handleGoTo = () => editorInstance?.trigger('source', 'editor.action.gotoLine', null);
    const handleGoToMatchingBrace = () => editorInstance?.trigger('source', 'editor.action.jumpToBracket', null);
    const handleSelectBetweenBraces = () => editorInstance?.trigger('source', 'editor.action.selectToBracket', null);

    // Custom/Placeholder Actions for now
    const handleFindInFiles = () => { openFindInFiles(); };
    const handleReplaceInFiles = () => { openReplaceInFiles(); };
    const handleSelectAndFindNext = () => editorInstance?.trigger('source', 'editor.action.nextSelectionMatchFindAction', null);
    const handleSelectAndFindPrevious = () => editorInstance?.trigger('source', 'editor.action.previousSelectionMatchFindAction', null);

    // Search result navigation
    const handleNextSearchResult = async () => {
        const result = goToNextResult();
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
    };

    const handlePreviousSearchResult = async () => {
        const result = goToPreviousResult();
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
    };

    // Bookmark handlers
    const handleToggleBookmark = () => {
        if (activeFileId) {
            toggleBookmark(activeFileId, cursorPosition.lineNumber);
        }
    };

    const handleNextBookmark = () => {
        if (activeFileId && editorInstance) {
            const bookmark = getNextBookmark(activeFileId, cursorPosition.lineNumber);
            if (bookmark) {
                editorInstance.revealLineInCenter(bookmark.lineNumber);
                editorInstance.setPosition({ lineNumber: bookmark.lineNumber, column: 1 });
                editorInstance.focus();
            }
        }
    };

    const handlePreviousBookmark = () => {
        if (activeFileId && editorInstance) {
            const bookmark = getPreviousBookmark(activeFileId, cursorPosition.lineNumber);
            if (bookmark) {
                editorInstance.revealLineInCenter(bookmark.lineNumber);
                editorInstance.setPosition({ lineNumber: bookmark.lineNumber, column: 1 });
                editorInstance.focus();
            }
        }
    };

    const handleClearAllBookmarks = () => {
        if (activeFileId) {
            clearAllBookmarks(activeFileId);
        }
    };

    const handleCopyBookmarkedLines = () => {
        if (activeFileId) {
            copyBookmarkedLines(activeFileId);
        }
    };

    const handleCutBookmarkedLines = () => {
        if (activeFileId) {
            cutBookmarkedLines(activeFileId);
        }
    };

    // Volatile Find (Notepad++ specific - selects next occurrence of word at cursor without keeping it 'selected' per se? 
    // Or just standard "Find Next Selection". Monaco's "nextSelectionMatchFindAction" is close.)

    return (
        <div className="absolute top-5 left-0 w-80 bg-white border border-[#a0a0a0] shadow-lg text-black text-xs py-1 flex flex-col z-[100]">
            <MenuItem label="Find..." shortcut="Ctrl+F" onClick={() => handleAction(handleFind)} />
            <MenuItem label="Find in Files..." shortcut="Ctrl+Shift+F" onClick={() => handleAction(handleFindInFiles)} />
            <MenuItem label="Find Next" shortcut="F3" onClick={() => handleAction(handleFindNext)} />
            <MenuItem label="Find Previous" shortcut="Shift+F3" onClick={() => handleAction(handleFindPrevious)} />
            <MenuItem label="Select and Find Next" shortcut="Ctrl+F3" onClick={() => handleAction(handleSelectAndFindNext)} />
            <MenuItem label="Select and Find Previous" shortcut="Ctrl+Shift+F3" onClick={() => handleAction(handleSelectAndFindPrevious)} />
            <MenuItem label="Find (Volatile) Next" shortcut="Ctrl+Alt+F3" disabled />
            <MenuItem label="Find (Volatile) Previous" shortcut="Ctrl+Alt+Shift+F3" disabled />
            <MenuItem label="Replace..." shortcut="Ctrl+H" onClick={() => handleAction(handleReplace)} />
            <MenuItem label="Replace in Files..." shortcut="Ctrl+Shift+H" onClick={() => handleAction(handleReplaceInFiles)} />
            <MenuItem label="Incremental Search" shortcut="Ctrl+Alt+I" disabled />
            <Separator />
            <MenuItem label="Search Results Window" shortcut="F7" onClick={() => handleAction(openSearchResults)} />
            <MenuItem label="Next Search Result" shortcut="F4" onClick={() => handleAction(handleNextSearchResult)} />
            <MenuItem label="Previous Search Result" shortcut="Shift+F4" onClick={() => handleAction(handlePreviousSearchResult)} />
            <MenuItem label="Go to..." shortcut="Ctrl+G" onClick={() => handleAction(handleGoTo)} />
            <MenuItem label="Go to Matching Brace" shortcut="Ctrl+B" onClick={() => handleAction(handleGoToMatchingBrace)} />
            <MenuItem label="Select All Between Braces" shortcut="Ctrl+Alt+B" onClick={() => handleAction(handleSelectBetweenBraces)} />
            <MenuItem label="Mark..." shortcut="Ctrl+M" disabled />
            <Separator />
            <SubMenu label="Change History">
                <SubMenuItem label="Go to Next Change" disabled />
                <SubMenuItem label="Go to Previous Change" disabled />
                <SubMenuItem label="Clear Change History" disabled />
            </SubMenu>
            <SubMenu label="Style All Occurrences of Token">
                <SubMenuItem label="Style 1" disabled />
                <SubMenuItem label="Style 2" disabled />
            </SubMenu>
            <SubMenu label="Style One Token">
                <SubMenuItem label="Style 1" disabled />
            </SubMenu>
            <SubMenu label="Clear Style">
                <SubMenuItem label="Clear 1" disabled />
            </SubMenu>
            <SubMenu label="Jump Up">
                <SubMenuItem label="Jump 1" disabled />
            </SubMenu>
            <SubMenu label="Jump Down">
                <SubMenuItem label="Jump 1" disabled />
            </SubMenu>
            <SubMenu label="Copy Styled Text">
                <SubMenuItem label="Style 1" disabled />
            </SubMenu>
            <SubMenu label="Bookmark">
                <SubMenuItem label="Toggle Bookmark" shortcut="Ctrl+F2" onClick={() => handleAction(handleToggleBookmark)} />
                <SubMenuItem label="Next Bookmark" shortcut="F2" onClick={() => handleAction(handleNextBookmark)} />
                <SubMenuItem label="Previous Bookmark" shortcut="Shift+F2" onClick={() => handleAction(handlePreviousBookmark)} />
                <div className="h-px bg-[#d0d0d0] my-1" />
                <SubMenuItem label="Clear All Bookmarks" onClick={() => handleAction(handleClearAllBookmarks)} />
                <div className="h-px bg-[#d0d0d0] my-1" />
                <SubMenuItem label="Copy Bookmarked Lines" onClick={() => handleAction(handleCopyBookmarkedLines)} />
                <SubMenuItem label="Cut Bookmarked Lines" onClick={() => handleAction(handleCutBookmarkedLines)} />
            </SubMenu>
            <MenuItem label="Find characters in range..." disabled />
        </div>
    );
};

// SubMenu component for nested menus
const SubMenu = ({ label, children }: { label: string, children: React.ReactNode }) => {
    const [showSubmenu, setShowSubmenu] = useState(false);

    return (
        <div
            className="relative"
            onMouseEnter={() => setShowSubmenu(true)}
            onMouseLeave={() => setShowSubmenu(false)}
        >
            <div className="px-6 py-1 flex justify-between items-center hover:bg-[#3399ff] hover:text-white cursor-pointer select-none whitespace-nowrap">
                <span>{label}</span>
                <ChevronRight size={12} />
            </div>
            {showSubmenu && (
                <div className="absolute left-full top-0 min-w-[14rem] w-max bg-white border border-[#a0a0a0] shadow-lg text-black text-xs py-1 flex flex-col z-[101]">
                    {children}
                </div>
            )}
        </div>
    );
};

const SubMenuItem = ({ label, onClick, shortcut, disabled }: { label: string, onClick?: () => void, shortcut?: string, disabled?: boolean }) => (
    <div
        className={`px-6 py-1 flex justify-between items-center hover:bg-[#3399ff] hover:text-white cursor-pointer select-none whitespace-nowrap ${disabled ? 'text-gray-400 hover:bg-white hover:text-gray-400 cursor-default' : ''}`}
        onClick={!disabled ? onClick : undefined}
    >
        <span>{label}</span>
        {shortcut && <span className="ml-4 text-gray-500">{shortcut}</span>}
    </div>
);

const MenuItem = ({ label, shortcut, hasSubmenu, disabled, onClick, onSubmenuAction }: {
    label: string,
    shortcut?: string,
    hasSubmenu?: boolean,
    disabled?: boolean,
    onClick?: () => void,
    onSubmenuAction?: (action: string) => void
}) => {
    const [showSubmenu, setShowSubmenu] = useState(false);

    return (
        <div
            className={`px-6 py-1 flex justify-between items-center hover:bg-[#3399ff] hover:text-white cursor-pointer select-none relative group whitespace-nowrap ${disabled ? 'text-gray-400 hover:bg-white hover:text-gray-400 cursor-default' : ''}`}
            onClick={!disabled ? onClick : undefined}
            onMouseEnter={() => setShowSubmenu(true)}
            onMouseLeave={() => setShowSubmenu(false)}
        >
            <span>{label}</span>
            {shortcut && <span className="ml-4 text-gray-500 group-hover:text-white">{shortcut}</span>}
            {hasSubmenu && <ChevronRight size={12} />}

            {hasSubmenu && showSubmenu && onSubmenuAction && (
                <div className="absolute left-full top-0 w-48 bg-white border border-[#a0a0a0] shadow-lg text-black text-xs py-1 flex flex-col z-[101]">
                    <div className="px-6 py-1 hover:bg-[#3399ff] hover:text-white cursor-pointer" onClick={(e) => { e.stopPropagation(); onSubmenuAction('all-but-this'); }}>Close All but This</div>
                    <div className="px-6 py-1 hover:bg-[#3399ff] hover:text-white cursor-pointer" onClick={(e) => { e.stopPropagation(); onSubmenuAction('left'); }}>Close All to the Left</div>
                    <div className="px-6 py-1 hover:bg-[#3399ff] hover:text-white cursor-pointer" onClick={(e) => { e.stopPropagation(); onSubmenuAction('right'); }}>Close All to the Right</div>
                </div>
            )}
        </div>
    );
};

const Toolbar = () => {
    const { activeFileId, addFile, files, removeFile, sortFileLines, trimFileLines } = useFileStore();
    const { editorInstance } = useEditorStore();

    const handleNewFile = () => {
        addFile({
            id: Date.now().toString(),
            name: `new ${files.length + 1}`,
            content: '',
            language: 'plaintext',
            isDirty: false
        });
    };

    const handleSave = () => {
        if (activeFileId) saveFileForId(activeFileId);
    };

    const handleSaveAs = () => {
        if (activeFileId) saveFileAs(activeFileId);
    };

    const handleFind = () => editorInstance?.trigger('source', 'actions.find', null);
    const handleReplace = () => editorInstance?.trigger('source', 'editor.action.startFindReplaceAction', null);
    const handleUndo = () => editorInstance?.trigger('source', 'undo', null);
    const handleRedo = () => editorInstance?.trigger('source', 'redo', null);
    const handleClose = () => activeFileId && removeFile(activeFileId);

    return (
        <div className="flex items-center h-7 bg-[#f0f0f0] border-t border-white/50 px-1 gap-0.5 overflow-x-auto">
            <ToolIcon onClick={handleNewFile} icon={<FilePlus size={16} />} title="New" />
            <ToolIcon onClick={openFile} icon={<FolderOpen size={16} />} title="Open" />
            <ToolIcon onClick={handleSave} icon={<Save size={16} />} title="Save" />
            <ToolIcon onClick={handleSaveAs} icon={<FileUp size={16} />} title="Save As" />
            <ToolIcon onClick={handleClose} icon={<X size={16} />} title="Close" />
            <ToolIcon onClick={() => { }} icon={<Printer size={16} />} title="Print" />
            <Separator />
            <ToolIcon onClick={() => editorInstance?.focus()} icon={<Cut size={16} />} title="Cut" />
            <ToolIcon onClick={() => editorInstance?.focus()} icon={<Copy size={16} />} title="Copy" />
            <ToolIcon onClick={() => editorInstance?.focus()} icon={<Clipboard size={16} />} title="Paste" />
            <Separator />
            <ToolIcon onClick={handleUndo} icon={<Undo size={16} />} title="Undo" />
            <ToolIcon onClick={handleRedo} icon={<Redo size={16} />} title="Redo" />
            <Separator />
            <ToolIcon onClick={handleFind} icon={<Search size={16} />} title="Find" />
            <ToolIcon onClick={handleReplace} icon={<Replace size={16} />} title="Replace" />
            <Separator />
            <ToolIcon onClick={() => { }} icon={<ZoomIn size={16} />} title="Zoom In" />
            <ToolIcon onClick={() => { }} icon={<ZoomOut size={16} />} title="Zoom Out" />
            <Separator />
            <ToolIcon onClick={() => activeFileId && sortFileLines(activeFileId)} icon={<ArrowDownAZ size={16} />} title="Sort Lines" />
            <ToolIcon onClick={() => activeFileId && trimFileLines(activeFileId)} icon={<Scissors size={16} />} title="Trim Trailing Space" />
            <Separator />
            <ToolIcon onClick={() => { }} icon={<Play size={16} />} title="Run Macro" />
        </div>
    );
};

const ToolIcon = ({ onClick, icon, title }: { onClick: () => void, icon: React.ReactNode, title: string }) => (
    <button
        onClick={onClick}
        title={title}
        className="p-1 hover:bg-[#e0e0e0] hover:border hover:border-[#a0a0a0] rounded-sm text-gray-700 active:bg-gray-300 transition-colors border border-transparent"
    >
        {icon}
    </button>
);

const Separator = () => <div className="w-[1px] h-4 bg-gray-300 mx-1" />;
