import { useFileStore } from '../store/useFileStore';
import { useEditorStore } from '../store/useEditorStore';

export const StatusBar = () => {
    const { files, activeFileId } = useFileStore();
    const { cursorPosition, cursorOffset, selectionInfo } = useEditorStore();

    const activeFile = files.find(f => f.id === activeFileId);

    const length = activeFile?.content.length || 0;
    const lines = activeFile?.content.split('\n').length || 1;
    const fileType = activeFile?.language || 'Normal text file';

    return (
        <div className="h-6 bg-[#2d2d2d] border-t border-[#3c3c3c] flex items-center text-xs select-none text-[#cccccc] overflow-hidden">
            {/* Left section - file type (can be truncated) */}
            <div className="flex-shrink min-w-0 overflow-hidden">
                <StatusItem label={fileType} />
            </div>

            {/* Separator */}
            <Separator />

            {/* Middle section - stats (can be truncated) */}
            <div className="flex-shrink min-w-0 overflow-hidden flex items-center h-full">
                <StatusItem label={`length: ${length}`} />
                <StatusItem label={`lines: ${lines}`} />
            </div>

            {/* Spacer */}
            <div className="flex-1 min-w-4" />

            {/* Right section - position info (fixed, always visible) */}
            <div className="flex-shrink-0 flex items-center h-full">
                <Separator />
                <StatusItem label={`Ln: ${cursorPosition.lineNumber}`} />
                <StatusItem label={`Col: ${cursorPosition.column}`} />
                {selectionInfo ? (
                    <StatusItem label={`Sel: ${selectionInfo.chars} | ${selectionInfo.lines}`} />
                ) : (
                    <StatusItem label={`Pos: ${cursorOffset}`} />
                )}
            </div>

            {/* Separator */}
            <Separator />

            {/* Far right - encoding info (fixed, always visible) */}
            <div className="flex-shrink-0 flex items-center h-full">
                <StatusItem label="Windows (CR LF)" />
                <Separator />
                <StatusItem label="UTF-8" />
                <Separator />
                <StatusItem label="INS" className="w-10 justify-center" />
            </div>
        </div>
    );
};

interface StatusItemProps {
    label: string;
    className?: string;
}

const StatusItem = ({ label, className = '' }: StatusItemProps) => (
    <div className={`px-2 h-full flex items-center hover:bg-white/5 cursor-default whitespace-nowrap ${className}`}>
        <span className="truncate">{label}</span>
    </div>
);

const Separator = () => (
    <div className="h-3.5 w-px bg-[#5a5a5a] flex-shrink-0" />
);
