import { useState } from 'react';
import { useUIStore } from '../store/useUIStore';
import { useFileStore } from '../store/useFileStore';
import { X } from 'lucide-react';
import { open } from '@tauri-apps/plugin-dialog';

export const ReplaceInFilesModal = () => {
    const { isReplaceInFilesOpen, closeReplaceInFiles, performReplaceInFiles } = useUIStore();
    const { activeFileId, files } = useFileStore();

    // Default directory to current file's directory if available
    const activeFile = files.find(f => f.id === activeFileId);
    const defaultDir = activeFile?.path ? activeFile.path.substring(0, activeFile.path.lastIndexOf(activeFile.path.includes('\\') ? '\\' : '/')) : '';

    const [findWhat, setFindWhat] = useState('');
    const [replaceWith, setReplaceWith] = useState('');
    const [directory, setDirectory] = useState(defaultDir);
    const [matchCase, setMatchCase] = useState(false);
    const [wholeWord, setWholeWord] = useState(false);
    const [isReplacing, setIsReplacing] = useState(false);

    if (!isReplaceInFilesOpen) return null;

    const handleBrowse = async () => {
        try {
            const selected = await open({
                directory: true,
                multiple: false,
                defaultPath: directory || undefined
            });
            if (selected && typeof selected === 'string') {
                setDirectory(selected);
            }
        } catch (error) {
            console.error('Failed to open directory picker:', error);
        }
    };

    const handleReplace = async () => {
        if (!findWhat || !directory) return;

        setIsReplacing(true);
        try {
            const result = await performReplaceInFiles(directory, findWhat, replaceWith, matchCase, wholeWord);
            const totalReplacements = result.reduce((sum: number, r: { replacements_count: number }) => sum + r.replacements_count, 0);
            alert(`Replaced ${totalReplacements} occurrences in ${result.length} files.`);
            closeReplaceInFiles();
        } catch (error) {
            console.error('Replace failed:', error);
            alert('Replace failed: ' + error);
        } finally {
            setIsReplacing(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[200]">
            <div className="bg-[#f0f0f0] border border-[#a0a0a0] shadow-xl w-[500px] text-xs text-black">
                {/* Header */}
                <div className="flex justify-between items-center bg-white px-3 py-2 border-b border-[#e0e0e0]">
                    <span className="font-semibold text-black">Replace in Files</span>
                    <button onClick={closeReplaceInFiles} className="hover:bg-[#e0e0e0] p-1 rounded text-black">
                        <X size={14} />
                    </button>
                </div>

                {/* Body */}
                <div className="p-4 flex flex-col gap-3">
                    <div className="flex items-center gap-2">
                        <label className="w-24 text-right text-black">Find what:</label>
                        <input
                            type="text"
                            className="flex-1 border border-[#a0a0a0] px-2 py-1 outline-none focus:border-[#3399ff] bg-white text-black"
                            value={findWhat}
                            onChange={(e) => setFindWhat(e.target.value)}
                            autoFocus
                        />
                    </div>

                    <div className="flex items-center gap-2">
                        <label className="w-24 text-right text-black">Replace with:</label>
                        <input
                            type="text"
                            className="flex-1 border border-[#a0a0a0] px-2 py-1 outline-none focus:border-[#3399ff] bg-white text-black"
                            value={replaceWith}
                            onChange={(e) => setReplaceWith(e.target.value)}
                        />
                    </div>

                    <div className="flex items-center gap-2">
                        <label className="w-24 text-right text-black">Directory:</label>
                        <div className="flex-1 flex gap-1">
                            <input
                                type="text"
                                className="flex-1 border border-[#a0a0a0] px-2 py-1 outline-none focus:border-[#3399ff] bg-white text-black"
                                value={directory}
                                onChange={(e) => setDirectory(e.target.value)}
                            />
                            <button
                                onClick={handleBrowse}
                                className="px-2 border border-[#a0a0a0] bg-[#e0e0e0] hover:bg-[#d0d0d0] text-black"
                                title="Browse..."
                            >
                                ...
                            </button>
                        </div>
                    </div>

                    <div className="flex gap-4 ml-24 pl-2">
                        <label className="flex items-center gap-1 cursor-pointer select-none text-black">
                            <input
                                type="checkbox"
                                checked={matchCase}
                                onChange={(e) => setMatchCase(e.target.checked)}
                            />
                            Match case
                        </label>
                        <label className="flex items-center gap-1 cursor-pointer select-none text-black">
                            <input
                                type="checkbox"
                                checked={wholeWord}
                                onChange={(e) => setWholeWord(e.target.checked)}
                            />
                            Match whole word only
                        </label>
                    </div>
                </div>

                {/* Footer */}
                <div className="flex justify-end gap-2 p-3 bg-[#e0e0e0] border-t border-[#c0c0c0]">
                    <button
                        onClick={handleReplace}
                        disabled={!findWhat || !directory || isReplacing}
                        className="px-6 py-1 bg-[#e0e0e0] border border-[#a0a0a0] hover:bg-[#d0d0d0] hover:border-[#808080] disabled:opacity-50 text-black"
                    >
                        {isReplacing ? 'Replacing...' : 'Replace All'}
                    </button>
                    <button
                        onClick={closeReplaceInFiles}
                        className="px-6 py-1 bg-[#e0e0e0] border border-[#a0a0a0] hover:bg-[#d0d0d0] hover:border-[#808080] text-black"
                    >
                        Cancel
                    </button>
                </div>
            </div>
        </div>
    );
};
