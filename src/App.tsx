
import { Sidebar } from './components/Sidebar';
import { Tabs } from './components/Tabs';
import { EditorArea } from './components/EditorArea';
import { MenuBar } from './components/MenuBar';
import { StatusBar } from './components/StatusBar';
import { CharacterPanel } from './components/CharacterPanel';
import { ColumnEditor } from './components/ColumnEditor';
import { ClipboardHistoryPanel } from './components/ClipboardHistoryPanel';
import { FindReplaceDialog } from './components/FindReplaceDialog';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { useUIStore } from './store/useUIStore';
import { useClipboardStore } from './store/useClipboardStore';
import { useEditorStore } from './store/useEditorStore';
import { useFileStore } from './store/useFileStore';
import { useEffect } from 'react';

import { FindInFilesModal } from './components/FindInFilesModal';
import { ReplaceInFilesModal } from './components/ReplaceInFilesModal';
import { SearchResultsPanel } from './components/SearchResultsPanel';

function App() {
  useKeyboardShortcuts();
  const { isCharacterPanelOpen, closeCharacterPanel, isColumnEditorOpen, closeColumnEditor, isClipboardHistoryOpen, closeClipboardHistory, isFindDialogOpen, findDialogTab, closeFindDialog } = useUIStore();
  const { addToHistory } = useClipboardStore();
  const { editorInstance } = useEditorStore();
  const { files, activeFileId } = useFileStore();

  // Update window title based on active file
  const activeFile = files.find(f => f.id === activeFileId);
  useEffect(() => {
    const updateTitle = async () => {
      const dirtyIndicator = activeFile?.isDirty ? '*' : '';
      const fileName = activeFile?.name || 'Untitled';
      const title = `${dirtyIndicator}${fileName} - Notepad++ Clone`;

      // Check if running in Tauri
      // @ts-ignore
      const tauriInternals = typeof window !== 'undefined' && window.__TAURI_INTERNALS__;

      console.log('[Title Debug] isTauri:', !!tauriInternals, 'title:', title);

      if (tauriInternals) {
        try {
          // Try using the Window API (not WebviewWindow)
          const { getCurrentWindow } = await import('@tauri-apps/api/window');
          const mainWindow = getCurrentWindow();
          console.log('[Title Debug] Got window via Window API:', mainWindow.label);
          await mainWindow.setTitle(title);
          console.log('[Title Debug] set_title succeeded via Window API');
        } catch (e) {
          console.error('[Title Debug] Failed to set Tauri window title:', e);
          // Try alternative approach via document.title
          document.title = title;
        }
      } else {
        // Browser fallback
        document.title = title;
      }
    };
    updateTitle();
  }, [activeFile?.name, activeFile?.isDirty, activeFileId]);

  useEffect(() => {
    const handleCopy = () => {
      // Small timeout to ensure copy action completed/wait for selection
      setTimeout(() => {
        if (editorInstance) {
          const selection = editorInstance.getSelection();
          const model = editorInstance.getModel();
          if (selection && model) {
            const text = model.getValueInRange(selection);
            if (text) {
              addToHistory(text);
            }
          }
        }
      }, 0);
    };

    window.addEventListener('copy', handleCopy);
    window.addEventListener('cut', handleCopy);
    return () => {
      window.removeEventListener('copy', handleCopy);
      window.removeEventListener('cut', handleCopy);
    };
  }, [editorInstance, addToHistory]);

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-background text-foreground">
      <MenuBar />
      <div className="flex-1 flex min-h-0">
        <Sidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <Tabs />
          <EditorArea />
          <SearchResultsPanel />
          <StatusBar />
        </div>
      </div>
      <CharacterPanel isOpen={isCharacterPanelOpen} onClose={closeCharacterPanel} />
      <ColumnEditor isOpen={isColumnEditorOpen} onClose={closeColumnEditor} />
      <ClipboardHistoryPanel isOpen={isClipboardHistoryOpen} onClose={closeClipboardHistory} />
      <FindInFilesModal />
      <ReplaceInFilesModal />
      <FindReplaceDialog isOpen={isFindDialogOpen} onClose={closeFindDialog} initialTab={findDialogTab} />
    </div>
  );
}

export default App;
