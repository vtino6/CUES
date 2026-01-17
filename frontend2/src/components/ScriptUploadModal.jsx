import React, { useState } from "react";
import { uploadScript } from "../API/api";
import "./ScriptUploadModal.css";

const ScriptUploadModal = ({ isOpen, onClose, onSubmit, playId, playTitle }) => {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      // Validate file type
      const extension = selectedFile.name.split('.').pop().toLowerCase();
      if (!['txt', 'pdf'].includes(extension)) {
        setError("Please select a .txt or .pdf file");
        setFile(null);
        return;
      }
      setError(null);
      setFile(selectedFile);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setError("Please select a file");
      return;
    }
    if (!playId) {
      setError("Please select a play first");
      return;
    }

    try {
      setUploading(true);
      setError(null);
      await uploadScript(file, playId);
      setFile(null);
      if (onSubmit) {
        await onSubmit();
      }
      onClose();
    } catch (error) {
      console.error("Error uploading script:", error);
      setError(error.response?.data?.error || "Failed to upload script. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const handleClose = () => {
    setFile(null);
    setError(null);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div className="modal-content script-upload-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Upload Script</h2>
          {playTitle && <p className="modal-subtitle">For: {playTitle}</p>}
          <button className="modal-close-btn" onClick={handleClose}>
            ✕
          </button>
        </div>
        <form onSubmit={handleSubmit} className="script-upload-form">
          <div className="form-group">
            <label htmlFor="script-file">Script File *</label>
            <input
              id="script-file"
              type="file"
              accept=".txt,.pdf"
              onChange={handleFileChange}
              required
              disabled={uploading}
            />
            <p className="file-hint">Supported formats: .txt, .pdf (max 10MB)</p>
            {file && (
              <div className="file-info">
                <span className="file-name">📄 {file.name}</span>
                <span className="file-size">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </span>
              </div>
            )}
          </div>

          {error && <div className="error-message">{error}</div>}

          <div className="form-actions">
            <button
              type="button"
              className="btn-cancel"
              onClick={handleClose}
              disabled={uploading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-submit"
              disabled={uploading || !file}
            >
              {uploading ? "Uploading..." : "Upload Script"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ScriptUploadModal;





