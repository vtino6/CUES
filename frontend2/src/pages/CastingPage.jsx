import React, { useMemo, useEffect, useRef, useState, useCallback } from "react";
import AvailableActorCard from "../components/AvailableActorCard";
import CharacterSlot from "../components/CharacterSlot";
import AddCharacterModal from "../components/AddCharacterModal";
import PermissionGate from "../components/PermissionGate";
import { useAuth } from "../context/AuthContext";
import { useProduction } from "../context/ProductionContext";
import {
  addAssignment,
  deleteAssignment,
  addCharacter,
  updateCharacter,
  deleteCharacter,
} from "../API/api";
import "./CastingPage.css";

const CastingPage = ({
  actors,
  characters,
  assignments,
  plays,
  selectedPlayId,
  onPlaySelect,
  onDataRefresh,
  onCardClick,
  productionParticipations,
  productions,
}) => {
  const { hasPrivilege, hasRole, user, roles } = useAuth();
  const { selectedProduction } = useProduction();
  const isActor = hasRole("ACTOR");
  const hasAnyRole = roles && roles.length > 0;

  // Filter plays based on selected session
  const availablePlays = useMemo(() => {
    // If no session is selected, return empty array
    if (!selectedProduction) {
      return [];
    }

    // Get plays from the selected session
    if (selectedProduction?.plays && selectedProduction.plays.length > 0) {
      const productionPlayIds = new Set(selectedProduction.plays.map(p => Number(p.id)));
      return (plays || []).filter((play) => {
        const playId = Number(play.id);
        return productionPlayIds.has(playId);
      });
    }

    return [];
  }, [plays, selectedProduction]);
  const [selectedActorId, setSelectedActorId] = useState(null);
  const [pendingCharacterIds, setPendingCharacterIds] = useState(new Set());
  const [windowWidth, setWindowWidth] = React.useState(window.innerWidth);
  const [isAddModalOpen, setIsAddModalOpen] = React.useState(false);
  const [editingCharacter, setEditingCharacter] = React.useState(null);
  const [modalSelectedPlay, setModalSelectedPlay] = React.useState(null);
  const [currentPage, setCurrentPage] = React.useState({});
  const assignmentRefs = useRef({});

  // Handle navigation from Cue (check sessionStorage)
  useEffect(() => {
    const highlightAssignment = sessionStorage.getItem("highlightAssignment");
    if (highlightAssignment && assignments.length > 0) {
      const assignmentId = Number(highlightAssignment);
      const assignment = assignments.find(a => a.id === assignmentId);
      if (assignment) {
        setTimeout(() => {
          const element = assignmentRefs.current[assignmentId];
          if (element) {
            element.scrollIntoView({ behavior: "smooth", block: "center" });
            element.classList.add("highlight-assignment");
            setTimeout(() => {
              element.classList.remove("highlight-assignment");
            }, 2000);
          }
        }, 500);
      }
      sessionStorage.removeItem("highlightAssignment");
    }
  }, [assignments]);

  React.useEffect(() => {
    const handleResize = () => {
      setWindowWidth(window.innerWidth);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Filter characters and assignments by selected play (must be defined before savePendingAssignments)
  const filteredCharacters = useMemo(() => {
    if (!selectedPlayId) return [];
    // Convert to numbers for comparison to handle string/number type mismatches
    const selectedId = Number(selectedPlayId);
    const filtered = characters.filter((char) => {
      const charPlayId = char.play?.id ? Number(char.play.id) : null;
      return charPlayId === selectedId;
    });
    return filtered;
  }, [characters, selectedPlayId]);

  const filteredAssignments = useMemo(() => {
    if (!selectedPlayId) return [];
    const filteredCharIds = new Set(filteredCharacters.map((c) => c.id));
    return assignments.filter((assignment) =>
      filteredCharIds.has(assignment.character?.id)
    );
  }, [assignments, filteredCharacters, selectedPlayId]);

  // Save pending assignments when actor changes
  const savePendingAssignments = useCallback(async (actorId, characterIds) => {
    if (!actorId || characterIds.size === 0) return;
    
    if (!hasPrivilege("MANAGE_ASSIGNMENTS")) {
      alert("You don't have permission to create assignments.");
      return;
    }

    const actor = actors.find((a) => a.id === actorId);
    if (!actor) return;

    // Get existing assignments for this actor
    const existingAssignments = filteredAssignments.filter(
      (a) => a.user?.id === actorId
    );
    const existingCharacterIds = new Set(
      existingAssignments.map((a) => a.character?.id).filter(Boolean)
    );

    // Create assignments for new characters
    const newCharacterIds = Array.from(characterIds).filter(
      (charId) => !existingCharacterIds.has(charId)
    );

    try {
      for (const characterId of newCharacterIds) {
        const assignmentData = {
          userId: actorId,
          characterId: characterId,
          assignedDate: new Date().toISOString().split("T")[0],
        };
        await addAssignment(assignmentData);
      }
      
      if (newCharacterIds.length > 0 && onDataRefresh) {
        await onDataRefresh();
      }
    } catch (error) {
      console.error("Error creating assignments:", error);
      alert("Failed to create some assignments.");
    }
  }, [hasPrivilege, actors, filteredAssignments, addAssignment, onDataRefresh]);

  // Handle actor selection
  const handleActorSelect = async (actorId) => {
    // If clicking the same actor, deselect them
    if (selectedActorId === actorId) {
      // Save pending selections before deselecting
      if (pendingCharacterIds.size > 0) {
        await savePendingAssignments(selectedActorId, pendingCharacterIds);
      }
      setSelectedActorId(null);
      setPendingCharacterIds(new Set());
      return;
    }

    // If there's a previously selected actor, save their pending selections
    if (selectedActorId && pendingCharacterIds.size > 0) {
      await savePendingAssignments(selectedActorId, pendingCharacterIds);
    }

    // Set new actor and clear pending selections
    setSelectedActorId(actorId);
    setPendingCharacterIds(new Set());
  };

  // Save pending assignments when play changes
  useEffect(() => {
    if (selectedActorId && pendingCharacterIds.size > 0) {
      savePendingAssignments(selectedActorId, pendingCharacterIds);
      setSelectedActorId(null);
      setPendingCharacterIds(new Set());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPlayId]);

  // Handle character selection toggle
  const handleCharacterToggle = (characterId) => {
    if (!selectedActorId) {
      alert("Please select an actor first.");
      return;
    }

    setPendingCharacterIds((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(characterId)) {
        newSet.delete(characterId);
      } else {
        newSet.add(characterId);
      }
      return newSet;
    });
  };


  // Map assignments to characters for quick lookup (now supports multiple)
  const assignmentsByCharacter = useMemo(() => {
    const map = {};
    filteredAssignments.forEach((assignment) => {
      if (assignment.character?.id) {
        if (!map[assignment.character.id]) {
          map[assignment.character.id] = [];
        }
        map[assignment.character.id].push(assignment);
      }
    });
    return map;
  }, [filteredAssignments]);

  // Count assignments per actor (for the selected play only)
  const assignmentCountByActor = useMemo(() => {
    const map = {};
    filteredAssignments.forEach((assignment) => {
      if (assignment.user?.id) {
        map[assignment.user.id] = (map[assignment.user.id] || 0) + 1;
      }
    });
    return map;
  }, [filteredAssignments]);

  // Get current actor's assigned characters for the selected play
  const myAssignedCharacters = useMemo(() => {
    if (!isActor || !selectedPlayId || !user) return [];

    const userId = user.id;
    return filteredAssignments
      .filter((assignment) => assignment.user?.id === userId)
      .map((assignment) => assignment.character)
      .filter((char) => char != null);
  }, [filteredAssignments, isActor, selectedPlayId, user]);

  // Check if a character is assigned to the current actor
  const isMyCharacter = (characterId) => {
    if (!isActor || !user) return false;
    return myAssignedCharacters.some((char) => char.id === characterId);
  };


  const handleRemoveAssignment = async (assignmentId) => {
    if (window.confirm("Remove this assignment?")) {
      try {
        await deleteAssignment(assignmentId);
        if (onDataRefresh) {
          await onDataRefresh();
        }
      } catch (error) {
        console.error("Error removing assignment:", error);
        alert("Failed to remove assignment.");
      }
    }
  };

  const handleOpenAddModal = (playTitle, playId) => {
    setModalSelectedPlay({ title: playTitle, id: playId });
    setIsAddModalOpen(true);
  };

  const handleCloseAddModal = () => {
    setIsAddModalOpen(false);
    setEditingCharacter(null);
    setModalSelectedPlay(null);
  };

  const handleEditCharacter = (character) => {
    setEditingCharacter(character);
    setIsAddModalOpen(true);
  };

  const handleAddCharacter = async (characterData) => {
    try {
      const isEditMode = !!characterData.id;

      if (isEditMode) {
        // Update existing character
        const updateData = {
          name: characterData.name,
          description: characterData.description || "",
        };
        await updateCharacter(characterData.id, updateData);
        if (onDataRefresh) {
          await onDataRefresh();
        }
        setEditingCharacter(null);
        setIsAddModalOpen(false);
      } else {
        // Create new character
        // Use selectedPlayId if available, otherwise use playId from form
        const playId = selectedPlayId || characterData.playId;

        const newCharacter = {
          name: characterData.name,
          description: characterData.description || "",
        };

        // Add play reference if we have a play ID
        if (playId) {
          newCharacter.play = { id: playId };
          console.log("Creating character with play ID:", playId);
        } else {
          console.warn("No play ID provided for character creation");
        }

        console.log("Creating character:", newCharacter);
        const response = await addCharacter(newCharacter);
        console.log("Character created successfully:", response.data);
        console.log("Created character play relationship:", {
          characterId: response.data?.id,
          playId: response.data?.play?.id,
          playTitle: response.data?.play?.title,
          selectedPlayId: selectedPlayId,
        });

        if (onDataRefresh) {
          await onDataRefresh();
          console.log("Data refreshed after character creation");
        }
      }
    } catch (error) {
      console.error(
        `Error ${characterData.id ? "updating" : "adding"} character:`,
        error
      );
      console.error("Error details:", {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        headers: error.response?.headers,
      });

      let errorMessage = `Failed to ${
        characterData.id ? "update" : "add"
      } character.`;
      if (error.response?.status === 403) {
        errorMessage = `You don't have permission to ${
          characterData.id ? "update" : "create"
        } characters. Please contact an administrator.`;
      } else if (error.response?.status === 401) {
        errorMessage = "Your session has expired. Please log in again.";
        // Don't redirect here - let the axios interceptor handle it
      } else if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error.message) {
        errorMessage = error.message;
      }

      // Only show alert if not 401 (interceptor will redirect)
      if (error.response?.status !== 401) {
        alert(errorMessage);
      }
    }
  };

  const handleDeleteCharacter = async (characterId, characterName) => {
    // Check if character has assignments
    const hasAssignments = filteredAssignments.some(
      (a) => a.character?.id === characterId
    );

    let confirmMessage = `Are you sure you want to delete "${characterName}"?`;
    if (hasAssignments) {
      confirmMessage += `\n\nThis character has assignments. Deleting will also remove all associated assignments.`;
    }

    if (window.confirm(confirmMessage)) {
      try {
        await deleteCharacter(characterId);
        if (onDataRefresh) {
          await onDataRefresh();
        }
      } catch (error) {
        console.error("Error deleting character:", error);
        const errorMessage =
          error.response?.data?.error ||
          error.message ||
          "Failed to delete character.";
        alert(errorMessage);
      }
    }
  };

  // Get selected play info
  const selectedPlay = useMemo(() => {
    if (!selectedPlayId || !plays) return null;
    const selectedId = Number(selectedPlayId);
    return plays.find((p) => Number(p.id) === selectedId);
  }, [selectedPlayId, plays]);

  // Group characters (should only be one play now, but keeping structure for consistency)
  const charactersByPlay = useMemo(() => {
    if (!selectedPlayId || filteredCharacters.length === 0) return {};
    const playTitle = selectedPlay?.title || "Selected Play";
    return { [playTitle]: filteredCharacters };
  }, [filteredCharacters, selectedPlayId, selectedPlay]);

  const CHARACTERS_PER_PAGE = 3;

  const getPaginatedCharacters = (characters, playTitle) => {
    const page = currentPage[playTitle] || 1;
    const startIndex = (page - 1) * CHARACTERS_PER_PAGE;
    const endIndex = startIndex + CHARACTERS_PER_PAGE;
    return characters.slice(startIndex, endIndex);
  };

  const getTotalPages = (charCount) => {
    return Math.ceil(charCount / CHARACTERS_PER_PAGE);
  };

  const handlePageChange = (playTitle, newPage) => {
    setCurrentPage((prev) => ({
      ...prev,
      [playTitle]: newPage,
    }));
  };

  // Get layout class based on character count (1-6)
  const getLayoutClass = (count) => {
    return `layout-${count}`;
  };

  return (
    <>
    <div className="casting-page">
        {/* Play Selector */}
        {!selectedPlayId && (
          <div className="play-selector-container">
            <div className="play-selector">
              <h2>Select a Play</h2>
              <p>
                {!hasAnyRole
                  ? "Please contact an administrator to assign you a role."
                  : isActor
                  ? "Choose a play you're cast in to view your characters"
                  : "Choose a play to view and manage its casting"}
              </p>
              {!hasAnyRole ? (
                <div className="play-selector-empty">
                  <span className="empty-icon">🔒</span>
                  <h3>No Role Assigned</h3>
                  <p>
                    You need a role to access plays. Please contact an
                    administrator.
                  </p>
                </div>
              ) : availablePlays && availablePlays.length > 0 ? (
                <div className="play-selector-grid">
                  {availablePlays.map((play) => (
                    <div
                      key={play.id}
                      className="play-selector-card"
                      onClick={() => onPlaySelect && onPlaySelect(play.id)}
                    >
                      <span className="play-selector-icon">🎭</span>
                      <div className="play-selector-info">
                        <h3>{play.title}</h3>
                        {play.author && (
                          <p className="play-selector-author">{play.author}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="play-selector-empty">
                  <span className="empty-icon">🎭</span>
                  {!selectedProduction ? (
                    <>
                      <h3>No Production Selected</h3>
                      <p>Please select a production from the dropdown in the top right to view plays.</p>
                    </>
                  ) : isActor ? (
                    <>
                      <h3>No Plays Assigned</h3>
                      <p>
                        You haven't been assigned to any characters in any plays
                        yet. Once you're cast, your plays will appear here.
                      </p>
                    </>
                  ) : (
                    <>
                      <h3>No Plays Available</h3>
                      <p>This session doesn't have any plays yet.</p>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Main Content Area - Left/Right Split */}
        {selectedPlayId && (
          <div className={`casting-main-split ${isActor ? "actor-view" : ""}`}>
            {/* Left Sidebar - Actors (hidden for actors) */}
            {!isActor && (
              <div className="actors-sidebar">
                <div className="sidebar-header">
                  <h2>Available Actors</h2>
                  <span className="sidebar-count">
                    {actors.length} {actors.length === 1 ? "actor" : "actors"}
                  </span>
                </div>
                <div className="actors-list">
                  {actors.length === 0 ? (
                    <div className="empty-actors">
                      <span className="empty-icon">👤</span>
                      <p>No actors available</p>
                    </div>
                  ) : (
                    actors.map((actor) => (
                      <AvailableActorCard
                        key={`actor-${actor.id}`}
                        actor={actor}
                        assignmentCount={assignmentCountByActor[actor.id] || 0}
                        isSelected={selectedActorId === actor.id}
                        onClick={() => handleActorSelect(actor.id)}
                      />
                    ))
                  )}
                </div>
              </div>
            )}

            {/* Right Side - Character Slots */}
            <div className="characters-main">
              {/* My Roles Summary Bar (for actors only) */}
              {isActor && myAssignedCharacters.length > 0 && (
                <div className="my-roles-summary">
                  <div className="my-roles-header">
                    <span className="my-roles-icon">⭐</span>
                    <h3>My Roles</h3>
                  </div>
                  <div className="my-roles-list">
                    {myAssignedCharacters.map((character) => (
                      <span key={character.id} className="my-role-badge">
                        {character.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              <div className="section-header">
                <div className="header-left-casting">
                  <h2>Character Slots</h2>
                  {selectedPlay && (
                    <span className="play-badge">{selectedPlay.title}</span>
                  )}
                </div>
                <div className="header-right">
                  <span className="section-count">
                    {filteredCharacters.length}{" "}
                    {filteredCharacters.length === 1
                      ? "character"
                      : "characters"}
                  </span>
                  <PermissionGate privilege="CREATE_CHARACTER">
                    <button
                      className="add-character-btn"
                      onClick={() => {
                        if (selectedPlayId) {
                          handleOpenAddModal(
                            selectedPlay?.title || "Play",
                            selectedPlayId
                          );
                        }
                      }}
                      title="Add Character"
                      disabled={!selectedPlayId}
                    >
                      +
                    </button>
                  </PermissionGate>
                </div>
              </div>

              {Object.keys(charactersByPlay).map((playTitle) => {
                const playCharacters = charactersByPlay[playTitle];
                const totalCharacters = playCharacters.length;
                const displayCharacters = getPaginatedCharacters(
                  playCharacters,
                  playTitle
                );
                const displayCount = displayCharacters.length;
                const layoutClass = getLayoutClass(displayCount);
                const play = playCharacters.find((c) => c.play)?.play;
                const totalPages = getTotalPages(totalCharacters);
                const currentPageNum = currentPage[playTitle] || 1;

                return (
                  <div key={playTitle} className="play-group">
                    {Object.keys(charactersByPlay).length > 1 && (
                      <h3 className="play-title">{playTitle}</h3>
                    )}
                    <div className={`character-slots-grid ${layoutClass}`}>
                      {displayCharacters.map((character) => {
                        const assignment = (assignmentsByCharacter[character.id] || [])[0];
                        return (
                          <div
                            key={`character-wrapper-${character.id}`}
                            ref={(el) => {
                              if (el && assignment?.id) {
                                assignmentRefs.current[assignment.id] = el;
                              }
                            }}
                          >
                            <CharacterSlot
                              key={`character-${character.id}`}
                              character={character}
                              assignments={
                                assignmentsByCharacter[character.id] || []
                              }
                              onRemoveAssignment={handleRemoveAssignment}
                              onEditCharacter={handleEditCharacter}
                              onDeleteCharacter={handleDeleteCharacter}
                              isMyCharacter={isMyCharacter(character.id)}
                              isPending={pendingCharacterIds.has(character.id)}
                              isSelectable={!!selectedActorId}
                              onToggleSelect={() => handleCharacterToggle(character.id)}
                            />
                          </div>
                        );
                      })}
                    </div>
                    {totalPages > 1 && (
                      <div className="pagination-controls">
                        <button
                          className="pagination-btn pagination-arrow"
                          onClick={() =>
                            handlePageChange(playTitle, currentPageNum - 1)
                          }
                          disabled={currentPageNum === 1}
                          title="Previous page"
                        >
                          ◀
                        </button>
                        <span className="pagination-info">
                          Page {currentPageNum} of {totalPages}
                        </span>
                        <button
                          className="pagination-btn pagination-arrow"
                          onClick={() =>
                            handlePageChange(playTitle, currentPageNum + 1)
                          }
                          disabled={currentPageNum === totalPages}
                          title="Next page"
                        >
                          ▶
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Play Selector Button (when play is selected) */}
        {selectedPlayId && (
          <div className="play-selector-bar">
            <button
              className="change-play-btn"
              onClick={() => onPlaySelect && onPlaySelect(null)}
              title="Change Play"
            >
              ← Change Play
            </button>
          </div>
        )}
      </div>

      <AddCharacterModal
        isOpen={isAddModalOpen}
        onClose={handleCloseAddModal}
        onSubmit={handleAddCharacter}
        playId={modalSelectedPlay?.id || selectedPlayId}
        playTitle={modalSelectedPlay?.title || selectedPlay?.title}
        character={editingCharacter}
      />
    </>
  );
};

export default CastingPage;
