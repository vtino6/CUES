import React, { useState, useEffect } from "react";
import "./AddRehearsalModal.css";

const AddRehearsalModal = ({
  isOpen,
  onClose,
  onSubmit,
  playId,
  playTitle,
  rehearsal = null,
}) => {
  const isEditMode = !!rehearsal;
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");

  // Populate form when editing
  useEffect(() => {
    if (rehearsal) {
      // Format date for input (YYYY-MM-DD)
      if (rehearsal.date) {
        const dateObj = new Date(rehearsal.date);
        const year = dateObj.getFullYear();
        const month = String(dateObj.getMonth() + 1).padStart(2, "0");
        const day = String(dateObj.getDate()).padStart(2, "0");
        setDate(`${year}-${month}-${day}`);
      } else {
        setDate("");
      }

      // Format time for input (HH:mm)
      if (rehearsal.startTime) {
        const timeStr = rehearsal.startTime.substring(0, 5); // Get HH:mm format
        setStartTime(timeStr);
      } else {
        setStartTime("");
      }

      if (rehearsal.endTime) {
        const timeStr = rehearsal.endTime.substring(0, 5); // Get HH:mm format
        setEndTime(timeStr);
      } else {
        setEndTime("");
      }

      setLocation(rehearsal.location || "");
      setNotes(rehearsal.notes || "");
    } else {
      // Reset form for add mode
      setDate("");
      setStartTime("");
      setEndTime("");
      setLocation("");
      setNotes("");
    }
  }, [rehearsal, isOpen]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!date.trim()) {
      alert("Please select a date");
      return;
    }
    if (!startTime.trim()) {
      alert("Please enter a start time");
      return;
    }
    const rehearsalData = {
      date: date.trim(),
      startTime: startTime.trim(),
      endTime: endTime.trim() || null,
      location: location.trim() || null,
      notes: notes.trim() || null,
      playId: playId,
    };
    if (isEditMode) {
      rehearsalData.id = rehearsal.id;
    }
    onSubmit(rehearsalData);
    // Reset form
    if (!isEditMode) {
      setDate("");
      setStartTime("");
      setEndTime("");
      setLocation("");
      setNotes("");
    }
    onClose();
  };

  const handleClose = () => {
    setDate("");
    setStartTime("");
    setEndTime("");
    setLocation("");
    setNotes("");
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div
        className="modal-content rehearsal-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2>{isEditMode ? "Edit Rehearsal" : "Create Rehearsal"}</h2>
          {playTitle && <p className="modal-subtitle">For: {playTitle}</p>}
          <button className="modal-close-btn" onClick={handleClose}>
            ✕
          </button>
        </div>
        <form onSubmit={handleSubmit} className="rehearsal-form">
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="rehearsal-date">Date *</label>
              <input
                id="rehearsal-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                autoFocus
              />
            </div>
            <div className="form-group">
              <label htmlFor="rehearsal-start-time">Start Time *</label>
              <input
                id="rehearsal-start-time"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="rehearsal-end-time">End Time</label>
              <input
                id="rehearsal-end-time"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="rehearsal-location">Location</label>
            <input
              id="rehearsal-location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., Main Theater, Room B"
            />
          </div>
          <div className="form-group">
            <label htmlFor="rehearsal-notes">Notes / Type</label>
            <input
              id="rehearsal-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Fight Rehearsal, Full Cast, Act 1 Scene 2"
            />
          </div>
          <div className="form-actions">
            <button type="button" className="btn-cancel" onClick={handleClose}>
              Cancel
            </button>
            <button type="submit" className="btn-submit">
              {isEditMode ? "Update Rehearsal" : "Create Rehearsal"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddRehearsalModal;
