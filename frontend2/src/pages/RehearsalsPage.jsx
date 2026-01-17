import React, { useState, useMemo, useEffect, useRef } from "react";
import AddRehearsalModal from "../components/AddRehearsalModal";
import PermissionGate from "../components/PermissionGate";
import { addRehearsal, updateRehearsal, deleteRehearsal } from "../API/api";
import { useAuth } from "../context/AuthContext";
import { useProduction } from "../context/ProductionContext";
import "./RehearsalsPage.css";

const RehearsalsPage = ({
  rehearsals,
  plays,
  selectedPlayId,
  onPlaySelect,
  onDataRefresh,
  productionParticipations,
  productions,
}) => {
  const { roles, hasRole } = useAuth();
  const { selectedProduction } = useProduction();
  const hasAnyRole = roles && roles.length > 0;
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingRehearsal, setEditingRehearsal] = useState(null);
  const rehearsalRefs = useRef({});

  // Filter rehearsals by selected play
  const filteredRehearsals = useMemo(() => {
    if (!selectedPlayId) return [];
    return rehearsals.filter((rehearsal) => {
      const rehearsalPlayId = rehearsal.play?.id;
      return Number(rehearsalPlayId) === Number(selectedPlayId);
    });
  }, [rehearsals, selectedPlayId]);

  // Handle navigation from Cue (check sessionStorage)
  useEffect(() => {
    const navigateToRehearsal = sessionStorage.getItem("navigateToRehearsal");
    if (navigateToRehearsal && filteredRehearsals.length > 0) {
      // Find the rehearsal and scroll to it
      const rehearsalId = Number(navigateToRehearsal);
      const rehearsal = filteredRehearsals.find(r => r.id === rehearsalId);
      if (rehearsal) {
        // Scroll to the rehearsal card after a short delay to ensure it's rendered
        setTimeout(() => {
          const element = rehearsalRefs.current[rehearsalId];
          if (element) {
            element.scrollIntoView({ behavior: "smooth", block: "center" });
            // Highlight the notes section
            element.classList.add("highlight-notes");
            setTimeout(() => {
              element.classList.remove("highlight-notes");
            }, 2000);
          }
        }, 500);
      }
      // Clear the navigation flag
      sessionStorage.removeItem("navigateToRehearsal");
    }
  }, [filteredRehearsals]);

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

  // Get only scheduled rehearsals (with dates)
  const scheduledRehearsals = useMemo(() => {
    return filteredRehearsals.filter((rehearsal) => rehearsal.date);
  }, [filteredRehearsals]);

  // Handle navigation from Cue (check sessionStorage)
  useEffect(() => {
    const navigateToRehearsal = sessionStorage.getItem("navigateToRehearsal");
    if (navigateToRehearsal && filteredRehearsals.length > 0) {
      // Find the rehearsal and scroll to it
      const rehearsalId = Number(navigateToRehearsal);
      const rehearsal = filteredRehearsals.find(r => r.id === rehearsalId);
      if (rehearsal) {
        // Scroll to the rehearsal card after a short delay to ensure it's rendered
        setTimeout(() => {
          const element = rehearsalRefs.current[rehearsalId];
          if (element) {
            element.scrollIntoView({ behavior: "smooth", block: "center" });
            // Highlight the notes section
            element.classList.add("highlight-notes");
            setTimeout(() => {
              element.classList.remove("highlight-notes");
            }, 2000);
          }
        }, 500);
      }
      // Clear the navigation flag
      sessionStorage.removeItem("navigateToRehearsal");
    }
  }, [filteredRehearsals]);

  // Group rehearsals by date for card display (sorted chronologically)
  const rehearsalsByDateSorted = useMemo(() => {
    const grouped = {};
    scheduledRehearsals.forEach((rehearsal) => {
      if (rehearsal.date) {
        const dateKey = rehearsal.date.split("T")[0]; // Get YYYY-MM-DD format
        if (!grouped[dateKey]) {
          grouped[dateKey] = [];
        }
        grouped[dateKey].push(rehearsal);
      }
    });

    // Convert to array and sort by date
    return Object.entries(grouped)
      .sort(([dateA], [dateB]) => new Date(dateA) - new Date(dateB))
      .map(([date, rehearsals]) => ({
        date,
        rehearsals: rehearsals.sort((a, b) => {
          // Sort by start time if available
          const timeA = a.startTime ? a.startTime : "00:00";
          const timeB = b.startTime ? b.startTime : "00:00";
          return timeA.localeCompare(timeB);
        }),
      }));
  }, [scheduledRehearsals]);

  // Format date for display (e.g., "Wed, Dec 10")
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const months = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];
    const dayName = days[date.getDay()];
    const monthName = months[date.getMonth()];
    const day = date.getDate();
    return `${dayName}, ${monthName} ${day}`;
  };

  // Format time range (e.g., "18:00–21:00")
  const formatTimeRange = (rehearsal) => {
    if (rehearsal.startTime && rehearsal.endTime) {
      const start = rehearsal.startTime.substring(0, 5); // HH:mm
      const end = rehearsal.endTime.substring(0, 5);
      return `${start}–${end}`;
    } else if (rehearsal.startTime) {
      return rehearsal.startTime.substring(0, 5);
    }
    return "TBA";
  };

  const handleAddRehearsal = async (rehearsalData) => {
    try {
      const rehearsalPayload = {
        date: rehearsalData.date,
        startTime: rehearsalData.startTime,
        endTime: rehearsalData.endTime,
        location: rehearsalData.location,
        notes: rehearsalData.notes,
        play: { id: rehearsalData.playId },
      };

      await addRehearsal(rehearsalPayload);
      if (onDataRefresh) {
        await onDataRefresh();
      }
    } catch (error) {
      console.error("Error creating rehearsal:", error);
      const errorMessage =
        error.response?.data?.error ||
        error.message ||
        "Failed to create rehearsal. Please try again.";
      alert(errorMessage);
    }
  };

  const handleUpdateRehearsal = async (rehearsalData) => {
    try {
      const rehearsalPayload = {
        date: rehearsalData.date,
        startTime: rehearsalData.startTime,
        endTime: rehearsalData.endTime,
        location: rehearsalData.location,
        notes: rehearsalData.notes,
      };

      await updateRehearsal(rehearsalData.id, rehearsalPayload);
      if (onDataRefresh) {
        await onDataRefresh();
      }
      setEditingRehearsal(null);
    } catch (error) {
      console.error("Error updating rehearsal:", error);
      const errorMessage =
        error.response?.data?.error ||
        error.message ||
        "Failed to update rehearsal.";
      alert(errorMessage);
    }
  };

  const handleEditClick = (rehearsal) => {
    setEditingRehearsal(rehearsal);
  };

  const handleDeleteClick = async (rehearsal) => {
    if (
      !window.confirm(
        `Are you sure you want to delete this rehearsal?\n\nDate: ${formatDate(
          rehearsal.date
        )}\nTime: ${formatTimeRange(rehearsal)}\n${
          rehearsal.notes ? `Notes: ${rehearsal.notes}` : ""
        }\n\nThis action cannot be undone.`
      )
    ) {
      return;
    }

    try {
      await deleteRehearsal(rehearsal.id);
      if (onDataRefresh) {
        await onDataRefresh();
      }
    } catch (error) {
      console.error("Error deleting rehearsal:", error);
      const errorMessage =
        error.response?.data?.error ||
        error.message ||
        "Failed to delete rehearsal.";
      alert(errorMessage);
    }
  };

  // Get selected play info
  const selectedPlay = useMemo(() => {
    if (!selectedPlayId || !plays) return null;
    return plays.find((p) => p.id === selectedPlayId);
  }, [selectedPlayId, plays]);

  return (
    <div className="rehearsals-page">
      {/* Play Selector */}
      {!selectedPlayId && (
        <div className="play-selector-container">
          <div className="play-selector">
            <h2>Select a Play</h2>
            <p>Choose a play to view and manage its rehearsals</p>
            {availablePlays && availablePlays.length > 0 ? (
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
                  <p>Please select a session from the dropdown in the top right to view plays.</p>
                ) : (
                  <p>No plays available in this session.</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Content */}
      {selectedPlayId && (
        <div className="rehearsals-main-content">
          {/* Header */}
          <div className="rehearsals-header">
            <div className="header-left">
              <h2>Rehearsals</h2>
              {selectedPlay && (
                <span className="play-badge">{selectedPlay.title}</span>
              )}
            </div>
            <div className="header-right">
              <button
                className="change-play-btn"
                onClick={() => onPlaySelect && onPlaySelect(null)}
                title="Change Play"
              >
                Change Play
              </button>
              <span className="rehearsals-count">
                {scheduledRehearsals.length}{" "}
                {scheduledRehearsals.length === 1 ? "rehearsal" : "rehearsals"}
              </span>
              <PermissionGate privilege="CREATE_REHEARSAL">
                <button
                  className="add-rehearsal-btn"
                  onClick={() => setIsAddModalOpen(true)}
                  title="Add Rehearsal"
                >
                  +
                </button>
              </PermissionGate>
            </div>
          </div>

          {/* Cards View */}
          <div className="rehearsals-cards-container">
            {rehearsalsByDateSorted.length === 0 ? (
              <div className="empty-rehearsals-cards">
                <span className="empty-icon">📅</span>
                <p>No scheduled rehearsals</p>
                <p className="empty-subtitle">
                  Click "Create Rehearsal" to schedule your first rehearsal
                </p>
              </div>
            ) : (
              <div className="rehearsals-cards-list">
                {rehearsalsByDateSorted.map(({ date, rehearsals }) => (
                  <div key={date} className="rehearsal-day-card">
                    <div className="rehearsal-day-header">
                      <span className="day-icon">🗓️</span>
                      <span className="day-date">{formatDate(date)}</span>
                    </div>
                    <div className="rehearsal-day-content">
                      {rehearsals.map((rehearsal) => (
                        <div 
                          key={rehearsal.id} 
                          className="rehearsal-item"
                          ref={(el) => {
                            if (el) rehearsalRefs.current[rehearsal.id] = el;
                          }}
                        >
                          <PermissionGate privilege="DELETE_REHEARSAL">
                            <button
                              className="delete-rehearsal-btn-top"
                              onClick={() => handleDeleteClick(rehearsal)}
                              title="Delete Rehearsal"
                            >
                              ✕
                            </button>
                          </PermissionGate>
                          <div className="rehearsal-item-header">
                            <span className="rehearsal-time">
                              {formatTimeRange(rehearsal)}
                            </span>
                            <div className="rehearsal-header-actions">
                              <PermissionGate privilege="UPDATE_REHEARSAL">
                                <button
                                  className="edit-rehearsal-btn"
                                  onClick={() => handleEditClick(rehearsal)}
                                  title="Edit Rehearsal"
                                >
                                  ✏️
                                </button>
                              </PermissionGate>
                            </div>
                          </div>
                          <div className="rehearsal-main">
                            {(rehearsal.notes || rehearsal.location) && (
                              <span className="rehearsal-separator">•</span>
                            )}
                            {rehearsal.notes && (
                              <span className="rehearsal-name" style={{ flex: '1 1 auto', minWidth: 0 }}>
                                {rehearsal.notes}
                              </span>
                            )}
                          </div>
                          {rehearsal.location && (
                            <div className="rehearsal-location">
                              {rehearsal.location}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <AddRehearsalModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleAddRehearsal}
        playId={selectedPlayId}
        playTitle={selectedPlay?.title}
      />
      <AddRehearsalModal
        isOpen={!!editingRehearsal}
        onClose={() => setEditingRehearsal(null)}
        onSubmit={handleUpdateRehearsal}
        playId={selectedPlayId}
        playTitle={selectedPlay?.title}
        rehearsal={editingRehearsal}
      />
    </div>
  );
};

export default RehearsalsPage;
