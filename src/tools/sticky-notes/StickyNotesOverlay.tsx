import React, { useEffect, useState, useMemo } from 'react';
import { OnPageStickyNote } from './OnPageStickyNote';
import { StickyNote } from './types';
import {
  getCurrentDomain,
  getCurrentPathname,
  getStickyNotes,
  subscribeStickyNotes,
  getStickyNotesVisibility,
  subscribeStickyVisibility,
  updateStickyNoteTextById,
  updateStickyNoteColorById,
  updateStickyNotePositionById,
  updateStickyNoteSizeById,
  deleteStickyNoteById,
} from './stickyNotesEngine';

/**
 * Persistent on-page overlay for sticky notes.
 * This overlay lives independently of the StickyNotesTool sidebar drawer,
 * ensuring that sticky notes remain visible on the webpage when the user
 * closes the tool panel, switches tools, or closes the sidebar.
 */
export const StickyNotesOverlay: React.FC = () => {
  const [notes, setNotes] = useState<StickyNote[]>(() => getStickyNotes());
  const [isVisible, setIsVisible] = useState<boolean>(() => getStickyNotesVisibility());
  const [pathname, setPathname] = useState<string>(() => getCurrentPathname());

  const domain = useMemo(() => getCurrentDomain(), []);

  // Subscribe to storage changes & visibility toggles
  useEffect(() => {
    const unsubNotes = subscribeStickyNotes((updatedNotes) => {
      setNotes(updatedNotes);
    });

    const unsubVis = subscribeStickyVisibility((visible) => {
      setIsVisible(visible);
    });

    return () => {
      unsubNotes();
      unsubVis();
    };
  }, []);

  // Listen for SPA navigation URL changes
  useEffect(() => {
    const handleLocationChange = () => {
      setPathname(getCurrentPathname());
    };

    window.addEventListener('popstate', handleLocationChange);
    return () => {
      window.removeEventListener('popstate', handleLocationChange);
    };
  }, []);

  // Filter notes that belong to the current webpage
  const pageNotes = useMemo(() => {
    return notes.filter((n) => n.domain === domain && n.pathname === pathname);
  }, [notes, domain, pathname]);

  if (!isVisible || pageNotes.length === 0) {
    return null;
  }

  return (
    <div
      id="auzaar-sticky-notes-layer"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2147483630,
        pointerEvents: 'none',
      }}
    >
      {pageNotes.map((note) => (
        <div key={note.id} style={{ pointerEvents: 'auto' }}>
          <OnPageStickyNote
            note={note}
            onUpdateText={updateStickyNoteTextById}
            onUpdateColor={updateStickyNoteColorById}
            onUpdatePosition={updateStickyNotePositionById}
            onUpdateSize={updateStickyNoteSizeById}
            onDelete={deleteStickyNoteById}
          />
        </div>
      ))}
    </div>
  );
};
