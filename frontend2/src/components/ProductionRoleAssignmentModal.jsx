import { useState, useEffect } from "react";
import { getProductionParticipants, assignProductionRoles } from "../API/api";
import { useProductionPermissions } from "../hooks/useProductionPermissions";
import { useAuth } from "../context/AuthContext";
import "./ProductionRoleAssignmentModal.css";

const ProductionRoleAssignmentModal = ({ isOpen, onClose, productionId, production, onRolesUpdated }) => {
  const { user } = useAuth();
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingUserId, setEditingUserId] = useState(null);
  const [selectedRoles, setSelectedRoles] = useState({});
  const { canManageProduction } = useProductionPermissions(productionId);
  
  // Also check if user is the creator (they automatically have DIRECTOR + ADMIN)
  const isCreator = production?.createdBy?.id === user?.id;
  const canManage = canManageProduction || isCreator;

  useEffect(() => {
    if (!isOpen || !productionId) return;
    loadParticipants();
  }, [isOpen, productionId]);

  const loadParticipants = async () => {
    try {
      setLoading(true);
      const response = await getProductionParticipants(productionId);
      setParticipants(response.data || []);
    } catch (error) {
      console.error("Error loading participants:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleEditRoles = (participant) => {
    setEditingUserId(participant.user.id);
    // Initialize selected roles with current roles
    setSelectedRoles({
      ...selectedRoles,
      [participant.user.id]: new Set(participant.roles || []),
    });
  };

  const handleRoleToggle = (userId, role) => {
    const currentRoles = selectedRoles[userId] || new Set();
    const newRoles = new Set(currentRoles);
    
    if (newRoles.has(role)) {
      newRoles.delete(role);
    } else {
      newRoles.add(role);
    }
    
    setSelectedRoles({
      ...selectedRoles,
      [userId]: newRoles,
    });
  };

  const handleSaveRoles = async (userId) => {
    try {
      const rolesArray = Array.from(selectedRoles[userId] || []);
      await assignProductionRoles(productionId, userId, rolesArray);
      setEditingUserId(null);
      await loadParticipants(); // Refresh list
      if (onRolesUpdated) {
        onRolesUpdated(); // Notify parent component
      }
    } catch (error) {
      console.error("Error assigning roles:", error);
      alert("Failed to assign roles: " + (error.response?.data?.error || error.message));
    }
  };

  const handleCancel = () => {
    setEditingUserId(null);
    setSelectedRoles({});
  };

  const handleClose = () => {
    setEditingUserId(null);
    setSelectedRoles({});
    onClose();
  };

  if (!isOpen || !canManage) return null;

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div className="modal-content role-assignment-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>Manage Participant Roles</h2>
            {production?.code && (
              <p className="modal-subtitle">Production: {production.code}</p>
            )}
          </div>
          <button className="modal-close-btn" onClick={handleClose}>
            ✕
          </button>
        </div>

        <div className="modal-body">
          {loading ? (
            <div className="role-assignment-loading">Loading participants...</div>
          ) : (
            <div className="participants-list">
              {participants.length === 0 ? (
                <p className="no-participants">No participants yet.</p>
              ) : (
                participants.map((participant) => {
                  const user = participant.user;
                  const isEditing = editingUserId === user.id;
                  const userRoles = participant.roles || [];
                  const editingRoles = selectedRoles[user.id] || new Set(userRoles);

                  return (
                    <div key={user.id} className="participant-item">
                      <div className="participant-info">
                        <span className="participant-name">
                          {user.name} {user.last} (@{user.username})
                        </span>
                        {!isEditing && (
                          <div className="participant-roles">
                            {userRoles.length > 0 ? (
                              userRoles.map((role) => (
                                <span key={role} className="role-badge">
                                  {role}
                                </span>
                              ))
                            ) : (
                              <span className="no-roles">No roles assigned</span>
                            )}
                          </div>
                        )}
                      </div>

                      {isEditing ? (
                        <div className="role-editor">
                          <div className="role-checkboxes">
                            {["DIRECTOR", "ADMIN", "ACTOR"].map((role) => (
                              <label key={role} className="role-checkbox">
                                <input
                                  type="checkbox"
                                  checked={editingRoles.has(role)}
                                  onChange={() => handleRoleToggle(user.id, role)}
                                />
                                <span>{role}</span>
                              </label>
                            ))}
                          </div>
                          <div className="role-editor-actions">
                            <button
                              onClick={() => handleSaveRoles(user.id)}
                              className="save-roles-btn"
                            >
                              Save
                            </button>
                            <button
                              onClick={handleCancel}
                              className="cancel-roles-btn"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          onClick={() => handleEditRoles(participant)}
                          className="edit-roles-btn"
                        >
                          Edit Roles
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductionRoleAssignmentModal;
