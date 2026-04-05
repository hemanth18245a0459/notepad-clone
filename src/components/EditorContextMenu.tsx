
import React, { useEffect, useRef, useState } from 'react';
import { clsx } from 'clsx';
import { ChevronRight } from 'lucide-react';
import { useEditorStore } from '../store/useEditorStore';
import { useFileStore } from '../store/useFileStore';
import { getGlobalEditor } from './EditorArea';
import { open } from '@tauri-apps/plugin-shell';

interface ContextMenuItem {
    label: string;
    shortcut?: string;
    onClick?: () => void;
    disabled?: boolean;
    separator?: boolean;
    submenu?: ContextMenuItem[];
}

interface EditorContextMenuProps {
    x: number;
    y: number;
    onClose: () => void;
}

interface SubMenuProps {
    items: ContextMenuItem[];
    onItemClick: () => void;
}

const SubMenu: React.FC<SubMenuProps> = ({ items, onItemClick }) => (
    <div className="absolute left-full top-0 bg-[#252526] border border-[#454545] shadow-xl text-white text-xs py-1 min-w-[180px]">
        {items.map((item, index) => (
            item.separator ? (
                <div key={index} className="h-px bg-[#454545] my-1" />
            ) : (
                <div
                    key={index}
                    className={clsx(
                        "px-4 py-1.5 flex justify-between items-center cursor-pointer select-none",
                        item.disabled
                            ? "text-gray-500 cursor-not-allowed"
                            : "hover:bg-[#094771] hover:text-white"
                    )}
                    onClick={() => {
                        if (!item.disabled && item.onClick) {
                            item.onClick();
                            onItemClick();
                        }
                    }}
                >
                    <span>{item.label}</span>
                    {item.shortcut && (
                        <span className="text-gray-400 ml-4 text-[10px]">{item.shortcut}</span>
                    )}
                </div>
            )
        ))}
    </div>
);

