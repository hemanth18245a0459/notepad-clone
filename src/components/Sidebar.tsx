
import { useFileStore } from '../store/useFileStore';
import { useUIStore } from '../store/useUIStore';
import { FilePlus, File as FileIcon, Trash2, Pin, PinOff } from 'lucide-react';
import { clsx } from 'clsx';

export const Sidebar: React.FC = () => {
    const { files, activeFileId, setActiveFile, addFile, removeFile } = useFileStore();
    const { isSidebarPinned, isSidebarHovered, toggleSidebarPin, setSidebarHovered } = useUIStore();

    const handleAddFile = () => {
        const newFile = {
            id: Date.now().toString(),
            name: `new-${files.length + 1}.txt`,
            content: '',
            language: 'plaintext'
        };
        addFile(newFile);
    };

    // Sidebar is visible if pinned OR hovered
    const isVisible = isSidebarPinned || isSidebarHovered;

    return (
        <>
            {/* Hover trigger icon when unpinned */}
            {!isSidebarPinned && !isSidebarHovered && (
                <div className="w-8 bg-secondary/50 border-r border-border h-full flex flex-col">
                    <div
                        className="p-2 hover:bg-secondary cursor-pointer transition-colors"
                        onMouseEnter={() => setSidebarHovered(true)}
                        title="Show Explorer"
                    >
                        <FileIcon size={18} className="opacity-70 hover:opacity-100" />
                    </div>
                </div>
            )}

            {/* Main sidebar */}
            <div
                className={clsx(
                    "bg-secondary text-secondary-foreground flex flex-col border-r border-border h-full transition-all duration-200",
                    isVisible ? "w-64" : "w-0 overflow-hidden"
                )}
                onMouseEnter={() => !isSidebarPinned && setSidebarHovered(true)}
                onMouseLeave={() => !isSidebarPinned && setSidebarHovered(false)}
            >
                <div className="p-4 border-b border-border flex justify-between items-center">
                    <span className="font-semibold text-sm uppercase tracking-wider">Explorer</span>
                    <div className="flex items-center gap-1">
                        <button
                            onClick={toggleSidebarPin}
                            className={clsx(
                                "p-1 hover:bg-white/10 rounded transition-colors",
                                isSidebarPinned ? "text-primary" : "text-secondary-foreground/70"
                            )}
                            title={isSidebarPinned ? "Unpin Explorer" : "Pin Explorer"}
                        >
                            {isSidebarPinned ? <Pin size={16} /> : <PinOff size={16} />}
                        </button>
                        <button onClick={handleAddFile} className="p-1 hover:bg-white/10 rounded transition-colors" title="New File">
                            <FilePlus size={18} />
                        </button>
                    </div>
                </div>
                <div className="flex-1 overflow-y-auto py-2">
                    {files.map((file) => (
                        <div
                            key={file.id}
                            className={clsx(
                                "group flex items-center justify-between px-4 py-2 cursor-pointer text-sm transition-colors",
                                activeFileId === file.id ? "bg-primary/20 text-primary border-r-2 border-primary" : "hover:bg-white/5"
                            )}
                            onClick={() => setActiveFile(file.id)}
                        >
                            <div className="flex items-center gap-2 overflow-hidden">
                                <FileIcon size={16} className="shrink-0 opacity-70" />
                                <span className="truncate">{file.name}</span>
                            </div>
                            <button
                                onClick={(e) => { e.stopPropagation(); removeFile(file.id); }}
                                className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-400 transition-all"
                            >
                                <Trash2 size={14} />
                            </button>
                        </div>
                    ))}
                </div>
            </div>
        </>
    );
};
