import React, { useState, useEffect, useRef } from 'react';
import { X, ChevronDown, ArrowUpDown } from 'lucide-react';
import { getGlobalEditor } from './EditorArea';
import { useFileStore } from '../store/useFileStore';
import { useUIStore } from '../store/useUIStore';

type TabType = 'find' | 'replace' | 'findInFiles' | 'findInProjects' | 'mark';
type SearchMode = 'normal' | 'extended' | 'regex';

interface FindReplaceDialogProps {
    isOpen: boolean;
    onClose: () => void;
    initialTab?: TabType;
}

export const FindReplaceDialog: React.FC<FindReplaceDialogProps> = ({
    isOpen,
    onClose,
    initialTab = 'find'
}) => {
    const [activeTab, setActiveTab] = useState<TabType>(initialTab);
    const [findText, setFindText] = useState('');
    const [replaceText, setReplaceText] = useState('');
    const [filters, setFilters] = useState('');
    const [directory, setDirectory] = useState('');

    // Options
    const [backwardDirection, setBackwardDirection] = useState(false);
    const [matchWholeWord, setMatchWholeWord] = useState(false);
    const [matchCase, setMatchCase] = useState(false);
    const [wrapAround, setWrapAround] = useState(true);
    const [inSelection, setInSelection] = useState(false);
    const [inAllSubFolders, setInAllSubFolders] = useState(true);
    const [inHiddenFolders, setInHiddenFolders] = useState(false);

    // Mark options
    const [bookmarkLine, setBookmarkLine] = useState(false);
    const [purgeForEachSearch, setPurgeForEachSearch] = useState(false);

    // Project Panels
    const [projectPanel1, setProjectPanel1] = useState(false);
    const [projectPanel2, setProjectPanel2] = useState(false);
    const [projectPanel3, setProjectPanel3] = useState(false);

    // Search Mode
    const [searchMode, setSearchMode] = useState<SearchMode>('normal');
    const [dotMatchesNewline, setDotMatchesNewline] = useState(false);

    // 2 find buttons mode
    const [twoButtonsMode, setTwoButtonsMode] = useState(false);

    // Transparency
    const [transparencyEnabled, setTransparencyEnabled] = useState(true);
    const [transparencyOnFocus, setTransparencyOnFocus] = useState(true);
    const [transparencyLevel, setTransparencyLevel] = useState(70);
    const [isFocused, setIsFocused] = useState(true);

    // Result count - will be used when Find logic is implemented
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const [_resultCount, _setResultCount] = useState<number | null>(null);

    // Status message for find feedback (e.g., "Find: Can't find the text "X" in entire file")
    const [statusMessage, setStatusMessage] = useState('');

    // Drag state
    const [position, setPosition] = useState({ x: 0, y: 60 });
    const [isDragging, setIsDragging] = useState(false);
    const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
    const [hasInitializedPosition, setHasInitializedPosition] = useState(false);

    const findInputRef = useRef<HTMLInputElement>(null);
    const dialogRef = useRef<HTMLDivElement>(null);

    // Will be used for Find in All Opened Documents
    const { files, activeFileId } = useFileStore();
    const { setSearchResults } = useUIStore();

    // Get dialog title based on active tab
    const getDialogTitle = () => {
        switch (activeTab) {
            case 'find': return 'Find';
            case 'replace': return 'Replace';
            case 'findInFiles': return 'Find in Files';
            case 'findInProjects': return 'Find in Projects';
            case 'mark': return 'Mark';
            default: return 'Find';
        }
    };

    // Update activeTab when initialTab changes
    useEffect(() => {
        if (isOpen) {
            setActiveTab(initialTab);
        }
    }, [initialTab, isOpen]);

    // Center dialog on first open
    useEffect(() => {
        if (isOpen && !hasInitializedPosition && dialogRef.current) {
            const dialogWidth = dialogRef.current.offsetWidth || 700;
            const x = (window.innerWidth - dialogWidth) / 2;
            setPosition({ x: Math.max(50, x), y: 60 });
            setHasInitializedPosition(true);
        }
    }, [isOpen, hasInitializedPosition]);

    // Focus input when dialog opens
    useEffect(() => {
        if (isOpen && findInputRef.current) {
            setTimeout(() => findInputRef.current?.focus(), 50);
            const editor = getGlobalEditor();
            if (editor) {
                const selection = editor.getSelection();
                if (selection && !selection.isEmpty()) {
                    const model = editor.getModel();
                    if (model) {
                        const selectedText = model.getValueInRange(selection);
                        if (selectedText && !selectedText.includes('\n')) {
                            setFindText(selectedText);
                        }
                    }
                }
            }
        }
    }, [isOpen]);

    // Handle escape key
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onClose();
            }
        };
        if (isOpen) {
            document.addEventListener('keydown', handleKeyDown);
        }
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose]);

    // Handle drag
    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (isDragging) {
                const newX = e.clientX - dragOffset.x;
                const newY = e.clientY - dragOffset.y;
                const maxX = window.innerWidth - (dialogRef.current?.offsetWidth || 700);
                const maxY = window.innerHeight - (dialogRef.current?.offsetHeight || 500);
                setPosition({
                    x: Math.max(0, Math.min(newX, maxX)),
                    y: Math.max(0, Math.min(newY, maxY))
                });
            }
        };

        const handleMouseUp = () => {
            setIsDragging(false);
        };

        if (isDragging) {
            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);
        }

        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging, dragOffset]);

    const handleTitleBarMouseDown = (e: React.MouseEvent) => {
        if ((e.target as HTMLElement).closest('button')) return;
        setIsDragging(true);
        setDragOffset({
            x: e.clientX - position.x,
            y: e.clientY - position.y
        });
    };

    // --- Find / Replace Core Logic ---
    const performFind = (isNext: boolean) => {
        const editor = getGlobalEditor();
        if (!editor || !findText) return;
        const model = editor.getModel();
        if (!model) return;

        const searchBackward = backwardDirection ? isNext : !isNext;
        const isRegex = searchMode === 'regex' || searchMode === 'extended';
        let actualFindText = findText;
        if (searchMode === 'extended') {
            actualFindText = actualFindText.replace(/\\n/g, '\n').replace(/\\r/g, '\r').replace(/\\t/g, '\t');
        }
        const wordSeps = matchWholeWord ? '`~!@#$%^&*()-=+[{]}\\|;:\'",.<>/? \t\n\r' : null;

        let searchPos = editor.getPosition() || { lineNumber: 1, column: 1 };
        const selection = editor.getSelection();

        if (!searchBackward && selection && !selection.isEmpty()) {
            searchPos = { lineNumber: selection.endLineNumber, column: selection.endColumn };
        } else if (searchBackward && selection && !selection.isEmpty()) {
            searchPos = { lineNumber: selection.startLineNumber, column: selection.startColumn };
        }

        const match = searchBackward
            ? model.findPreviousMatch(actualFindText, searchPos, isRegex, matchCase, wordSeps, false)
            : model.findNextMatch(actualFindText, searchPos, isRegex, matchCase, wordSeps, false);

        if (match) {
            if (!wrapAround) {
                const wrappedForward = !searchBackward && (match.range.startLineNumber < searchPos.lineNumber || (match.range.startLineNumber === searchPos.lineNumber && match.range.startColumn <= searchPos.column));
                const wrappedBackward = searchBackward && (match.range.startLineNumber > searchPos.lineNumber || (match.range.startLineNumber === searchPos.lineNumber && match.range.startColumn >= searchPos.column));

                if (wrappedForward || wrappedBackward) {
                    setStatusMessage(`Find: Can't find the text "${findText}"`);
                    return;
                }
            }
            editor.setSelection(match.range);
            editor.revealRangeInCenterIfOutsideViewport(match.range);
            setStatusMessage('');
        } else {
            setStatusMessage(`Find: Can't find the text "${findText}"`);
        }
    };

    const handleFindNext = () => performFind(true);
    const handleFindPrevious = () => performFind(false);

    const handleCount = () => {
        const editor = getGlobalEditor();
        if (!editor || !findText) return;
        const model = editor.getModel();
        if (!model) return;

        const isRegex = searchMode === 'regex' || searchMode === 'extended';
        let actualFindText = findText;
        if (searchMode === 'extended') {
            actualFindText = actualFindText.replace(/\\n/g, '\n').replace(/\\r/g, '\r').replace(/\\t/g, '\t');
        }
        const wordSeps = matchWholeWord ? '`~!@#$%^&*()-=+[{]}\\|;:\'",.<>/? \t\n\r' : null;

        const searchRange = inSelection && editor.getSelection() && !editor.getSelection()!.isEmpty()
            ? editor.getSelection()!
            : model.getFullModelRange();

        const matches = model.findMatches(actualFindText, searchRange, isRegex, matchCase, wordSeps, false, 100000);
        setStatusMessage(`Count: ${matches.length} matches.`);
    };

    const handleReplace = () => {
        const editor = getGlobalEditor();
        if (!editor || !findText) return;
        const model = editor.getModel();
        if (!model) return;

        const isRegex = searchMode === 'regex' || searchMode === 'extended';
        let actualFindText = findText;
        let actualReplaceText = replaceText;
        if (searchMode === 'extended') {
            actualFindText = actualFindText.replace(/\\n/g, '\n').replace(/\\r/g, '\r').replace(/\\t/g, '\t');
            actualReplaceText = actualReplaceText.replace(/\\n/g, '\n').replace(/\\r/g, '\r').replace(/\\t/g, '\t');
        }
        const wordSeps = matchWholeWord ? '`~!@#$%^&*()-=+[{]}\\|;:\'",.<>/? \t\n\r' : null;

        let searchPos = editor.getPosition() || { lineNumber: 1, column: 1 };
        const selection = editor.getSelection();
        if (selection && !selection.isEmpty()) {
            searchPos = { lineNumber: selection.startLineNumber, column: selection.startColumn };
        }

        const match = model.findNextMatch(actualFindText, searchPos, isRegex, matchCase, wordSeps, false);

        if (match && selection && match.range.equalsRange(selection)) {
            editor.executeEdits('replace', [{
                range: selection,
                text: actualReplaceText,
                forceMoveMarkers: true
            }]);
            performFind(true);
        } else {
            performFind(true);
        }
    };

    const handleReplaceAll = () => {
        const editor = getGlobalEditor();
        if (!editor || !findText) return;
        const model = editor.getModel();
        if (!model) return;

        const isRegex = searchMode === 'regex' || searchMode === 'extended';
        let actualFindText = findText;
        let actualReplaceText = replaceText;
        if (searchMode === 'extended') {
            actualFindText = actualFindText.replace(/\\n/g, '\n').replace(/\\r/g, '\r').replace(/\\t/g, '\t');
            actualReplaceText = actualReplaceText.replace(/\\n/g, '\n').replace(/\\r/g, '\r').replace(/\\t/g, '\t');
        }
        const wordSeps = matchWholeWord ? '`~!@#$%^&*()-=+[{]}\\|;:\'",.<>/? \t\n\r' : null;

        const searchRange = inSelection && editor.getSelection() && !editor.getSelection()!.isEmpty()
            ? editor.getSelection()!
            : model.getFullModelRange();

        const matches = model.findMatches(actualFindText, searchRange, isRegex, matchCase, wordSeps, false, 100000);

        if (matches.length > 0) {
            const edits = matches.map(m => ({
                range: m.range,
                text: actualReplaceText
            }));
            editor.executeEdits('replaceAll', edits);
            setStatusMessage(`Replace All: ${matches.length} occurrences were replaced.`);
        } else {
            setStatusMessage(`Replace All: 0 occurrences were replaced.`);
        }
    };

    // Extended missing functions (stubbed for future iterations if needed)
    const handleFindAllCurrent = () => {
        const editor = getGlobalEditor();
        if (!editor || !findText || !activeFileId) return;
        const model = editor.getModel();
        if (!model) return;

        const isRegex = searchMode === 'regex' || searchMode === 'extended';
        let actualFindText = findText;
        if (searchMode === 'extended') {
            actualFindText = actualFindText.replace(/\\n/g, '\n').replace(/\\r/g, '\r').replace(/\\t/g, '\t');
        }
        const wordSeps = matchWholeWord ? '`~!@#$%^&*()-=+[{]}\\|;:\'",.<>/? \t\n\r' : null;

        const searchRange = inSelection && editor.getSelection() && !editor.getSelection()!.isEmpty()
            ? editor.getSelection()!
            : model.getFullModelRange();

        const matches = model.findMatches(actualFindText, searchRange, isRegex, matchCase, wordSeps, false, 100000);

        if (matches.length > 0) {
            const results = matches.map(m => {
                const lineContent = model.getLineContent(m.range.startLineNumber);
                return {
                    file_path: activeFileId,
                    line_number: m.range.startLineNumber,
                    line_content: lineContent.trim()
                };
            });
            setSearchResults(results);
            setStatusMessage(`Find All: ${matches.length} matches found.`);
        } else {
            setStatusMessage(`Find All: 0 matches found.`);
        }
    };

    const handleFindAllOpened = () => { console.log('Find All in All Opened Documents'); };
    const handleReplaceAllOpened = () => { console.log('Replace All in All Opened Documents'); };
    const handleFindAll = () => { console.log('Find All'); };
    const handleReplaceInFiles = () => { console.log('Replace in Files'); };
    const handleReplaceInProjects = () => { console.log('Replace in Projects'); };
    const handleMarkAll = () => { console.log('Mark All'); };
    const handleClearAllMarks = () => { console.log('Clear all marks'); };
    const handleCopyMarkedText = () => { console.log('Copy Marked Text'); };

    if (!isOpen) return null;

    const tabs = [
        { id: 'find' as TabType, label: 'Find' },
        { id: 'replace' as TabType, label: 'Replace' },
        { id: 'findInFiles' as TabType, label: 'Find in Files' },
        { id: 'findInProjects' as TabType, label: 'Find in Projects' },
        { id: 'mark' as TabType, label: 'Mark' },
    ];

    const getDialogOpacity = () => {
        if (!transparencyEnabled) return 1;
        if (transparencyOnFocus && isFocused) return 1;
        return transparencyLevel / 100;
    };

    // Common input styles - with rounded corners
    const inputClass = "h-[26px] bg-[#1e1e1e] border border-[#3c3c3c] rounded px-2 text-sm text-white focus:border-[#007acc] focus:outline-none";
    const buttonClass = "h-[26px] px-3 bg-[#333333] hover:bg-[#3e3e3e] text-white text-sm border border-[#3c3c3c] rounded min-w-[140px]";
    const buttonPrimaryClass = "h-[26px] px-3 bg-[#0e639c] hover:bg-[#1177bb] text-white text-sm border border-[#0e639c] rounded min-w-[140px]";
    const checkboxClass = "w-[14px] h-[14px] accent-[#007acc] cursor-pointer rounded-sm";
    const radioClass = "w-[14px] h-[14px] accent-[#007acc] cursor-pointer";

    return (
        <div className="fixed inset-0 z-50">
            {/* Dialog - Draggable with rounded corners */}
            <div
                ref={dialogRef}
                className="absolute bg-[#252526] border border-[#3c3c3c] rounded-lg shadow-2xl text-white"
                style={{
                    left: position.x,
                    top: position.y,
                    cursor: isDragging ? 'grabbing' : 'default',
                    opacity: getDialogOpacity(),
                    transition: 'opacity 0.15s ease',
                    minWidth: '700px'
                }}
                onMouseEnter={() => setIsFocused(true)}
                onMouseLeave={() => setIsFocused(false)}
            >
                {/* Title bar */}
                <div
                    className="flex items-center justify-between bg-[#323233] px-3 py-1.5 cursor-grab select-none"
                    onMouseDown={handleTitleBarMouseDown}
                    style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
                >
                    <span className="text-sm">{getDialogTitle()}</span>
                    <button onClick={onClose} className="p-0.5 hover:bg-[#505050] text-gray-400 hover:text-white">
                        <X size={18} />
                    </button>
                </div>

                {/* Tabs */}
                <div className="flex bg-[#2d2d2d] border-b border-[#3c3c3c]">
                    {tabs.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`px-3 py-1.5 text-sm ${activeTab === tab.id
                                ? 'bg-[#252526] text-white border-t-2 border-t-transparent'
                                : 'bg-[#2d2d2d] text-gray-400 hover:text-white border-t-2 border-t-transparent'
                                }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* Content */}
                <div className="p-4">
                    {/* ============ FIND TAB ============ */}
                    {activeTab === 'find' && (
                        <div className="flex flex-col">
                            <div className="flex gap-4">
                                {/* Left Section */}
                                <div className="flex-1">
                                    {/* Find what row */}
                                    <div className="flex items-center gap-2 mb-2">
                                        <label className="text-sm text-[#cccccc] whitespace-nowrap">Find what:</label>
                                        <div className="flex-1 flex">
                                            <input
                                                ref={findInputRef}
                                                type="text"
                                                value={findText}
                                                onChange={(e) => setFindText(e.target.value)}
                                                className={`${inputClass} flex-1`}
                                            />
                                            <button className="h-[26px] w-[26px] bg-[#1e1e1e] border border-l-0 border-[#3c3c3c] rounded-r flex items-center justify-center hover:bg-[#2a2a2a]">
                                                <ChevronDown size={14} />
                                            </button>
                                        </div>
                                    </div>

                                    {/* Options - directly after Find what */}
                                    <div className="space-y-1 mb-3">
                                        <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc]">
                                            <input type="checkbox" checked={backwardDirection} onChange={(e) => setBackwardDirection(e.target.checked)} className={checkboxClass} />
                                            Backward direction
                                        </label>
                                        <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc]">
                                            <input type="checkbox" checked={matchWholeWord} onChange={(e) => setMatchWholeWord(e.target.checked)} className={checkboxClass} />
                                            Match <u>w</u>hole word only
                                        </label>
                                        <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc]">
                                            <input type="checkbox" checked={matchCase} onChange={(e) => setMatchCase(e.target.checked)} className={checkboxClass} />
                                            Match <u>c</u>ase
                                        </label>
                                        <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc]">
                                            <input type="checkbox" checked={wrapAround} onChange={(e) => setWrapAround(e.target.checked)} className={checkboxClass} />
                                            Wrap around
                                        </label>
                                    </div>

                                    {/* Search Mode - Fieldset style with legend on border */}
                                    <fieldset className="border border-[#3c3c3c] rounded p-3 pt-2">
                                        <legend className="text-sm text-[#cccccc] px-1">Search Mode</legend>
                                        <div className="space-y-1">
                                            <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc]">
                                                <input type="radio" name="searchMode" checked={searchMode === 'normal'} onChange={() => setSearchMode('normal')} className={radioClass} />
                                                Normal
                                            </label>
                                            <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc]">
                                                <input type="radio" name="searchMode" checked={searchMode === 'extended'} onChange={() => setSearchMode('extended')} className={radioClass} />
                                                Extended (\n, \r, \t, \0, \x...)
                                            </label>
                                            <div className="flex items-center gap-4">
                                                <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc]">
                                                    <input type="radio" name="searchMode" checked={searchMode === 'regex'} onChange={() => setSearchMode('regex')} className={radioClass} />
                                                    Regular expression
                                                </label>
                                                <label className="flex items-center gap-2 text-sm cursor-pointer">
                                                    <input type="checkbox" checked={dotMatchesNewline} onChange={(e) => setDotMatchesNewline(e.target.checked)} className={checkboxClass} disabled={searchMode !== 'regex'} />
                                                    <span className={searchMode !== 'regex' ? 'text-gray-600' : 'text-[#cccccc]'}>. matches newline</span>
                                                </label>
                                            </div>
                                        </div>
                                    </fieldset>
                                </div>

                                {/* Right Section */}
                                <div className="flex flex-col w-[180px]">
                                    {/* Find Next button with 2-button mode checkbox beside it */}
                                    <div className="flex items-center gap-1 mb-1.5">
                                        {twoButtonsMode ? (
                                            <>
                                                <button onClick={handleFindPrevious} className="h-[26px] w-[32px] bg-[#333333] hover:bg-[#3e3e3e] text-white text-sm border border-[#3c3c3c] rounded flex items-center justify-center">▲</button>
                                                <button onClick={handleFindNext} className="h-[26px] flex-1 bg-[#0e639c] hover:bg-[#1177bb] text-white text-sm border border-[#0e639c] rounded flex items-center justify-center gap-1">
                                                    <span>▼</span> Find Next
                                                </button>
                                            </>
                                        ) : (
                                            <button onClick={handleFindNext} className="h-[26px] flex-1 bg-[#0e639c] hover:bg-[#1177bb] text-white text-sm border border-[#0e639c] rounded">Find Next</button>
                                        )}
                                        <input
                                            type="checkbox"
                                            checked={twoButtonsMode}
                                            onChange={(e) => setTwoButtonsMode(e.target.checked)}
                                            className={checkboxClass}
                                            title="2 find buttons mode"
                                        />
                                    </div>

                                    {/* In selection box - contains In selection checkbox + Count + Find All Current buttons */}
                                    <div className="border border-[#3c3c3c] rounded p-2 mb-1.5">
                                        <div className="flex items-center justify-end mb-2">
                                            <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc]">
                                                <input type="checkbox" checked={inSelection} onChange={(e) => setInSelection(e.target.checked)} className={checkboxClass} />
                                                In selection
                                            </label>
                                        </div>
                                        <div className="space-y-1.5">
                                            <button onClick={handleCount} className={`${buttonClass} w-full`}>Count</button>
                                            <button onClick={handleFindAllCurrent} className={`${buttonClass} w-full text-xs leading-tight py-1 h-auto min-h-[34px]`}>
                                                Find All in Current<br />Document
                                            </button>
                                        </div>
                                    </div>

                                    <button onClick={handleFindAllOpened} className={`${buttonClass} w-full text-xs leading-tight py-1 h-auto min-h-[34px] mb-1.5`}>
                                        Find All in All Opened<br />Documents
                                    </button>
                                    <button onClick={onClose} className={`${buttonClass} w-full mb-2`}>Close</button>

                                    {/* Transparency - Fieldset style with legend on border */}
                                    <fieldset className="border border-[#3c3c3c] rounded p-2">
                                        <legend className="flex items-center gap-1 text-sm text-[#cccccc] px-1">
                                            <input type="checkbox" checked={transparencyEnabled} onChange={(e) => setTransparencyEnabled(e.target.checked)} className={checkboxClass} />
                                            Transparency
                                        </legend>
                                        {transparencyEnabled && (
                                            <div className="space-y-0.5">
                                                <label className="flex items-center gap-2 text-xs cursor-pointer text-[#cccccc]">
                                                    <input type="radio" name="transparencyMode" checked={transparencyOnFocus} onChange={() => setTransparencyOnFocus(true)} className="w-3 h-3 accent-[#007acc]" />
                                                    On losing focus
                                                </label>
                                                <label className="flex items-center gap-2 text-xs cursor-pointer text-[#cccccc]">
                                                    <input type="radio" name="transparencyMode" checked={!transparencyOnFocus} onChange={() => setTransparencyOnFocus(false)} className="w-3 h-3 accent-[#007acc]" />
                                                    Always
                                                </label>
                                                <input
                                                    type="range"
                                                    min="20"
                                                    max="100"
                                                    value={transparencyLevel}
                                                    onChange={(e) => setTransparencyLevel(Number(e.target.value))}
                                                    className="w-full h-1 mt-1"
                                                />
                                            </div>
                                        )}
                                    </fieldset>
                                </div>
                            </div>

                            {/* Bottom row - Status message and expand button */}
                            <div className="flex items-center justify-between mt-2">
                                {/* Status message */}
                                <div className="text-sm text-[#f14c4c]">
                                    {statusMessage}
                                </div>
                                {/* Bottom right - expand button aligned with 2-button checkbox */}
                                <div className="flex items-center gap-2">
                                    <input type="checkbox" className={checkboxClass} style={{ visibility: 'hidden' }} />
                                    <button className="w-6 h-6 bg-[#333333] border border-[#3c3c3c] rounded text-xs hover:bg-[#3e3e3e] flex items-center justify-center">∧</button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ============ REPLACE TAB ============ */}
                    {activeTab === 'replace' && (
                        <div className="flex flex-col">
                            <div className="flex gap-6">
                                {/* Left Section */}
                                <div className="flex-1">
                                    {/* Find what row */}
                                    <div className="flex items-center gap-2 mb-2">
                                        <label className="text-sm w-[85px] text-right text-[#cccccc]">Find what:</label>
                                        <div className="flex-1 flex">
                                            <input
                                                ref={findInputRef}
                                                type="text"
                                                value={findText}
                                                onChange={(e) => setFindText(e.target.value)}
                                                className={`${inputClass} flex-1`}
                                            />
                                            <button className="h-[26px] w-[26px] bg-[#1e1e1e] border border-l-0 border-[#3c3c3c] rounded-r flex items-center justify-center hover:bg-[#2a2a2a]">
                                                <ChevronDown size={14} />
                                            </button>
                                        </div>
                                        <button className="h-[26px] w-[40px] bg-[#333333] border border-[#3c3c3c] flex items-center justify-center hover:bg-[#3e3e3e]" title="Swap">
                                            <ArrowUpDown size={14} />
                                            <ChevronDown size={10} />
                                        </button>
                                    </div>

                                    {/* Replace with row */}
                                    <div className="flex items-center gap-2 mb-4">
                                        <label className="text-sm w-[85px] text-right text-[#cccccc]">Replace with:</label>
                                        <div className="flex-1 flex">
                                            <input
                                                type="text"
                                                value={replaceText}
                                                onChange={(e) => setReplaceText(e.target.value)}
                                                className={`${inputClass} flex-1`}
                                            />
                                            <button className="h-[26px] w-[26px] bg-[#1e1e1e] border border-l-0 border-[#3c3c3c] rounded-r flex items-center justify-center hover:bg-[#2a2a2a]">
                                                <ChevronDown size={14} />
                                            </button>
                                        </div>
                                    </div>

                                    {/* Options */}
                                    <div className="space-y-1 mb-4">
                                        <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc]">
                                            <input type="checkbox" checked={backwardDirection} onChange={(e) => setBackwardDirection(e.target.checked)} className={checkboxClass} />
                                            Backward direction
                                        </label>
                                        <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc]">
                                            <input type="checkbox" checked={matchWholeWord} onChange={(e) => setMatchWholeWord(e.target.checked)} className={checkboxClass} />
                                            Match <u>w</u>hole word only
                                        </label>
                                        <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc]">
                                            <input type="checkbox" checked={matchCase} onChange={(e) => setMatchCase(e.target.checked)} className={checkboxClass} />
                                            Match <u>c</u>ase
                                        </label>
                                        <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc]">
                                            <input type="checkbox" checked={wrapAround} onChange={(e) => setWrapAround(e.target.checked)} className={checkboxClass} />
                                            Wrap around
                                        </label>
                                    </div>

                                    {/* Search Mode - Fieldset style with legend on border */}
                                    <fieldset className="border border-[#3c3c3c] rounded p-3 pt-2">
                                        <legend className="text-sm text-[#cccccc] px-1">Search Mode</legend>
                                        <div className="space-y-1">
                                            <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc]">
                                                <input type="radio" name="searchModeReplace" checked={searchMode === 'normal'} onChange={() => setSearchMode('normal')} className={radioClass} />
                                                Normal
                                            </label>
                                            <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc]">
                                                <input type="radio" name="searchModeReplace" checked={searchMode === 'extended'} onChange={() => setSearchMode('extended')} className={radioClass} />
                                                Extended (\n, \r, \t, \0, \x...)
                                            </label>
                                            <div className="flex items-center gap-4">
                                                <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc]">
                                                    <input type="radio" name="searchModeReplace" checked={searchMode === 'regex'} onChange={() => setSearchMode('regex')} className={radioClass} />
                                                    Regular expression
                                                </label>
                                                <label className="flex items-center gap-2 text-sm cursor-pointer">
                                                    <input type="checkbox" checked={dotMatchesNewline} onChange={(e) => setDotMatchesNewline(e.target.checked)} className={checkboxClass} disabled={searchMode !== 'regex'} />
                                                    <span className={searchMode !== 'regex' ? 'text-gray-600' : 'text-[#cccccc]'}>. matches newline</span>
                                                </label>
                                            </div>
                                        </div>
                                    </fieldset>
                                </div>

                                {/* Right Section */}
                                <div className="flex flex-col w-[180px]">
                                    {/* Find Next button with 2-button mode checkbox beside it */}
                                    <div className="flex items-center gap-1 mb-1.5">
                                        {twoButtonsMode ? (
                                            <>
                                                <button onClick={handleFindPrevious} className="h-[26px] w-[32px] bg-[#333333] hover:bg-[#3e3e3e] text-white text-sm border border-[#3c3c3c] rounded flex items-center justify-center">▲</button>
                                                <button onClick={handleFindNext} className="h-[26px] flex-1 bg-[#0e639c] hover:bg-[#1177bb] text-white text-sm border border-[#0e639c] rounded flex items-center justify-center gap-1">
                                                    <span>▼</span> Find Next
                                                </button>
                                            </>
                                        ) : (
                                            <button onClick={handleFindNext} className="h-[26px] flex-1 bg-[#0e639c] hover:bg-[#1177bb] text-white text-sm border border-[#0e639c] rounded">Find Next</button>
                                        )}
                                        <input
                                            type="checkbox"
                                            checked={twoButtonsMode}
                                            onChange={(e) => setTwoButtonsMode(e.target.checked)}
                                            className={checkboxClass}
                                            title="2 find buttons mode"
                                        />
                                    </div>

                                    {/* In selection box - contains In selection checkbox + Replace + Replace All buttons */}
                                    <div className="border border-[#3c3c3c] rounded p-2 mb-1.5">
                                        <div className="flex items-center justify-end mb-2">
                                            <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc]">
                                                <input type="checkbox" checked={inSelection} onChange={(e) => setInSelection(e.target.checked)} className={checkboxClass} />
                                                In selection
                                            </label>
                                        </div>
                                        <div className="space-y-1.5">
                                            <button onClick={handleReplace} className={`${buttonClass} w-full`}>Replace</button>
                                            <button onClick={handleReplaceAll} className={`${buttonClass} w-full`}>Replace All</button>
                                        </div>
                                    </div>

                                    <button onClick={handleReplaceAllOpened} className={`${buttonClass} w-full text-xs leading-tight py-1 h-auto min-h-[34px] mb-1.5`}>
                                        Replace All in All Opened<br />Documents
                                    </button>
                                    <button onClick={onClose} className={`${buttonClass} w-full mb-2`}>Close</button>

                                    {/* Transparency - Fieldset style with legend on border */}
                                    <fieldset className="border border-[#3c3c3c] rounded p-2">
                                        <legend className="flex items-center gap-1 text-sm text-[#cccccc] px-1">
                                            <input type="checkbox" checked={transparencyEnabled} onChange={(e) => setTransparencyEnabled(e.target.checked)} className={checkboxClass} />
                                            Transparency
                                        </legend>
                                        {transparencyEnabled && (
                                            <div className="space-y-0.5">
                                                <label className="flex items-center gap-2 text-xs cursor-pointer text-[#cccccc]">
                                                    <input type="radio" name="transparencyModeReplace" checked={transparencyOnFocus} onChange={() => setTransparencyOnFocus(true)} className="w-3 h-3 accent-[#007acc]" />
                                                    On losing focus
                                                </label>
                                                <label className="flex items-center gap-2 text-xs cursor-pointer text-[#cccccc]">
                                                    <input type="radio" name="transparencyModeReplace" checked={!transparencyOnFocus} onChange={() => setTransparencyOnFocus(false)} className="w-3 h-3 accent-[#007acc]" />
                                                    Always
                                                </label>
                                                <input
                                                    type="range"
                                                    min="20"
                                                    max="100"
                                                    value={transparencyLevel}
                                                    onChange={(e) => setTransparencyLevel(Number(e.target.value))}
                                                    className="w-full h-1 mt-1"
                                                />
                                            </div>
                                        )}
                                    </fieldset>
                                </div>
                            </div>

                            {/* Bottom row - Status message and expand button */}
                            <div className="flex items-center justify-between mt-2">
                                {/* Status message */}
                                <div className="text-sm text-[#f14c4c]">
                                    {statusMessage}
                                </div>
                                {/* Bottom right - expand button aligned with 2-button checkbox */}
                                <div className="flex items-center gap-2">
                                    <input type="checkbox" className={checkboxClass} style={{ visibility: 'hidden' }} />
                                    <button className="w-6 h-6 bg-[#333333] border border-[#3c3c3c] rounded text-xs hover:bg-[#3e3e3e] flex items-center justify-center">∧</button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ============ FIND IN FILES TAB ============ */}
                    {activeTab === 'findInFiles' && (
                        <div className="flex gap-4">
                            {/* Left Section */}
                            <div className="flex-1">
                                {/* Find what row */}
                                <div className="flex items-center gap-2 mb-2">
                                    <label className="text-sm w-[85px] text-right text-[#cccccc]">Find what:</label>
                                    <div className="flex-1 flex">
                                        <input ref={findInputRef} type="text" value={findText} onChange={(e) => setFindText(e.target.value)} className={`${inputClass} flex-1`} />
                                        <button className="h-[26px] w-[26px] bg-[#1e1e1e] border border-l-0 border-[#3c3c3c] rounded-r flex items-center justify-center hover:bg-[#2a2a2a]">
                                            <ChevronDown size={14} />
                                        </button>
                                    </div>
                                    <button className="h-[26px] w-[40px] bg-[#333333] border border-[#3c3c3c] flex items-center justify-center hover:bg-[#3e3e3e]">
                                        <ArrowUpDown size={14} />
                                        <ChevronDown size={10} />
                                    </button>
                                </div>

                                {/* Replace with row */}
                                <div className="flex items-center gap-2 mb-2">
                                    <label className="text-sm w-[85px] text-right text-[#cccccc]">Replace with:</label>
                                    <div className="flex-1 flex">
                                        <input type="text" value={replaceText} onChange={(e) => setReplaceText(e.target.value)} className={`${inputClass} flex-1`} />
                                        <button className="h-[26px] w-[26px] bg-[#1e1e1e] border border-l-0 border-[#3c3c3c] rounded-r flex items-center justify-center hover:bg-[#2a2a2a]">
                                            <ChevronDown size={14} />
                                        </button>
                                    </div>
                                </div>

                                {/* Filters row */}
                                <div className="flex items-center gap-2 mb-2">
                                    <label className="text-sm w-[85px] text-right text-[#cccccc]">Filters:</label>
                                    <div className="flex-1 flex">
                                        <input type="text" value={filters} onChange={(e) => setFilters(e.target.value)} className={`${inputClass} flex-1`} />
                                        <button className="h-[26px] w-[26px] bg-[#1e1e1e] border border-l-0 border-[#3c3c3c] rounded-r flex items-center justify-center hover:bg-[#2a2a2a]">
                                            <ChevronDown size={14} />
                                        </button>
                                    </div>
                                    <button className="h-[26px] px-2 text-[#6ab0f3] hover:underline text-sm">(?)</button>
                                </div>

                                {/* Directory row */}
                                <div className="flex items-center gap-2 mb-4">
                                    <label className="text-sm w-[85px] text-right text-[#cccccc]">Directory:</label>
                                    <div className="flex-1 flex">
                                        <input type="text" value={directory} onChange={(e) => setDirectory(e.target.value)} className={`${inputClass} flex-1`} />
                                        <button className="h-[26px] w-[26px] bg-[#1e1e1e] border border-l-0 border-[#3c3c3c] rounded-r flex items-center justify-center hover:bg-[#2a2a2a]">
                                            <ChevronDown size={14} />
                                        </button>
                                    </div>
                                    <button className="h-[26px] w-[30px] bg-[#333333] border border-[#3c3c3c] text-sm hover:bg-[#3e3e3e]">...</button>
                                    <button className="h-[26px] w-[30px] bg-[#333333] border border-[#3c3c3c] text-sm hover:bg-[#3e3e3e]">&lt;&lt;</button>
                                </div>

                                {/* Options row */}
                                <div className="flex gap-8 mb-4">
                                    <div className="space-y-1">
                                        <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc]">
                                            <input type="checkbox" checked={matchWholeWord} onChange={(e) => setMatchWholeWord(e.target.checked)} className={checkboxClass} />
                                            Match <u>w</u>hole word only
                                        </label>
                                        <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc]">
                                            <input type="checkbox" checked={matchCase} onChange={(e) => setMatchCase(e.target.checked)} className={checkboxClass} />
                                            Match <u>c</u>ase
                                        </label>
                                    </div>
                                    <div className="space-y-1">
                                        <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc]">
                                            <input type="checkbox" checked={inAllSubFolders} onChange={(e) => setInAllSubFolders(e.target.checked)} className={checkboxClass} />
                                            In all sub-folders
                                        </label>
                                        <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc]">
                                            <input type="checkbox" checked={inHiddenFolders} onChange={(e) => setInHiddenFolders(e.target.checked)} className={checkboxClass} />
                                            In hidden folders
                                        </label>
                                    </div>
                                </div>

                                {/* Search Mode */}
                                <div className="border border-[#3c3c3c] p-3">
                                    <div className="text-sm text-[#cccccc] mb-2">Search Mode</div>
                                    <div className="space-y-1">
                                        <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc]">
                                            <input type="radio" name="searchModeFIF" checked={searchMode === 'normal'} onChange={() => setSearchMode('normal')} className={radioClass} />
                                            Normal
                                        </label>
                                        <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc]">
                                            <input type="radio" name="searchModeFIF" checked={searchMode === 'extended'} onChange={() => setSearchMode('extended')} className={radioClass} />
                                            Extended (\n, \r, \t, \0, \x...)
                                        </label>
                                        <div className="flex items-center gap-4">
                                            <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc]">
                                                <input type="radio" name="searchModeFIF" checked={searchMode === 'regex'} onChange={() => setSearchMode('regex')} className={radioClass} />
                                                Regular expression
                                            </label>
                                            <label className="flex items-center gap-2 text-sm cursor-pointer">
                                                <input type="checkbox" checked={dotMatchesNewline} onChange={(e) => setDotMatchesNewline(e.target.checked)} className={checkboxClass} disabled={searchMode !== 'regex'} />
                                                <span className={searchMode !== 'regex' ? 'text-gray-600' : 'text-[#cccccc]'}>. matches newline</span>
                                            </label>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Right Section - Buttons */}
                            <div className="flex flex-col gap-1.5 w-[160px]">
                                <button onClick={handleFindAll} className={buttonPrimaryClass}>Find All</button>
                                <button onClick={handleReplaceInFiles} className={buttonClass}>Replace in Files</button>
                                <button onClick={onClose} className={buttonClass}>Close</button>

                                {/* Transparency */}
                                <div className="border border-[#3c3c3c] p-2 mt-2">
                                    <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc] mb-1">
                                        <input type="checkbox" checked={transparencyEnabled} onChange={(e) => setTransparencyEnabled(e.target.checked)} className={checkboxClass} />
                                        Transparency
                                    </label>
                                    {transparencyEnabled && (
                                        <div className="ml-4 space-y-0.5">
                                            <label className="flex items-center gap-2 text-xs cursor-pointer text-[#cccccc]">
                                                <input type="radio" name="transparencyModeFIF" checked={transparencyOnFocus} onChange={() => setTransparencyOnFocus(true)} className="w-3 h-3 accent-[#007acc]" />
                                                On losing focus
                                            </label>
                                            <label className="flex items-center gap-2 text-xs cursor-pointer text-[#cccccc]">
                                                <input type="radio" name="transparencyModeFIF" checked={!transparencyOnFocus} onChange={() => setTransparencyOnFocus(false)} className="w-3 h-3 accent-[#007acc]" />
                                                Always
                                            </label>
                                            <input type="range" min="20" max="100" value={transparencyLevel} onChange={(e) => setTransparencyLevel(Number(e.target.value))} className="w-full h-1 mt-1" />
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )
                    }

                    {/* ============ FIND IN PROJECTS TAB ============ */}
                    {
                        activeTab === 'findInProjects' && (
                            <div className="flex gap-4">
                                {/* Left Section */}
                                <div className="flex-1">
                                    {/* Find what row */}
                                    <div className="flex items-center gap-2 mb-2">
                                        <label className="text-sm w-[85px] text-right text-[#cccccc]">Find what:</label>
                                        <div className="flex-1 flex">
                                            <input ref={findInputRef} type="text" value={findText} onChange={(e) => setFindText(e.target.value)} className={`${inputClass} flex-1`} />
                                            <button className="h-[26px] w-[26px] bg-[#1e1e1e] border border-l-0 border-[#3c3c3c] rounded-r flex items-center justify-center hover:bg-[#2a2a2a]">
                                                <ChevronDown size={14} />
                                            </button>
                                        </div>
                                        <button className="h-[26px] w-[40px] bg-[#333333] border border-[#3c3c3c] flex items-center justify-center hover:bg-[#3e3e3e]">
                                            <ArrowUpDown size={14} />
                                            <ChevronDown size={10} />
                                        </button>
                                    </div>

                                    {/* Replace with row */}
                                    <div className="flex items-center gap-2 mb-2">
                                        <label className="text-sm w-[85px] text-right text-[#cccccc]">Replace with:</label>
                                        <div className="flex-1 flex">
                                            <input type="text" value={replaceText} onChange={(e) => setReplaceText(e.target.value)} className={`${inputClass} flex-1`} />
                                            <button className="h-[26px] w-[26px] bg-[#1e1e1e] border border-l-0 border-[#3c3c3c] rounded-r flex items-center justify-center hover:bg-[#2a2a2a]">
                                                <ChevronDown size={14} />
                                            </button>
                                        </div>
                                    </div>

                                    {/* Filters row */}
                                    <div className="flex items-center gap-2 mb-4">
                                        <label className="text-sm w-[85px] text-right text-[#cccccc]">Filters:</label>
                                        <div className="flex-1 flex">
                                            <input type="text" value={filters} onChange={(e) => setFilters(e.target.value)} className={`${inputClass} flex-1`} />
                                            <button className="h-[26px] w-[26px] bg-[#1e1e1e] border border-l-0 border-[#3c3c3c] rounded-r flex items-center justify-center hover:bg-[#2a2a2a]">
                                                <ChevronDown size={14} />
                                            </button>
                                        </div>
                                        <button className="h-[26px] px-2 text-[#6ab0f3] hover:underline text-sm">(?)</button>
                                    </div>

                                    {/* Options row */}
                                    <div className="flex gap-8 mb-4">
                                        <div className="space-y-1">
                                            <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc]">
                                                <input type="checkbox" checked={matchWholeWord} onChange={(e) => setMatchWholeWord(e.target.checked)} className={checkboxClass} />
                                                Match <u>w</u>hole word only
                                            </label>
                                            <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc]">
                                                <input type="checkbox" checked={matchCase} onChange={(e) => setMatchCase(e.target.checked)} className={checkboxClass} />
                                                Match <u>c</u>ase
                                            </label>
                                        </div>
                                        <div className="space-y-1">
                                            <label className="flex items-center gap-2 text-sm cursor-pointer text-gray-500">
                                                <input type="checkbox" checked={projectPanel1} onChange={(e) => setProjectPanel1(e.target.checked)} className={checkboxClass} />
                                                Project Panel 1
                                            </label>
                                            <label className="flex items-center gap-2 text-sm cursor-pointer text-gray-500">
                                                <input type="checkbox" checked={projectPanel2} onChange={(e) => setProjectPanel2(e.target.checked)} className={checkboxClass} />
                                                Project Panel 2
                                            </label>
                                            <label className="flex items-center gap-2 text-sm cursor-pointer text-gray-500">
                                                <input type="checkbox" checked={projectPanel3} onChange={(e) => setProjectPanel3(e.target.checked)} className={checkboxClass} />
                                                Project Panel 3
                                            </label>
                                        </div>
                                    </div>

                                    {/* Search Mode */}
                                    <div className="border border-[#3c3c3c] p-3">
                                        <div className="text-sm text-[#cccccc] mb-2">Search Mode</div>
                                        <div className="space-y-1">
                                            <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc]">
                                                <input type="radio" name="searchModeFIP" checked={searchMode === 'normal'} onChange={() => setSearchMode('normal')} className={radioClass} />
                                                Normal
                                            </label>
                                            <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc]">
                                                <input type="radio" name="searchModeFIP" checked={searchMode === 'extended'} onChange={() => setSearchMode('extended')} className={radioClass} />
                                                Extended (\n, \r, \t, \0, \x...)
                                            </label>
                                            <div className="flex items-center gap-4">
                                                <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc]">
                                                    <input type="radio" name="searchModeFIP" checked={searchMode === 'regex'} onChange={() => setSearchMode('regex')} className={radioClass} />
                                                    Regular expression
                                                </label>
                                                <label className="flex items-center gap-2 text-sm cursor-pointer">
                                                    <input type="checkbox" checked={dotMatchesNewline} onChange={(e) => setDotMatchesNewline(e.target.checked)} className={checkboxClass} disabled={searchMode !== 'regex'} />
                                                    <span className={searchMode !== 'regex' ? 'text-gray-600' : 'text-[#cccccc]'}>. matches newline</span>
                                                </label>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Right Section - Buttons */}
                                <div className="flex flex-col gap-1.5 w-[160px]">
                                    <button onClick={handleFindAll} className={buttonPrimaryClass}>Find All</button>
                                    <button onClick={handleReplaceInProjects} className={buttonClass}>Replace in Projects</button>
                                    <button onClick={onClose} className={buttonClass}>Close</button>

                                    {/* Transparency */}
                                    <div className="border border-[#3c3c3c] p-2 mt-2">
                                        <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc] mb-1">
                                            <input type="checkbox" checked={transparencyEnabled} onChange={(e) => setTransparencyEnabled(e.target.checked)} className={checkboxClass} />
                                            Transparency
                                        </label>
                                        {transparencyEnabled && (
                                            <div className="ml-4 space-y-0.5">
                                                <label className="flex items-center gap-2 text-xs cursor-pointer text-[#cccccc]">
                                                    <input type="radio" name="transparencyModeFIP" checked={transparencyOnFocus} onChange={() => setTransparencyOnFocus(true)} className="w-3 h-3 accent-[#007acc]" />
                                                    On losing focus
                                                </label>
                                                <label className="flex items-center gap-2 text-xs cursor-pointer text-[#cccccc]">
                                                    <input type="radio" name="transparencyModeFIP" checked={!transparencyOnFocus} onChange={() => setTransparencyOnFocus(false)} className="w-3 h-3 accent-[#007acc]" />
                                                    Always
                                                </label>
                                                <input type="range" min="20" max="100" value={transparencyLevel} onChange={(e) => setTransparencyLevel(Number(e.target.value))} className="w-full h-1 mt-1" />
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                    {/* ============ MARK TAB ============ */}
                    {activeTab === 'mark' && (
                        <div className="flex gap-4">
                            {/* Left Section */}
                            <div className="flex-1">
                                {/* Find what row */}
                                <div className="flex items-center gap-2 mb-3">
                                    <label className="text-sm w-[85px] text-right text-[#cccccc]">Find what:</label>
                                    <div className="flex-1 flex">
                                        <input ref={findInputRef} type="text" value={findText} onChange={(e) => setFindText(e.target.value)} className={`${inputClass} flex-1`} />
                                        <button className="h-[26px] w-[26px] bg-[#1e1e1e] border border-l-0 border-[#3c3c3c] rounded-r flex items-center justify-center hover:bg-[#2a2a2a]">
                                            <ChevronDown size={14} />
                                        </button>
                                    </div>
                                </div>

                                {/* In selection box */}
                                <div className="flex justify-end mb-4">
                                    <div className="border border-[#3c3c3c] px-4 py-2">
                                        <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc]">
                                            <input type="checkbox" checked={inSelection} onChange={(e) => setInSelection(e.target.checked)} className={checkboxClass} />
                                            In selection
                                        </label>
                                    </div>
                                </div>

                                {/* Options */}
                                <div className="space-y-1 mb-4">
                                    <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc]">
                                        <input type="checkbox" checked={bookmarkLine} onChange={(e) => setBookmarkLine(e.target.checked)} className={checkboxClass} />
                                        Book<u>m</u>ark line
                                    </label>
                                    <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc]">
                                        <input type="checkbox" checked={purgeForEachSearch} onChange={(e) => setPurgeForEachSearch(e.target.checked)} className={checkboxClass} />
                                        Purge for each search
                                    </label>
                                    <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc]">
                                        <input type="checkbox" checked={backwardDirection} onChange={(e) => setBackwardDirection(e.target.checked)} className={checkboxClass} />
                                        Backward direction
                                    </label>
                                    <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc]">
                                        <input type="checkbox" checked={matchWholeWord} onChange={(e) => setMatchWholeWord(e.target.checked)} className={checkboxClass} />
                                        Match <u>w</u>hole word only
                                    </label>
                                    <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc]">
                                        <input type="checkbox" checked={matchCase} onChange={(e) => setMatchCase(e.target.checked)} className={checkboxClass} />
                                        Match <u>c</u>ase
                                    </label>
                                    <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc]">
                                        <input type="checkbox" checked={wrapAround} onChange={(e) => setWrapAround(e.target.checked)} className={checkboxClass} />
                                        Wrap around
                                    </label>
                                </div>

                                {/* Search Mode */}
                                <div className="border border-[#3c3c3c] p-3">
                                    <div className="text-sm text-[#cccccc] mb-2">Search Mode</div>
                                    <div className="space-y-1">
                                        <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc]">
                                            <input type="radio" name="searchModeMark" checked={searchMode === 'normal'} onChange={() => setSearchMode('normal')} className={radioClass} />
                                            Normal
                                        </label>
                                        <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc]">
                                            <input type="radio" name="searchModeMark" checked={searchMode === 'extended'} onChange={() => setSearchMode('extended')} className={radioClass} />
                                            Extended (\n, \r, \t, \0, \x...)
                                        </label>
                                        <div className="flex items-center gap-4">
                                            <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc]">
                                                <input type="radio" name="searchModeMark" checked={searchMode === 'regex'} onChange={() => setSearchMode('regex')} className={radioClass} />
                                                Regular expression
                                            </label>
                                            <label className="flex items-center gap-2 text-sm cursor-pointer">
                                                <input type="checkbox" checked={dotMatchesNewline} onChange={(e) => setDotMatchesNewline(e.target.checked)} className={checkboxClass} disabled={searchMode !== 'regex'} />
                                                <span className={searchMode !== 'regex' ? 'text-gray-600' : 'text-[#cccccc]'}>. matches newline</span>
                                            </label>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Right Section - Buttons */}
                            <div className="flex flex-col gap-1.5 w-[160px]">
                                <button onClick={handleMarkAll} className={buttonPrimaryClass}>Mark All</button>
                                <button onClick={handleClearAllMarks} className={buttonClass}>Clear all marks</button>
                                <button onClick={handleCopyMarkedText} className={buttonClass}>Copy Marked Text</button>
                                <button onClick={onClose} className={buttonClass}>Close</button>

                                {/* Transparency */}
                                <div className="border border-[#3c3c3c] p-2 mt-2">
                                    <label className="flex items-center gap-2 text-sm cursor-pointer text-[#cccccc] mb-1">
                                        <input type="checkbox" checked={transparencyEnabled} onChange={(e) => setTransparencyEnabled(e.target.checked)} className={checkboxClass} />
                                        Transparency
                                    </label>
                                    {transparencyEnabled && (
                                        <div className="ml-4 space-y-0.5">
                                            <label className="flex items-center gap-2 text-xs cursor-pointer text-[#cccccc]">
                                                <input type="radio" name="transparencyModeMark" checked={transparencyOnFocus} onChange={() => setTransparencyOnFocus(true)} className="w-3 h-3 accent-[#007acc]" />
                                                On losing focus
                                            </label>
                                            <label className="flex items-center gap-2 text-xs cursor-pointer text-[#cccccc]">
                                                <input type="radio" name="transparencyModeMark" checked={!transparencyOnFocus} onChange={() => setTransparencyOnFocus(false)} className="w-3 h-3 accent-[#007acc]" />
                                                Always
                                            </label>
                                            <input type="range" min="20" max="100" value={transparencyLevel} onChange={(e) => setTransparencyLevel(Number(e.target.value))} className="w-full h-1 mt-1" />
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
