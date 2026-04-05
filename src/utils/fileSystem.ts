import { open, save, message } from '@tauri-apps/plugin-dialog';
import { readTextFile, writeTextFile, rename, readDir } from '@tauri-apps/plugin-fs';
import { useFileStore } from '../store/useFileStore';

export const openFile = async () => {
    try {
        const selected = await open({
            multiple: false,
            filters: [{
                name: 'Text Files',
                extensions: ['txt', 'md', 'js', 'ts', 'tsx', 'jsx', 'json', 'css', 'html', 'rs', 'py', 'java', 'c', 'cpp']
            }]
        });

        if (selected && typeof selected === 'string') {
            const content = await readTextFile(selected);
            const name = selected.split(/[\\/]/).pop() || 'unknown';

            useFileStore.getState().addFile({
                id: selected, // Use path as ID for simplicity
                name,
                path: selected,
                content,
                language: 'plaintext', // TODO: auto-detect
                isDirty: false
            });
        }
    } catch (err) {
        console.error('Failed to open file:', err);
        await message(`Failed to open file: ${err}`, { kind: 'error' });
    }
};

export const saveFileForId = async (id: string) => {
    const file = useFileStore.getState().files.find(f => f.id === id);
    if (!file) return;

    try {
        let path = file.path;
        if (!path) {
            path = await save({
                defaultPath: file.name.endsWith('.txt') ? file.name : `${file.name}.txt`,
                filters: [{
                    name: 'Text Files',
                    extensions: ['txt', 'md', 'js', 'ts', 'tsx', 'jsx', 'json', 'css', 'html', 'rs', 'py', 'java', 'c', 'cpp']
                }]
            }) || undefined;
        }

        if (path) {
            await writeTextFile(path, file.content);
            // Update file state to clean
            useFileStore.getState().updateFile(file.id, { path, name: path.split(/[\\/]/).pop(), isDirty: false });
        }
    } catch (err) {
        console.error('Failed to save file:', err);
        await message(`Failed to save file: ${err}`, { kind: 'error' });
    }
};

export const saveFileAs = async (id: string) => {
    const file = useFileStore.getState().files.find(f => f.id === id);
    if (!file) return;

    try {
        const path = await save({
            defaultPath: file.path || file.name,
            filters: [{
                name: 'Text Files',
                extensions: ['txt', 'md', 'js', 'ts', 'tsx', 'jsx', 'json', 'css', 'html', 'rs', 'py', 'java', 'c', 'cpp']
            }]
        });

        if (path) {
            await writeTextFile(path, file.content);
            useFileStore.getState().updateFile(file.id, { path, name: path.split(/[\\/]/).pop(), isDirty: false });
        }
    } catch (err) {
        console.error('Failed to save file as:', err);
        await message(`Failed to save file as: ${err}`, { kind: 'error' });
    }
};

export const reloadFromDisk = async (id: string) => {
    const file = useFileStore.getState().files.find(f => f.id === id);
    if (!file || !file.path) return;

    try {
        const content = await readTextFile(file.path);
        useFileStore.getState().updateFile(file.id, { content, isDirty: false });
    } catch (err) {
        await message(`Failed to reload file: ${err}`, { kind: 'error' });
    }
};

import { invoke } from '@tauri-apps/api/core';

export const openContainingFolder = async (id: string) => {
    const file = useFileStore.getState().files.find(f => f.id === id);
    console.log('openContainingFolder called for id:', id, 'File found:', !!file, 'Path:', file?.path);
    if (!file || !file.path) {
        console.warn('openContainingFolder aborted: Missing file or path');
        return;
    }

    try {
        // Detect separator from the actual path
        const separator = file.path.includes('\\') ? '\\' : '/';
        const dir = file.path.substring(0, file.path.lastIndexOf(separator));
        console.log(`Opening folder: ${dir} for file: ${file.path}`);
        await invoke('open_folder', { path: dir });
    } catch (err) {
        console.error('Failed to open folder:', err);
        await message(`Failed to open folder: ${err}`, { kind: 'error' });
    }
};

