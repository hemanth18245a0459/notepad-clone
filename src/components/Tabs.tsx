
import { useFileStore } from '../store/useFileStore';
import { X } from 'lucide-react';
import { clsx } from 'clsx';

export const Tabs: React.FC = () => {
    const { files, activeFileId, setActiveFile, removeFile, addFile } = useFileStore();

    // Double-click on empty area creates a new file
    const handleDoubleClick = (e: React.MouseEvent) => {
        // Only trigger if clicking on the container itself, not on a tab
        if (e.target === e.currentTarget) {
            const newId = Date.now().toString();
            const newFileNumber = files.filter(f => f.name.startsWith('new ')).length + 1;
            addFile({
                id: newId,
                name: `new ${newFileNumber}`,
                content: '',
                language: 'plaintext',
                isDirty: false
            });
        }
    };

    if (files.length === 0) {
        // Show empty tab bar that still allows double-click
        return (
            <div
                className="flex bg-secondary/50 border-b border-border h-10 cursor-default"
                onDoubleClick={handleDoubleClick}
            />
        );
    }

    return (
        <div
            className="flex bg-secondary/50 border-b border-border overflow-x-auto no-scrollbar"
            onDoubleClick={handleDoubleClick}
        >
            {files.map((file) => (
                <div
                    key={file.id}
                    className={clsx(
                        "flex items-center gap-2 px-3 py-2 min-w-[120px] max-w-[200px] text-sm border-r border-border cursor-pointer select-none group shrink-0",
                        activeFileId === file.id ? "bg-background text-primary border-t-2 border-t-primary" : "bg-secondary hover:bg-white/5 text-muted-foreground"
                    )}
                    onClick={() => setActiveFile(file.id)}
                >
                    <span className="truncate flex-1">
                        {file.isDirty && <span className="text-red-400 mr-0.5">*</span>}
                        {file.name}
                    </span>
                    <button
                        onClick={(e) => { e.stopPropagation(); removeFile(file.id); }}
                        className="opacity-0 group-hover:opacity-100 hover:bg-white/10 rounded p-0.5 transition-all"
                    >
                        <X size={14} />
                    </button>
                </div>
            ))}
        </div>
    );
};
