import { useUIStore } from '../store/useUIStore';
import { useFileStore } from '../store/useFileStore';
import { useEditorStore } from '../store/useEditorStore';
import { X, FileText } from 'lucide-react';

export const SearchResultsPanel = () => {
    const { searchResults, isSearchResultsOpen, closeSearchResults, currentResultIndex, setCurrentResultIndex } = useUIStore();
    const { openFileByPath } = useFileStore();
    const { editorInstance } = useEditorStore();

    if (!isSearchResultsOpen) return null;

    // Group results by file but also track flat index
    let flatIndex = -1;
    const groupedResults: { path: string; results: { result: typeof searchResults[0]; flatIdx: number }[] }[] = [];

    searchResults.forEach((result) => {
        flatIndex++;
        const existing = groupedResults.find(g => g.path === result.file_path);
        if (existing) {
            existing.results.push({ result, flatIdx: flatIndex });
        } else {
            groupedResults.push({ path: result.file_path, results: [{ result, flatIdx: flatIndex }] });
        }
    });

    const handleResultClick = async (filePath: string, lineNumber: number, idx: number) => {
        setCurrentResultIndex(idx);
        try {
            await openFileByPath(filePath, lineNumber);

            // Wait a bit for the editor to load the file, then jump to line
            setTimeout(() => {
                if (editorInstance) {
                    editorInstance.revealLineInCenter(lineNumber);
                    editorInstance.setPosition({ lineNumber, column: 1 });
                    editorInstance.focus();
                }
            }, 100);
        } catch (e) {
            console.error('Failed to open file:', e);
        }
    };

    return (
        <div className="h-48 border-t border-[#a0a0a0] bg-white flex flex-col text-xs text-black">
            <div className="flex justify-between items-center bg-[#f0f0f0] px-2 py-1 border-b border-[#e0e0e0]">
                <span className="font-semibold text-black">
                    Search Results - {searchResults.length} hits
                    {currentResultIndex >= 0 && ` (${currentResultIndex + 1}/${searchResults.length})`}
                </span>
                <button onClick={closeSearchResults} className="hover:bg-[#d0d0d0] p-1 rounded text-black">
                    <X size={14} />
                </button>
            </div>
            <div className="flex-1 overflow-auto p-2">
                {groupedResults.map(({ path, results }) => (
                    <div key={path} className="mb-2">
                        <div className="flex items-center gap-1 font-semibold text-[#3399ff] bg-[#f0f0f0] px-1 py-0.5 mb-1">
                            <FileText size={12} />
                            <span>{path}</span>
                        </div>
                        {results.map(({ result, flatIdx }) => (
                            <div
                                key={flatIdx}
                                className={`pl-6 py-0.5 cursor-pointer whitespace-pre font-mono truncate ${flatIdx === currentResultIndex
                                        ? 'bg-[#3399ff] text-white'
                                        : 'hover:bg-[#e6f2ff] text-black'
                                    }`}
                                onClick={() => handleResultClick(result.file_path, result.line_number, flatIdx)}
                                title={`Line ${result.line_number}: ${result.line_content}`}
                            >
                                <span className={flatIdx === currentResultIndex ? 'text-white/80' : 'text-gray-600'}>
                                    Line {result.line_number}:
                                </span>
                                <span className="ml-2">{result.line_content}</span>
                            </div>
                        ))}
                    </div>
                ))}
                {searchResults.length === 0 && (
                    <div className="text-gray-600 italic p-4 text-center">No results found.</div>
                )}
            </div>
        </div>
    );
};
