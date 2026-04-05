import { useClipboardStore } from '../store/useClipboardStore';
import { useEditorStore } from '../store/useEditorStore';

interface ClipboardHistoryPanelProps {
    isOpen: boolean;
    onClose: () => void;
}

export const ClipboardHistoryPanel = ({ isOpen, onClose }: ClipboardHistoryPanelProps) => {
    const { history, removeItem, clearHistory } = useClipboardStore();
    const { editorInstance } = useEditorStore();

    const handlePaste = (text: string) => {
        if (editorInstance) {
            editorInstance.focus();
            const selection = editorInstance.getSelection();
            if (selection) {
                editorInstance.executeEdits('clipboard-history', [{
                    range: selection,
                    text: text,
                    forceMoveMarkers: true
                }]);
            }
        }
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed top-0 right-0 bottom-0 w-80 bg-white shadow-xl z-[1000] border-l border-gray-200 flex flex-col transform transition-transform duration-200 ease-in-out">
            <div className="bg-[#3399ff] text-white px-4 py-2 flex justify-between items-center shrink-0">
                <h2 className="font-semibold text-sm">Clipboard History</h2>
                <button onClick={onClose} className="hover:bg-white/20 rounded px-2">×</button>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-2">
                {history.length === 0 ? (
                    <div className="text-gray-500 text-sm text-center py-4">
                        History is empty
                    </div>
                ) : (
                    history.map((item) => (
                        <div key={item.id} className="bg-gray-50 border rounded group hover:border-blue-400 transition-colors">
                            <div
                                className="p-2 text-xs font-mono text-gray-700 cursor-pointer hover:bg-gray-100 whitespace-pre-wrap max-h-20 overflow-hidden text-ellipsis"
                                onClick={() => handlePaste(item.text)}
                                title="Click to paste"
                            >
                                {item.text}
                            </div>
                            <div className="px-2 py-1 bg-gray-100 border-t flex justify-between items-center">
                                <span className="text-[10px] text-gray-400">
                                    {new Date(item.timestamp).toLocaleTimeString()}
                                </span>
                                <button
                                    className="text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        removeItem(item.id);
                                    }}
                                >
                                    <span className="sr-only">Delete</span>
                                    ×
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {history.length > 0 && (
                <div className="p-2 border-t shrink-0">
                    <button
                        className="w-full py-1.5 text-xs text-red-600 border border-red-200 rounded hover:bg-red-50"
                        onClick={clearHistory}
                    >
                        Clear History
                    </button>
                </div>
            )}
        </div>
    );
};
