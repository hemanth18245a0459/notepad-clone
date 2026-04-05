import { useState } from 'react';
import { useEditorStore } from '../store/useEditorStore';

interface CharacterPanelProps {
    isOpen: boolean;
    onClose: () => void;
}

const SPECIAL_CHARACTERS = {
    'Currency': ['€', '£', '¥', '¢', '₹', '₽', '₿', '₩', '฿', '₫'],
    'Math': ['±', '×', '÷', '≠', '≤', '≥', '≈', '∞', '√', '∑', 'π', 'Δ', '∫', '∂', '∏'],
    'Symbols': ['©', '®', '™', '§', '¶', '†', '‡', '•', '°', '№'],
    'Arrows': ['←', '→', '↑', '↓', '↔', '↕', '⇐', '⇒', '⇑', '⇓', '⇔'],
    'Greek': ['α', 'β', 'γ', 'δ', 'ε', 'θ', 'λ', 'μ', 'σ', 'ω', 'Ω', 'Σ', 'Π', 'Φ'],
    'Punctuation': ['«', '»', '‹', '›', '„', '\u201C', '\u201D', '\u2018', '\u2019', '…', '—', '–', '·'],
    'Fractions': ['½', '⅓', '⅔', '¼', '¾', '⅛', '⅜', '⅝', '⅞'],
    'Emoji': ['😀', '😎', '👍', '❤️', '⭐', '✓', '✗', '⚠️', '💡', '🔥'],
};

export const CharacterPanel = ({ isOpen, onClose }: CharacterPanelProps) => {
    const { editorInstance } = useEditorStore();
    const [selectedCategory, setSelectedCategory] = useState<string>('Symbols');

    const insertCharacter = (char: string) => {
        if (editorInstance) {
            editorInstance.focus();
            editorInstance.trigger('source', 'type', { text: char });
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[1000]" onClick={onClose}>
            <div
                className="bg-white rounded-lg shadow-xl w-[450px] max-h-[400px] overflow-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="bg-[#3399ff] text-white px-4 py-2 flex justify-between items-center">
                    <h2 className="font-semibold text-sm">Insert Special Character</h2>
                    <button onClick={onClose} className="hover:bg-white/20 rounded px-2">×</button>
                </div>

                <div className="flex border-b overflow-x-auto">
                    {Object.keys(SPECIAL_CHARACTERS).map(category => (
                        <button
                            key={category}
                            className={`px-3 py-2 text-xs text-black hover:bg-gray-100 whitespace-nowrap ${selectedCategory === category ? 'bg-gray-200 border-b-2 border-blue-500 font-semibold' : ''}`}
                            onClick={() => setSelectedCategory(category)}
                        >
                            {category}
                        </button>
                    ))}
                </div>

                <div className="p-4 grid grid-cols-10 gap-1 overflow-y-auto max-h-[250px]">
                    {SPECIAL_CHARACTERS[selectedCategory as keyof typeof SPECIAL_CHARACTERS]?.map((char, i) => (
                        <button
                            key={i}
                            className="w-8 h-8 text-lg text-black border border-gray-300 rounded hover:bg-blue-100 hover:border-blue-400 transition-colors bg-white"
                            onClick={() => insertCharacter(char)}
                            title={`U+${char.charCodeAt(0).toString(16).toUpperCase()}`}
                        >
                            {char}
                        </button>
                    ))}
                </div>

                <div className="border-t px-4 py-2 text-xs text-gray-500">
                    Click a character to insert at cursor position
                </div>
            </div>
        </div>
    );
};
