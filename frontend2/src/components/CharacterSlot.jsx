import React from "react";
import PermissionGate from "./PermissionGate";
import "./CharacterSlot.css";

const CharacterSlot = ({ 
  character, 
  assignments = [], 
  onRemoveAssignment, 
  onDeleteCharacter, 
  onEditCharacter, 
  isMyCharacter = false,
  isPending = false,
  isSelectable = false,
  onToggleSelect
}) => {
  const assignmentCount = assignments.length;
  const hasAssignments = assignmentCount > 0;

  const handleSlotClick = (e) => {
    // Don't trigger if clicking on buttons or chips
    if (e.target.closest('button') || e.target.closest('.actor-chip')) {
      return;
    }
    if (isSelectable && onToggleSelect) {
      onToggleSelect();
    }
  };

  return (
    <div
      onClick={handleSlotClick}
      className={`character-slot ${isPending ? "pending-selection" : ""} ${hasAssignments ? "filled" : "empty"} ${isMyCharacter ? "my-character" : ""} ${isSelectable ? "selectable" : ""}`}
    >
      <div className="slot-header">
        <div className="header-left">
          <span className="character-icon">🎪</span>
          <span className="character-name">{character.name}</span>
        </div>
        <div className="header-right">
          {hasAssignments && (
            <div className="assignment-count-badge">
              <span className="people-icon">👥</span>
              <span className="count-number">{assignmentCount}</span>
            </div>
          )}
          {onEditCharacter && (
            <PermissionGate privilege="UPDATE_CHARACTER">
              <button
                className="edit-character-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  onEditCharacter(character);
                }}
                title="Edit character"
              >
                ✏️
              </button>
            </PermissionGate>
          )}
          {onDeleteCharacter && (
            <PermissionGate privilege="DELETE_CHARACTER">
              <button
                className="delete-character-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteCharacter(character.id, character.name);
                }}
                title="Delete character"
              >
                ✕
              </button>
            </PermissionGate>
          )}
        </div>
      </div>

      {hasAssignments ? (
        <div className="slot-content filled-content">
          <div className="assigned-actors-chips">
            {assignments.map((assignment) => (
              <div key={assignment.id} className="actor-chip">
                <span className="chip-name">{assignment.user ? `${assignment.user.name} ${assignment.user.last || ''}`.trim() : "Unknown"}</span>
                {onRemoveAssignment && (
                  <PermissionGate privilege="MANAGE_ASSIGNMENTS">
                    <button
                      className="chip-remove-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveAssignment(assignment.id);
                      }}
                      title="Remove assignment"
                    >
                      ✕
                    </button>
                  </PermissionGate>
                )}
              </div>
            ))}
          </div>
          {isSelectable && (
            <div className="selection-hint-filled">
              <span className="selection-placeholder-small">Click to assign more actors</span>
            </div>
          )}
        </div>
      ) : (
        <div className="slot-content empty-content">
          <div className="selection-hint">
            {isSelectable ? (
              <span className="select-here">Click to assign actor</span>
            ) : (
              <span className="selection-placeholder">Select an actor first</span>
            )}
          </div>
        </div>
      )}

      {character.description && (
        <div className="slot-footer">
          <p className="character-description">{character.description}</p>
        </div>
      )}
    </div>
  );
};

export default CharacterSlot;