export const openInDefaultViewer = async (id: string) => {
    const file = useFileStore.getState().files.find(f => f.id === id);
    if (!file || !file.path) return;

    try {
        await invoke('open_file_in_default_viewer', { path: file.path });
    } catch (err) {
        await message(`Failed to open file in default viewer: ${err}`, { kind: 'error' });
    }
};

export const openFolderAsWorkspace = async () => {
    try {
        const selected = await open({
            directory: true,
            multiple: false,
            recursive: true
        });

        if (selected && typeof selected === 'string') {
            // Should prompt to clear current workspace?
            // For now, let's just add files

            const entries = await readDir(selected);
            for (const entry of entries) {
                if (entry.isFile) {
                    // Basic filtering for text files?
                    // Or just add everything?
                    // Let's add only common text extensions for now to avoid binary spam
                    const name = entry.name;
                    const ext = name.split('.').pop()?.toLowerCase();
                    const allowedExts = ['txt', 'md', 'js', 'ts', 'tsx', 'jsx', 'json', 'css', 'html', 'rs', 'py', 'java', 'c', 'cpp', 'yml', 'yaml', 'toml', 'xml', 'sh', 'bat'];

                    if (ext && allowedExts.includes(ext)) {
                        try {
                            const path = `${selected}/${entry.name}`; // TODO: Handle path separator safely
                            const content = await readTextFile(path);
                            useFileStore.getState().addFile({
                                id: path,
                                name,
                                path,
                                content,
                                language: 'plaintext',
                                isDirty: false
                            });
                        } catch (e) {
                            console.log('Skipping file:', name, e);
                        }
                    }
                }
            }
        }
    } catch (err) {
        await message(`Failed to open workspace: ${err}`, { kind: 'error' });
    }
};

export const renameFileOnDisk = async (id: string, newName: string) => {
    const file = useFileStore.getState().files.find(f => f.id === id);
    if (!file) return;

    if (!file.path) {
        // Just rename in store if not saved yet
        useFileStore.getState().renameFile(id, newName);
        return;
    }

    try {
        const separator = navigator.userAgent.includes('Win') ? '\\' : '/';
        const dir = file.path.substring(0, file.path.lastIndexOf(separator));
        const newPath = `${dir}${separator}${newName}`;

        await rename(file.path, newPath);
        useFileStore.getState().updateFile(id, { path: newPath, name: newName });
    } catch (err) {
        await message(`Failed to rename file: ${err}`, { kind: 'error' });
    }
};

export const saveSession = async () => {
    try {
        const path = await save({
            filters: [{
                name: 'Notepad Clone Session',
                extensions: ['session', 'json']
            }]
        });

        if (!path) return;

        const state = useFileStore.getState();
        const sessionData = {
            files: state.files.map(f => f.path).filter(p => p), // Only save saved files
            activeFile: state.files.find(f => f.id === state.activeFileId)?.path
        };

        await writeTextFile(path, JSON.stringify(sessionData, null, 2));
    } catch (err) {
        await message(`Failed to save session: ${err}`, { kind: 'error' });
    }
};

export const loadSession = async () => {
    try {
        const selected = await open({
            multiple: false,
            filters: [{
                name: 'Notepad Clone Session',
                extensions: ['session', 'json']
            }]
        });

        if (!selected || typeof selected !== 'string') return;

        const content = await readTextFile(selected);
        const sessionData = JSON.parse(content);

        if (sessionData.files && Array.isArray(sessionData.files)) {
            // Close multiple documents? Maybe prompt? For now, we append to current workspace or we could close all.
            // Notepad++ usually loads session into current.

            for (const path of sessionData.files) {
                if (typeof path === 'string') {
                    try {
                        const fileContent = await readTextFile(path);
                        const name = path.split(/[\\/]/).pop() || 'unknown';
                        useFileStore.getState().addFile({
                            id: path,
                            name,
                            path: path,
                            content: fileContent,
                            language: 'plaintext',
                            isDirty: false
                        });
                    } catch (e) {
                        console.error(`Failed to load file from session: ${path}`, e);
                    }
                }
            }
        }
    } catch (err) {
        await message(`Failed to load session: ${err}`, { kind: 'error' });
    }
};
