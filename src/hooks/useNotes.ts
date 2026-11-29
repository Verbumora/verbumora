// src/hooks/useNotes.ts
import { useCallback, useEffect, useState } from "react";

export type Note = {
  text: string;
  updatedAt: number;
};

export type NotesMap = Record<string, Note>;

const STORAGE_KEY = "verbumora-notes";

function loadNotes(): NotesMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

function persist(map: NotesMap) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch (e) {
    console.error("Failed to save notes", e);
  }
}

export function useNotes() {
  const [notes, setNotes] = useState<NotesMap>(() => loadNotes());

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) setNotes(loadNotes());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const getNote = useCallback(
    (dateKey: string): Note | undefined => notes[dateKey],
    [notes]
  );

  const hasNote = useCallback(
    (dateKey: string): boolean => !!notes[dateKey]?.text?.trim(),
    [notes]
  );

  const saveNote = useCallback((dateKey: string, text: string) => {
    const trimmed = text.trim();
    setNotes((prev) => {
      const next = { ...prev };
      if (!trimmed) {
        delete next[dateKey];
      } else {
        next[dateKey] = { text: trimmed, updatedAt: Date.now() };
      }
      persist(next);
      return next;
    });
  }, []);

  const deleteNote = useCallback((dateKey: string) => {
    setNotes((prev) => {
      const next = { ...prev };
      delete next[dateKey];
      persist(next);
      return next;
    });
  }, []);

  const listNotes = useCallback((): { dateKey: string; note: Note }[] => {
    return Object.entries(notes)
      .map(([dateKey, note]) => ({ dateKey, note }))
      .sort((a, b) => b.note.updatedAt - a.note.updatedAt);
  }, [notes]);

  return { notes, getNote, hasNote, saveNote, deleteNote, listNotes };
}