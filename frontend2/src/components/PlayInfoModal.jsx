import React, { useState } from "react";
import AddPlayModal from "./AddPlayModal";
import PermissionGate from "./PermissionGate";
import "./PlayInfoModal.css";

const PlayInfoModal = ({ isOpen, onClose, play, productions = [], onUpdate }) => {
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  if (!isOpen || !play) return null;

  // Filter productions linked to this play
  const playProductions = (productions || []).filter(
    (production) => production.plays && production.plays.some(p => Number(p.id) === Number(play.id))
  );

  const formatDate = (dateString) => {
    if (!dateString) return "Not set";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content play-info-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>{play.title || "Untitled Play"}</h2>
            {play.author && <p className="modal-subtitle">by {play.author}</p>}
          </div>
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <PermissionGate privilege="UPDATE_PLAY">
              <button
                className="edit-play-btn"
                onClick={() => {
                  setIsEditModalOpen(true);
                }}
                title="Edit Play"
              >
                ✏️
              </button>
            </PermissionGate>
            <button className="modal-close-btn" onClick={onClose}>
              ✕
            </button>
          </div>
        </div>
        <div className="play-info-content">
          <div className="info-grid">
            {play.description && (
              <div className="info-item">
                <span className="info-label">Description</span>
                <p className="info-value">{play.description}</p>
              </div>
            )}
            <div className="info-item">
              <span className="info-label">Premiere</span>
              <span className="info-value">{formatDate(play.premiereDate)}</span>
            </div>
            {play.characters && play.characters.length > 0 && (
              <div className="info-item">
                <span className="info-label">Characters</span>
                <span className="info-value">{play.characters.length}</span>
              </div>
            )}
            {play.genre && (
              <div className="info-item">
                <span className="info-label">Genre</span>
                <span className="info-value">{play.genre}</span>
              </div>
            )}
            {play.year && (
              <div className="info-item">
                <span className="info-label">Year</span>
                <span className="info-value">{play.year}</span>
              </div>
            )}
          </div>
          
          {playProductions.length > 0 && (
            <div className="productions-section">
              <span className="productions-section-label">Productions ({playProductions.length})</span>
              <div className="productions-list">
                {playProductions.map((production) => (
                  <div key={production.id} className="production-chip">
                    <span className="production-code">{production.code}</span>
                    <span className="production-id">#{production.id}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      <AddPlayModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSubmit={async (playData) => {
          if (onUpdate) {
            await onUpdate(playData);
          }
          setIsEditModalOpen(false);
        }}
        play={play}
      />
    </div>
  );
};

export default PlayInfoModal;

