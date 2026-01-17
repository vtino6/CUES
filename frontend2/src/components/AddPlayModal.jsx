import React, { useState, useEffect } from "react";
import "./AddPlayModal.css";

const AddPlayModal = ({ isOpen, onClose, onSubmit, play = null }) => {
  const isEditMode = !!play;
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [description, setDescription] = useState("");
  const [premiereDate, setPremiereDate] = useState("");

  // Populate form when editing
  useEffect(() => {
    if (play) {
      setTitle(play.title || "");
      setAuthor(play.author || "");
      setDescription(play.description || "");
      // Format date for input (YYYY-MM-DD)
      if (play.premiereDate) {
        const date = new Date(play.premiereDate);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        setPremiereDate(`${year}-${month}-${day}`);
      } else {
        setPremiereDate("");
      }
    } else {
      // Reset form for add mode
      setTitle("");
      setAuthor("");
      setDescription("");
      setPremiereDate("");
    }
  }, [play, isOpen]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) {
      alert("Please enter a play title");
      return;
    }
    const playData = {
      title: title.trim(),
      author: author.trim(),
      description: description.trim(),
      premiereDate: premiereDate || null,
    };
    if (isEditMode) {
      playData.id = play.id;
    }
    onSubmit(playData);
    // Reset form
    if (!isEditMode) {
      setTitle("");
      setAuthor("");
      setDescription("");
      setPremiereDate("");
    }
    onClose();
  };

  const handleClose = () => {
    setTitle("");
    setAuthor("");
    setDescription("");
    setPremiereDate("");
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{isEditMode ? "Edit Play" : "Create New Play"}</h2>
          <button className="modal-close-btn" onClick={handleClose}>
            ✕
          </button>
        </div>
        <form onSubmit={handleSubmit} className="play-form">
          <div className="form-group">
            <label htmlFor="play-title">Play Title *</label>
            <input
              id="play-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Hamlet, Romeo and Juliet"
              required
              autoFocus
            />
          </div>
          <div className="form-group">
            <label htmlFor="play-author">Author</label>
            <input
              id="play-author"
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="e.g., William Shakespeare"
            />
          </div>
          <div className="form-group">
            <label htmlFor="play-description">Description</label>
            <textarea
              id="play-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Play description or synopsis..."
              rows="4"
            />
          </div>
          <div className="form-group">
            <label htmlFor="play-premiere">Premiere Date</label>
            <input
              id="play-premiere"
              type="date"
              value={premiereDate}
              onChange={(e) => setPremiereDate(e.target.value)}
            />
          </div>
          <div className="form-actions">
            <button type="button" className="btn-cancel" onClick={handleClose}>
              Cancel
            </button>
            <button type="submit" className="btn-submit">
              {isEditMode ? "Update Play" : "Create Play"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddPlayModal;

