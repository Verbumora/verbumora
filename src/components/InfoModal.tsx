import type { ReactNode } from "react";

interface InfoModalProps {
  title: string;
  onClose: () => void;
  onBack?: () => void;
  children: ReactNode;
}

export default function InfoModal({ title, onClose, onBack, children }: InfoModalProps) {
  return (
    <div className="calendar-overlay" onClick={onClose}>
      <div
        className="calendar-modal"
        onClick={(e) => e.stopPropagation()}
        style={{ maxHeight: "80vh", overflowY: "auto" }}
      >
        <div className="calendar-header">
          {onBack ? (
            <button className="icon-btn light-icon" onClick={onBack} aria-label="Back">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
          ) : (
            <div style={{ width: "20px" }} />
          )}
          <h2>{title}</h2>
          <button className="icon-btn light-icon" onClick={onClose} aria-label="Close">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}