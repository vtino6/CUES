import React, { useState, useMemo } from "react";
import EntityCard from "../components/EntityCard";
import AddPlayModal from "../components/AddPlayModal";
import PlayInfoModal from "../components/PlayInfoModal";
import { addPlay, updatePlay, deletePlay } from "../API/api";
import PermissionGate from "../components/PermissionGate";
import { useAuth } from "../context/AuthContext";
import { useProduction } from "../context/ProductionContext";
import "./Page.css";

const PlaysPage = ({ plays, assignments, productionParticipations, productions, onCardClick, onDataRefresh }) => {
  const { hasRole, hasPrivilege, user, roles } = useAuth();
  const { selectedProduction } = useProduction();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedPlay, setSelectedPlay] = useState(null);
  const [isInfoModalOpen, setIsInfoModalOpen] = useState(false);
  
  // Check if user has any roles assigned
  const hasAnyRole = roles && roles.length > 0;
  const isActor = hasRole("ACTOR");
  
  // Filter plays based on selected production
  const filteredPlays = useMemo(() => {
    // If no production is selected, show all plays (library mode)
    if (!selectedProduction) {
      return plays || [];
    }

    // If production is selected, show only plays from that production
    if (selectedProduction?.plays && selectedProduction.plays.length > 0) {
      const productionPlayIds = new Set(selectedProduction.plays.map(p => Number(p.id)));
      return (plays || []).filter((play) => {
        const playId = Number(play.id);
        return productionPlayIds.has(playId);
      });
    }

    // Production selected but has no plays
    return [];
  }, [plays, selectedProduction]);

  const handleAddPlay = async (playData) => {
    try {
      await addPlay(playData);
      if (onDataRefresh) {
        await onDataRefresh();
      }
    } catch (error) {
      console.error("Error adding play:", error);
      alert("Failed to add play.");
    }
  };

  const handleUpdatePlay = async (playData) => {
    try {
      await updatePlay(playData.id, playData);
      if (onDataRefresh) {
        await onDataRefresh();
      }
      // Update selectedPlay if it's the one being edited
      if (selectedPlay && selectedPlay.id === playData.id) {
        setSelectedPlay({ ...selectedPlay, ...playData });
      }
    } catch (error) {
      console.error("Error updating play:", error);
      const errorMessage = error.response?.data?.error || error.message || "Failed to update play.";
      alert(errorMessage);
    }
  };

  const handleInfoClick = (play) => {
    setSelectedPlay(play);
    setIsInfoModalOpen(true);
  };

  const handleCloseInfoModal = () => {
    setIsInfoModalOpen(false);
    setSelectedPlay(null);
  };

  const handleDeletePlay = async (play) => {
    if (window.confirm(`Are you sure you want to delete "${play.title}"? This action cannot be undone.`)) {
      try {
        await deletePlay(play.id);
        if (onDataRefresh) {
          await onDataRefresh();
        }
      } catch (error) {
        console.error("Error deleting play:", error);
        alert(error.response?.data?.error || "Failed to delete play.");
      }
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="header-left">
          <h1>Plays</h1>
        </div>
        <div className="header-right">
          <span className="section-count">
            {filteredPlays?.length || 0} {filteredPlays?.length === 1 ? "play" : "plays"}
          </span>
          <PermissionGate privilege="CREATE_PLAY">
            <button
              className="add-character-btn"
              onClick={() => setIsAddModalOpen(true)}
              title="Create New Play"
            >
              +
            </button>
          </PermissionGate>
        </div>
      </div>

      {!filteredPlays || filteredPlays.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">🎭</span>
          <h2>No Plays Yet</h2>
          <p>{selectedProduction ? "This production doesn't have any plays yet." : "No plays have been created yet. Create your first play to get started."}</p>
        </div>
      ) : (
        <div className="card-grid">
          {filteredPlays.map((play) => {
            // Check if actor has assignments in this play
            const hasAssignment = hasRole("ACTOR") && user
              ? (assignments || []).some(
                  (a) =>
                    a.user?.id === user.id &&
                    a.character?.play?.id === play.id
                )
              : false;
            
            return (
              <EntityCard
                key={`play-${play.id}`}
                entity={play}
                type="play"
                onClick={() => onCardClick && onCardClick(play, "play")}
                onInfoClick={handleInfoClick}
                onDelete={hasPrivilege("DELETE_PLAY") ? handleDeletePlay : null}
                badge={hasAssignment ? "Assigned" : null}
              />
            );
          })}
        </div>
      )}

      <AddPlayModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleAddPlay}
      />
      <PlayInfoModal
        isOpen={isInfoModalOpen}
        onClose={handleCloseInfoModal}
        play={selectedPlay}
        productions={productions}
        onUpdate={handleUpdatePlay}
      />
    </div>
  );
};

export default PlaysPage;