export const EditorContextMenu: React.FC<EditorContextMenuProps> = ({ x, y, onClose }) => {
    const menuRef = useRef<HTMLDivElement>(null);
    const [openSubmenu, setOpenSubmenu] = useState<string | null>(null);
    const { activeFileId } = useFileStore();
    const { toggleBookmark, cursorPosition } = useEditorStore();

    const getEditor = () => getGlobalEditor();

    const getSelectedText = () => {
        const editor = getEditor();
        if (!editor) return '';
        const selection = editor.getSelection();
        if (!selection) return '';
        return editor.getModel()?.getValueInRange(selection) || '';
    };

    // Close menu on click outside
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                onClose();
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [onClose]);

    // Close menu on escape
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [onClose]);

    // Action handlers
    const handleCut = () => {
        getEditor()?.trigger('source', 'editor.action.clipboardCutAction', null);
        onClose();
    };

    const handleCopy = () => {
        getEditor()?.trigger('source', 'editor.action.clipboardCopyAction', null);
        onClose();
    };

    const handlePaste = () => {
        getEditor()?.trigger('source', 'editor.action.clipboardPasteAction', null);
        onClose();
    };

    const handleDelete = () => {
        getEditor()?.trigger('source', 'deleteRight', null);
        onClose();
    };

    const handleSelectAll = () => {
        getEditor()?.trigger('source', 'editor.action.selectAll', null);
        onClose();
    };

    const handleUppercase = () => {
        getEditor()?.trigger('source', 'editor.action.transformToUppercase', null);
        onClose();
    };

    const handleLowercase = () => {
        getEditor()?.trigger('source', 'editor.action.transformToLowercase', null);
        onClose();
    };

    const handleToggleComment = () => {
        getEditor()?.trigger('source', 'editor.action.commentLine', null);
        onClose();
    };

    const handleBlockComment = () => {
        getEditor()?.trigger('source', 'editor.action.blockComment', null);
        onClose();
    };

    const handleBlockUncomment = () => {
        // Monaco doesn't have a separate uncomment action, block comment toggles
        getEditor()?.trigger('source', 'editor.action.blockComment', null);
        onClose();
    };

    const handleToggleBookmark = () => {
        if (activeFileId) {
            toggleBookmark(activeFileId, cursorPosition.lineNumber);
        }
        onClose();
    };

    const handleSearchOnInternet = async () => {
        const selectedText = getSelectedText();
        if (selectedText) {
            const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(selectedText)}`;
            try {
                await open(searchUrl);
            } catch (e) {
                window.open(searchUrl, '_blank');
            }
        }
        onClose();
    };

    const handleOpenFile = () => {
        // If selected text looks like a file path, try to open it
        const selectedText = getSelectedText();
        if (selectedText) {
            // This would require Tauri file system access
            console.log('Open file:', selectedText);
        }
        onClose();
    };

    const handleFoldLines = () => {
        getEditor()?.trigger('source', 'editor.fold', null);
        onClose();
    };

    // Style submenu items
    const styleItems: ContextMenuItem[] = [
        { label: 'Style 1', onClick: () => console.log('Style 1') },
        { label: 'Style 2', onClick: () => console.log('Style 2') },
        { label: 'Style 3', onClick: () => console.log('Style 3') },
        { label: 'Style 4', onClick: () => console.log('Style 4') },
        { label: 'Style 5', onClick: () => console.log('Style 5') },
    ];

    const clearStyleItems: ContextMenuItem[] = [
        { label: 'Clear Style 1', onClick: () => console.log('Clear Style 1') },
        { label: 'Clear Style 2', onClick: () => console.log('Clear Style 2') },
        { label: 'Clear Style 3', onClick: () => console.log('Clear Style 3') },
        { label: 'Clear Style 4', onClick: () => console.log('Clear Style 4') },
        { label: 'Clear Style 5', onClick: () => console.log('Clear Style 5') },
        { separator: true, label: '' },
        { label: 'Clear All Styles', onClick: () => console.log('Clear All Styles') },
    ];

    // Menu item with optional submenu
    const MenuItem = ({
        item,
        hasSubmenu,
        submenuItems
    }: {
        item: ContextMenuItem;
        hasSubmenu?: boolean;
        submenuItems?: ContextMenuItem[];
    }) => {
        const isSubmenuOpen = openSubmenu === item.label;

        return (
            <div
                className="relative"
                onMouseEnter={() => hasSubmenu && setOpenSubmenu(item.label)}
                onMouseLeave={() => hasSubmenu && setOpenSubmenu(null)}
            >
                <div
                    className={clsx(
                        "px-4 py-1.5 flex justify-between items-center cursor-pointer select-none",
                        item.disabled
                            ? "text-gray-500 cursor-not-allowed"
                            : "hover:bg-[#094771] hover:text-white"
                    )}
                    onClick={!hasSubmenu && !item.disabled ? item.onClick : undefined}
                >
                    <span>{item.label}</span>
                    <div className="flex items-center gap-2">
                        {item.shortcut && (
                            <span className="text-gray-400 text-[10px]">{item.shortcut}</span>
                        )}
                        {hasSubmenu && <ChevronRight size={12} className="text-gray-400" />}
                    </div>
                </div>
                {hasSubmenu && isSubmenuOpen && submenuItems && (
                    <SubMenu items={submenuItems} onItemClick={onClose} />
                )}
            </div>
        );
    };

    // Adjust position to keep menu in viewport
    const adjustedX = Math.min(x, window.innerWidth - 280);
    const adjustedY = Math.min(y, window.innerHeight - 500);

    return (
        <div
            ref={menuRef}
            className="fixed bg-[#252526] border border-[#454545] shadow-xl text-white text-xs py-1 z-[9999] min-w-[220px]"
            style={{ left: adjustedX, top: adjustedY }}
        >
            {/* Cut, Copy, Paste, Delete */}
            <MenuItem item={{ label: 'Cut', shortcut: 'Ctrl+X', onClick: handleCut }} />
            <MenuItem item={{ label: 'Copy', shortcut: 'Ctrl+C', onClick: handleCopy }} />
            <MenuItem item={{ label: 'Paste', shortcut: 'Ctrl+V', onClick: handlePaste }} />
            <MenuItem item={{ label: 'Delete', onClick: handleDelete }} />

            <div className="h-px bg-[#454545] my-1" />

            {/* Select All */}
            <MenuItem item={{ label: 'Select All', shortcut: 'Ctrl+A', onClick: handleSelectAll }} />

            <div className="h-px bg-[#454545] my-1" />

            {/* Begin/End Select */}
            <MenuItem item={{ label: 'Begin/End Select', disabled: true }} />
            <MenuItem item={{ label: 'Begin/End Select in Column Mode', disabled: true }} />

            <div className="h-px bg-[#454545] my-1" />

            {/* Style submenus */}
            <MenuItem
                item={{ label: 'Style all occurrences of token' }}
                hasSubmenu
                submenuItems={styleItems}
            />
            <MenuItem
                item={{ label: 'Style one token' }}
                hasSubmenu
                submenuItems={styleItems}
            />
            <MenuItem
                item={{ label: 'Clear style' }}
                hasSubmenu
                submenuItems={clearStyleItems}
            />

            <div className="h-px bg-[#454545] my-1" />

            {/* Plugin commands - placeholder */}
            <MenuItem item={{ label: 'Plugin commands', disabled: true }} />

            <div className="h-px bg-[#454545] my-1" />

            {/* Case conversion */}
            <MenuItem item={{ label: 'UPPERCASE', shortcut: 'Ctrl+Shift+U', onClick: handleUppercase }} />
            <MenuItem item={{ label: 'lowercase', shortcut: 'Ctrl+U', onClick: handleLowercase }} />

            <div className="h-px bg-[#454545] my-1" />

            {/* File/Search */}
            <MenuItem item={{ label: 'Open File', onClick: handleOpenFile, disabled: !getSelectedText() }} />
            <MenuItem item={{ label: 'Search on Internet', onClick: handleSearchOnInternet, disabled: !getSelectedText() }} />

            <div className="h-px bg-[#454545] my-1" />

            {/* Comments */}
            <MenuItem item={{ label: 'Toggle Single Line Comment', shortcut: 'Ctrl+/', onClick: handleToggleComment }} />
            <MenuItem item={{ label: 'Block Comment', shortcut: 'Shift+Alt+A', onClick: handleBlockComment }} />
            <MenuItem item={{ label: 'Block Uncomment', onClick: handleBlockUncomment }} />

            <div className="h-px bg-[#454545] my-1" />

            {/* Hide Lines */}
            <MenuItem item={{ label: 'Hide Lines', onClick: handleFoldLines }} />

            <div className="h-px bg-[#454545] my-1" />

            {/* Toggle Bookmark */}
            <MenuItem item={{ label: 'Toggle Bookmark', shortcut: 'Ctrl+F2', onClick: handleToggleBookmark }} />
        </div>
    );
};
