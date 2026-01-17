import React, { useState, useEffect } from "react";
import "./AddCharacterModal.css";

const AddCharacterModal = ({ isOpen, onClose, onSubmit, playId, playTitle, character = null }) => {
  const isEditMode = !!character;
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  // Populate form when editing
  useEffect(() => {
    if (character) {
      setName(character.name || "");
      setDescription(character.description || "");
    } else {
      // Reset form for add mode
      setName("");
      setDescription("");
    }
  }, [character, isOpen]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      alert("Please enter a character name");
      return;
    }
    const characterData = {
      name: name.trim(),
      description: description.trim(),
    };
    if (isEditMode) {
      characterData.id = character.id;
    } else {
      characterData.playId = playId;
    }
    onSubmit(characterData);
    // Reset form
    setName("");
    setDescription("");
    onClose();
  };

  const handleClose = () => {
    setName("");
    setDescription("");
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{isEditMode ? "Edit Character" : "Add Character"}</h2>
          {!isEditMode && playTitle && <p className="modal-subtitle">For: {playTitle}</p>}
          <button className="modal-close-btn" onClick={handleClose}>
            ✕
          </button>
        </div>
        <form onSubmit={handleSubmit} className="character-form">
          <div className="form-group">
            <label htmlFor="character-name">Character Name *</label>
            <input
              id="character-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Hamlet, Ophelia"
              required
              autoFocus
            />
          </div>
          <div className="form-group">
            <label htmlFor="character-description">Description</label>
            <textarea
              id="character-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Character description or notes..."
              rows="4"
            />
          </div>
          <div className="form-actions">
            <button type="button" className="btn-cancel" onClick={handleClose}>
              Cancel
            </button>
            <button type="submit" className="btn-submit">
              {isEditMode ? "Update Character" : "Add Character"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddCharacterModal;

