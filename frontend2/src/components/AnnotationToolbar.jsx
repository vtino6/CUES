import React from "react";
import "./AnnotationToolbar.css";

const AnnotationToolbar = ({ 
  position, 
  onHighlight, 
  onUnderline, 
  onComment, 
  onEdit,
  onClose 
}) => {
  if (!position) return null;

  return (
    <div 
      className="annotation-toolbar"
      style={{
        left: `${position.x}px`,
        top: `${position.y - 50}px`,
      }}
    >
      <button
        className="toolbar-btn highlight-btn"
        onClick={onHighlight}
        title="Highlight"
      >
        <span className="toolbar-icon">🖍️</span>
      </button>
      <button
        className="toolbar-btn underline-btn"
        onClick={onUnderline}
        title="Underline"
      >
        <span className="toolbar-icon">U̲</span>
      </button>
      <button
        className="toolbar-btn comment-btn"
        onClick={onComment}
        title="Add Comment"
      >
        <span className="toolbar-icon">💬</span>
      </button>
      <button
        className="toolbar-btn edit-btn"
        onClick={onEdit}
        title="Edit Line"
      >
        <span className="toolbar-icon">✏️</span>
      </button>
      <button
        className="toolbar-btn close-btn"
        onClick={onClose}
        title="Close"
      >
        <span className="toolbar-icon">×</span>
      </button>
    </div>
  );
};

export default AnnotationToolbar;





