import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface File {
    id: string;
    name: string;
    path?: string;
    content: string;
    language: string;
    isDirty?: boolean;
    isReadOnly?: boolean;
}

interface FileStore {
    files: File[];
    activeFileId: string | null;
    addFile: (file: File) => void;
    removeFile: (id: string) => void;
    setActiveFile: (id: string) => void;
    updateFileContent: (id: string, content: string) => void;
    updateFile: (id: string, updates: Partial<File>) => void;
    sortFileLines: (id: string) => void;
    trimFileLines: (id: string) => void;
    closeAllFiles: () => void;
    renameFile: (id: string, newName: string) => void;
    toggleReadOnly: (id: string) => void;
    openFileByPath: (path: string, lineNumber?: number) => Promise<void>;
}

export const useFileStore = create<FileStore>()(
    persist(
        (set) => ({
            files: [
                { id: '1', name: 'untitled.txt', content: 'Welcome to Notepad++ Clone!', language: 'plaintext' }
            ],
            activeFileId: '1',
            addFile: (file) => set((state) => ({
                files: [...state.files, file],
                activeFileId: file.id
            })),
            removeFile: (id) => set((state) => {
                const newFiles = state.files.filter((f) => f.id !== id);
                return {
                    files: newFiles,
                    activeFileId: state.activeFileId === id ? (newFiles.length > 0 ? newFiles[0].id : null) : state.activeFileId
                };
            }),
            setActiveFile: (id) => set({ activeFileId: id }),
            updateFileContent: (id, content) => set((state) => ({
                files: state.files.map((f) => f.id === id ? { ...f, content, isDirty: true } : f)
            })),
            updateFile: (id, updates) => set((state) => ({
                files: state.files.map((f) => f.id === id ? { ...f, ...updates } : f)
            })),
            sortFileLines: (id) => set((state) => ({
                files: state.files.map((f) => {
                    if (f.id === id) {
                        const sorted = f.content.split('\n').sort((a, b) => a.localeCompare(b)).join('\n');
                        return { ...f, content: sorted, isDirty: true };
                    }
                    return f;
                })
            })),
            trimFileLines: (id) => set((state) => ({
                files: state.files.map((f) => {
                    if (f.id === id) {
                        const trimmed = f.content.split('\n').map(l => l.trimEnd()).join('\n');
                        return { ...f, content: trimmed, isDirty: true };
                    }
                    return f;
                })
            })),
            closeAllFiles: () => set({ files: [], activeFileId: null }),
            renameFile: (id, newName) => set((state) => ({
                files: state.files.map((f) => f.id === id ? { ...f, name: newName } : f)
            })),
            toggleReadOnly: (id) => set((state) => ({
                files: state.files.map((f) => f.id === id ? { ...f, isReadOnly: !f.isReadOnly } : f)
            })),
            openFileByPath: async (path, _lineNumber) => {
                const state = useFileStore.getState();
                // Check if file is already open
                const existingFile = state.files.find(f => f.path === path);
                if (existingFile) {
                    set({ activeFileId: existingFile.id });
                    // Jump to line will be handled by the caller using editorInstance
                    return;
                }

                // Read file from disk using Tauri
                try {
                    // @ts-ignore - Tauri internals
                    const content = await window.__TAURI_INTERNALS__.invoke('plugin:fs|read_text_file', { path });
                    const fileName = path.split(/[\\/]/).pop() || 'unknown';
                    const extension = fileName.split('.').pop()?.toLowerCase() || '';

                    // Determine language from extension
                    const languageMap: Record<string, string> = {
                        'js': 'javascript', 'jsx': 'javascript', 'ts': 'typescript', 'tsx': 'typescript',
                        'py': 'python', 'rs': 'rust', 'go': 'go', 'java': 'java', 'c': 'c', 'cpp': 'cpp',
                        'h': 'c', 'hpp': 'cpp', 'css': 'css', 'html': 'html', 'htm': 'html',
                        'json': 'json', 'xml': 'xml', 'md': 'markdown', 'yaml': 'yaml', 'yml': 'yaml',
                        'sql': 'sql', 'sh': 'shell', 'bash': 'shell', 'toml': 'toml'
                    };
                    const language = languageMap[extension] || 'plaintext';

                    const newFile: File = {
                        id: Date.now().toString(),
                        name: fileName,
                        path: path,
                        content: content as string,
                        language,
                        isDirty: false
                    };

                    set((state) => ({
                        files: [...state.files, newFile],
                        activeFileId: newFile.id
                    }));
                } catch (e) {
                    console.error('Failed to open file:', e);
                    throw e;
                }
            },
        }),
        {
            name: 'notepad-clone-storage',
        }
    )
);
