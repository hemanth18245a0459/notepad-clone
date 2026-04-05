
import { useRef, useEffect, useState } from 'react';
import Editor, { type OnMount } from '@monaco-editor/react';
import type { editor } from 'monaco-editor';
import { useFileStore } from '../store/useFileStore';
import { useEditorStore } from '../store/useEditorStore';
import { EditorContextMenu } from './EditorContextMenu';

// Global reference to editor instance (avoids Zustand state sync issues)
let globalEditorRef: editor.IStandaloneCodeEditor | null = null;
export const getGlobalEditor = () => globalEditorRef;

export const EditorArea: React.FC = () => {
    const { files, activeFileId, updateFileContent } = useFileStore();
    const { setEditorInstance, setCursorPosition, setCursorOffset, setSelectionInfo, toggleBookmark, updateBookmarkDecorations } = useEditorStore();
    const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);

    // Context menu state
    const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);

    const activeFile = files.find(f => f.id === activeFileId);

    // Update decorations when file changes
    useEffect(() => {
        if (activeFileId && editorRef.current) {
            console.log('[Editor Debug] Updating decorations for file:', activeFileId);
            updateBookmarkDecorations(activeFileId);
        }
    }, [activeFileId, updateBookmarkDecorations]);

    const handleEditorDidMount: OnMount = (editor, monaco) => {
        editorRef.current = editor;
        globalEditorRef = editor; // Store globally
        setEditorInstance(editor);
        console.log('[Editor Debug] Editor mounted and stored globally');

        editor.onDidChangeCursorPosition((e) => {
            setCursorPosition({
                lineNumber: e.position.lineNumber,
                column: e.position.column
            });
            // Calculate and set cursor offset (Pos)
            const model = editor.getModel();
            if (model) {
                const offset = model.getOffsetAt(e.position);
                setCursorOffset(offset);
            }
        });

        // Track selection changes for status bar
        editor.onDidChangeCursorSelection(() => {
            const selection = editor.getSelection();
            if (selection && !selection.isEmpty()) {
                const model = editor.getModel();
                if (model) {
                    const selectedText = model.getValueInRange(selection);
                    const selChars = selectedText.length;
                    const selLines = selectedText.split('\n').length;
                    setSelectionInfo({ chars: selChars, lines: selLines });
                }
            } else {
                setSelectionInfo(null);
            }
        });

        // Custom context menu - intercept right-click
        editor.onContextMenu((e) => {
            e.event.preventDefault();
            e.event.stopPropagation();
            setContextMenu({ x: e.event.posx, y: e.event.posy });
        });

        // Click on line decorations margin or line numbers to toggle bookmark
        editor.onMouseDown((e) => {
            // Check if click is on the line decorations margin (right of line numbers)
            if (e.target.type === monaco.editor.MouseTargetType.GUTTER_LINE_DECORATIONS ||
                e.target.type === monaco.editor.MouseTargetType.GUTTER_LINE_NUMBERS) {
                const lineNumber = e.target.position?.lineNumber;
                if (lineNumber && activeFileId) {
                    toggleBookmark(activeFileId, lineNumber);
                }
            }
        });

        // Register Custom Keybindings to match Notepad++
        // Ctrl+D: Duplicate Line
        editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyD, () => {
            editor.trigger('source', 'editor.action.copyLinesDownAction', null);
        });

        // Ctrl+Shift+K: Delete Line (Standard VSCode/Monaco, but ensure it's mapped)
        editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.KeyK, () => {
            editor.trigger('source', 'editor.action.deleteLines', null);
        });

        // Ctrl+I: Split Lines (Notepad++ shortcut, Monaco default is different)
        editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyI, () => {
            editor.trigger('source', 'type', { text: '\n' });
        });

        // Ctrl+J: Join Lines
        editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyJ, () => {
            editor.trigger('source', 'editor.action.joinLines', null);
        });

        // Ctrl+Alt+Enter: Insert Blank Line Above
        editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyMod.Alt | monaco.KeyCode.Enter, () => {
            editor.trigger('source', 'editor.action.insertLineBefore', null);
        });

        // Ctrl+Alt+Shift+Enter: Insert Blank Line Below (Custom mapping for NP++ parity request)
        editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyMod.Alt | monaco.KeyMod.Shift | monaco.KeyCode.Enter, () => {
            editor.trigger('source', 'editor.action.insertLineAfter', null);
        });

        // Alt+Up: Move Line Up
        editor.addCommand(monaco.KeyMod.Alt | monaco.KeyCode.UpArrow, () => {
            editor.trigger('source', 'editor.action.moveLinesUpAction', null);
        });

        // Alt+Down: Move Line Down
        editor.addCommand(monaco.KeyMod.Alt | monaco.KeyCode.DownArrow, () => {
            editor.trigger('source', 'editor.action.moveLinesDownAction', null);
        });
    };

    if (!activeFile) {
        return (
            <div className="flex-1 flex items-center justify-center text-muted-foreground">
                <p>No file open</p>
            </div>
        );
    }

    return (
        <div className="flex-1 flex flex-col min-h-0 bg-background">
            <Editor
                height="100%"
                theme="vs-dark"
                path={activeFile.id}
                defaultLanguage={activeFile.language}
                value={activeFile.content}
                onMount={handleEditorDidMount}
                onChange={(value) => updateFileContent(activeFile.id, value || '')}
                loading={
                    <div className="flex-1 flex items-center justify-center bg-[#1e1e1e] text-gray-400">
                        <div className="flex flex-col items-center gap-3">
                            <div className="w-8 h-8 border-2 border-gray-600 border-t-[#007acc] rounded-full animate-spin" />
                            <span className="text-sm">Loading editor...</span>
                        </div>
                    </div>
                }
                options={{
                    minimap: { enabled: true },
                    fontSize: 14,
                    wordWrap: 'on',
                    automaticLayout: true,
                    padding: { top: 16 },
                    links: true,
                    readOnly: activeFile.isReadOnly,
                    glyphMargin: false, // Disable glyph margin (left of line numbers)
                    lineDecorationsWidth: 14, // Space for bookmarks (right of line numbers)
                    lineNumbersMinChars: 3,
                    contextmenu: false, // Disable Monaco's default context menu
                    // Performance optimizations
                    renderWhitespace: 'none',
                    renderControlCharacters: false,
                    renderLineHighlight: 'line',
                    scrollBeyondLastLine: false,
                    smoothScrolling: true,
                    cursorBlinking: 'smooth',
                    cursorSmoothCaretAnimation: 'on',
                }}
                className="flex-1"
            />

            {/* Custom Context Menu */}
            {contextMenu && (
                <EditorContextMenu
                    x={contextMenu.x}
                    y={contextMenu.y}
                    onClose={() => setContextMenu(null)}
                />
            )}
        </div>
    );
};
