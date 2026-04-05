import { useState } from 'react';
import { useEditorStore } from '../store/useEditorStore';

interface ColumnEditorProps {
    isOpen: boolean;
    onClose: () => void;
}

export const ColumnEditor = ({ isOpen, onClose }: ColumnEditorProps) => {
    const { editorInstance } = useEditorStore();
    const [mode, setMode] = useState<'text' | 'number'>('text');

    // Text Mode State
    const [textToInsert, setTextToInsert] = useState('');

    // Number Mode State
    const [initialNumber, setInitialNumber] = useState(0);
    const [increaseBy, setIncreaseBy] = useState(1);
    const [repeat, setRepeat] = useState(1);
    const [format, setFormat] = useState<'Dec' | 'Hex' | 'Bin' | 'Oct'>('Dec');
    const [leadingZeros, setLeadingZeros] = useState(false);

    const handleInsert = () => {
        if (!editorInstance) return;

        const selections = editorInstance.getSelections();
        if (!selections || selections.length === 0) return;

        // Sort selections by start line number to ensure order
        const sortedSelections = [...selections].sort((a, b) => a.startLineNumber - b.startLineNumber);

        editorInstance.executeEdits('column-editor', sortedSelections.map((selection, index) => {
            let text = '';

            if (mode === 'text') {
                text = textToInsert;
            } else {
                // Calculate number for this position
                // Logic: 
                // index 0..repeat-1 -> num = initial
                // index repeat..2*repeat-1 -> num = initial + increase
                const step = Math.floor(index / repeat);
                const num = initialNumber + (step * increaseBy);

                if (format === 'Dec') text = num.toString(10);
                else if (format === 'Hex') text = num.toString(16).toUpperCase();
                else if (format === 'Oct') text = num.toString(8);
                else if (format === 'Bin') text = num.toString(2);

                if (leadingZeros && mode === 'number') {
                    // Simple leading zero logic: pad to length of max number
                    // Or typically in Notepad++ it might mean preserve width
                    // For now, let's just leave it simple or maybe pad to 2-3 chars if small
                }
            }

            return {
                range: selection,
                text: text,
                forceMoveMarkers: true
            };
        }));

        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[1000]" onClick={onClose}>
            <div
                className="bg-white rounded-lg shadow-xl w-[400px] overflow-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="bg-[#3399ff] text-white px-4 py-2 flex justify-between items-center">
                    <h2 className="font-semibold text-sm">Column Editor</h2>
                    <button onClick={onClose} className="hover:bg-white/20 rounded px-2">×</button>
                </div>

                <div className="p-4">
                    <div className="flex mb-4 border-b">
                        <button
                            className={`px-4 py-2 text-sm ${mode === 'text' ? 'text-blue-600 border-b-2 border-blue-600 font-medium' : 'text-gray-500 hover:text-gray-700'}`}
                            onClick={() => setMode('text')}
                        >
                            Text to Insert
                        </button>
                        <button
                            className={`px-4 py-2 text-sm ${mode === 'number' ? 'text-blue-600 border-b-2 border-blue-600 font-medium' : 'text-gray-500 hover:text-gray-700'}`}
                            onClick={() => setMode('number')}
                        >
                            Number to Insert
                        </button>
                    </div>

                    {mode === 'text' ? (
                        <div className="mb-4">
                            <label className="block text-xs font-medium text-gray-700 mb-1">Text to insert:</label>
                            <textarea
                                className="w-full border rounded p-2 text-sm focus:border-blue-500 focus:outline-none bg-white text-black"
                                rows={3}
                                value={textToInsert}
                                onChange={(e) => setTextToInsert(e.target.value)}
                                autoFocus
                            />
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 gap-4 mb-4">
                            <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1">Initial number:</label>
                                <input
                                    type="number"
                                    className="w-full border rounded p-1 text-sm bg-white text-black"
                                    value={initialNumber}
                                    onChange={(e) => setInitialNumber(parseInt(e.target.value) || 0)}
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1">Increase by:</label>
                                <input
                                    type="number"
                                    className="w-full border rounded p-1 text-sm bg-white text-black"
                                    value={increaseBy}
                                    onChange={(e) => setIncreaseBy(parseInt(e.target.value) || 0)}
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1">Repeat:</label>
                                <input
                                    type="number"
                                    className="w-full border rounded p-1 text-sm bg-white text-black"
                                    value={repeat}
                                    min={1}
                                    onChange={(e) => setRepeat(Math.max(1, parseInt(e.target.value) || 1))}
                                />
                            </div>
                            <div className="col-span-2">
                                <label className="block text-xs font-medium text-gray-700 mb-2">Format:</label>
                                <div className="flex gap-3 text-sm text-black">
                                    {['Dec', 'Hex', 'Oct', 'Bin'].map((fmt) => (
                                        <label key={fmt} className="flex items-center gap-1 cursor-pointer">
                                            <input
                                                type="radio"
                                                name="format"
                                                checked={format === fmt}
                                                onChange={() => setFormat(fmt as any)}
                                            />
                                            {fmt}
                                        </label>
                                    ))}
                                </div>
                                <div className="mt-2 text-sm text-black">
                                    <label className="flex items-center gap-1 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={leadingZeros}
                                            onChange={(e) => setLeadingZeros(e.target.checked)}
                                        />
                                        Leading zeros
                                    </label>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="flex justify-end gap-2 pt-2 border-t mt-2">
                        <button
                            className="px-4 py-1.5 text-sm bg-gray-200 hover:bg-gray-300 rounded text-black"
                            onClick={onClose}
                        >
                            Cancel
                        </button>
                        <button
                            className="px-4 py-1.5 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded"
                            onClick={handleInsert}
                        >
                            OK
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
