import { useState, useEffect } from "react";

interface NoteEditorProps {
  isOpen: boolean;
  dateKey: string;
  existing?: { text: string };
  onClose: () => void;
  onSave: (text: string) => void;
  onDelete: () => void;
}

export function NoteEditor({
  isOpen,
  dateKey,
  existing,
  onClose,
  onSave,
  onDelete,
}: NoteEditorProps) {
  const [text, setText] = useState("");

  // Reset the text whenever the modal opens or the dateKey changes
  useEffect(() => {
    if (isOpen) {
      setText(existing?.text || "");
    }
  }, [isOpen, existing, dateKey]);

  if (!isOpen) return null;

  // Format the header label gracefully
  let headerLabel = "";
  
  if (dateKey.startsWith("plan-")) {
    const parts = dateKey.split("-");
    const planId = parts[1];
    if (planId) {
      const planName = planId.charAt(0).toUpperCase() + planId.slice(1);
      headerLabel = `${planName} Plan Journal`;
    } else {
      headerLabel = "Plan Journal";
    }
  } else if (dateKey) {
    try {
      const parsedDate = new Date(dateKey + "T00:00:00");
      if (!isNaN(parsedDate.getTime())) {
        headerLabel = parsedDate.toLocaleDateString("en-US", {
          weekday: "long",
          month: "long",
          day: "numeric",
          year: "numeric",
        });
      } else {
        headerLabel = dateKey;
      }
    } catch {
      headerLabel = dateKey;
    }
  }

  const handleSave = () => {
    onSave(text.trim());
    onClose();
  };

  const handleDelete = () => {
    if (window.confirm("Are you sure you want to delete this note?")) {
      onDelete();
      onClose();
    }
  };

  return (
    <div 
      className="calendar-overlay" 
      onClick={onClose}
      style={{
        position: "fixed",
        top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: "rgba(0,0,0,0.6)", // Darkens the background
        zIndex: 9999, // Forces it above the bottom nav and other cards
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem"
      }}
    >
      <div
        className="calendar-modal"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: "500px",
          width: "100%",
          backgroundColor: "var(--color-cream)", // Opaque background so Amen button doesn't bleed through
          padding: "1.5rem",
          display: "flex",
          flexDirection: "column",
          gap: "1rem",
          borderRadius: "16px",
          boxShadow: "0 10px 30px rgba(0,0,0,0.2)"
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 style={{ margin: 0, fontSize: "1.25rem", color: "var(--color-forest)", fontFamily: "var(--font-heading)" }}>
            {headerLabel}
          </h2>
          <button
            onClick={onClose}
            style={{
              background: "transparent",
              border: "none",
              cursor: "pointer",
              color: "var(--color-sage)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "0.5rem",
            }}
            aria-label="Close note editor"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Write your thoughts, prayers, or reflections here..."
          style={{
            width: "100%",
            minHeight: "200px",
            padding: "1rem",
            borderRadius: "12px",
            border: "1px solid rgba(0,0,0,0.1)",
            fontSize: "1rem",
            fontFamily: "var(--font-body)",
            lineHeight: 1.5,
            color: "var(--color-forest)",
            resize: "vertical",
            backgroundColor: "#fff", // White background for the text area
            boxSizing: "border-box",
          }}
          autoFocus
        />

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          {existing?.text ? (
            <button
              onClick={handleDelete}
              style={{
                padding: "0.75rem 1rem",
                background: "transparent",
                border: "none",
                color: "#dc2626",
                fontWeight: 600,
                cursor: "pointer",
                fontSize: "0.9rem",
              }}
            >
              Delete
            </button>
          ) : (
            <div />
          )}

          <div style={{ display: "flex", gap: "0.5rem" }}>
            <button
              onClick={onClose}
              style={{
                padding: "0.75rem 1.25rem",
                background: "transparent",
                border: "1px solid rgba(0,0,0,0.1)",
                borderRadius: "100px",
                color: "var(--color-forest)",
                fontWeight: 600,
                cursor: "pointer",
                fontSize: "0.9rem",
              }}
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              style={{
                padding: "0.75rem 1.5rem",
                background: "var(--color-forest)",
                border: "none",
                borderRadius: "100px",
                color: "white",
                fontWeight: 600,
                cursor: "pointer",
                fontSize: "0.9rem",
              }}
            >
              Save Note
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}