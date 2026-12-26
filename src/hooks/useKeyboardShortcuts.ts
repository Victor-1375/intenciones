import { useEffect } from 'react';

interface ShortcutHandlers {
  onNewIntention: () => void;
  onSearch: () => void;
  onEscape: () => void;
}

function isEditableElement(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') {
    return true;
  }
  return (el as HTMLElement).isContentEditable === true;
}

export function useKeyboardShortcuts({
  onNewIntention,
  onSearch,
  onEscape,
}: ShortcutHandlers): void {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onEscape();
        return;
      }

      if (event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }

      if (isEditableElement(document.activeElement)) {
        return;
      }

      if (event.key === 'n' || event.key === 'N') {
        event.preventDefault();
        onNewIntention();
      } else if (event.key === '/') {
        event.preventDefault();
        onSearch();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onNewIntention, onSearch, onEscape]);
}
