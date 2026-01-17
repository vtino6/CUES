import React, { useState, useEffect, useMemo } from "react";
import {
  getAllProductions,
  createProduction,
  getProductionParticipants,
  deleteProduction,
  joinProduction,
  getMyParticipations,
} from "../API/api";
import { useAuth } from "../context/AuthContext";
import { useProduction } from "../context/ProductionContext";
import { useProductionPermissions } from "../hooks/useProductionPermissions";
import ProductionRoleAssignmentModal from "../components/ProductionRoleAssignmentModal";
import ProductionActions from "../components/ProductionActions";
import "./ProductionDashboardPage.css";

const ProductionDashboardPage = ({
  plays,
  onDataRefresh,
  onPlaySelect,
  onTabChange,
  productionParticipations = [],
  productions: productionsFromProps = [],
}) => {
  const { user } = useAuth();
  const { setSelectedProductionId } = useProduction();
  const [productions, setProductions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedProduction, setSelectedProduction] = useState(null);
  const [participants, setParticipants] = useState({}); // productionId -> participants array
  const [roleModalOpen, setRoleModalOpen] = useState(null); // productionId when modal is open
  const [myParticipations, setMyParticipations] = useState([]); // For regular users
  const [currentPage, setCurrentPage] = useState(1); // For pagination

  useEffect(() => {
    loadMyParticipations();
    loadProductions();
  }, []);

  const loadProductions = async () => {
    try {
      setLoading(true);
      const response = await getAllProductions();
      const productionsData = response.data;
      setProductions(productionsData);

      // Load participants for all productions the user can view
      const participantsMap = {};
      for (const production of productionsData) {
        try {
          const participantsRes = await getProductionParticipants(production.id);
          participantsMap[production.id] = participantsRes.data;
        } catch (error) {
          console.error(
            `Error loading participants for production ${production.id}:`,
            error
          );
          participantsMap[production.id] = [];
        }
      }
      setParticipants(participantsMap);
    } catch (error) {
      console.error("Error loading productions:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadMyParticipations = async () => {
    try {
      setLoading(true);
      const response = await getMyParticipations();
      setMyParticipations(response.data || []);
    } catch (error) {
      console.error("Error loading my participations:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadParticipants = async (productionId) => {
    try {
      const response = await getProductionParticipants(productionId);
      setParticipants((prev) => ({
        ...prev,
        [productionId]: response.data,
      }));
    } catch (error) {
      console.error("Error loading participants:", error);
    }
  };

  const handleCreateProduction = async (productionData) => {
    try {
      await createProduction(productionData);
      await loadProductions();
      await loadMyParticipations();
      setIsCreateModalOpen(false);
      if (onDataRefresh) {
        await onDataRefresh();
      }
    } catch (error) {
      console.error("Error creating production:", error);
      alert(error.response?.data?.error || "Failed to create production");
    }
  };



  const copyToClipboard = (code) => {
    navigator.clipboard.writeText(code);
    alert("Code copied to clipboard!");
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Join production handler for regular users
  const [joinCode, setJoinCode] = useState("");
  const [joinLoading, setJoinLoading] = useState(false);
  const [joinError, setJoinError] = useState("");
  const [joinSuccess, setJoinSuccess] = useState("");

  const handleJoinProduction = async (e) => {
    e.preventDefault();
    if (!joinCode.trim()) {
      setJoinError("Please enter a production code");
      return;
    }

    setJoinLoading(true);
    setJoinError("");
    setJoinSuccess("");

    try {
      await joinProduction(joinCode.trim());
      setJoinSuccess("Successfully joined production!");
      setJoinCode("");
      // Reload participations to show the new production and play info
      await loadMyParticipations();
      if (onDataRefresh) {
        await onDataRefresh();
      }
      setTimeout(() => setJoinSuccess(""), 3000);
    } catch (error) {
      const errorMessage =
        error.response?.data?.error ||
        error.message ||
        "Failed to join production. Please check the code and try again.";
      setJoinError(errorMessage);
    } finally {
      setJoinLoading(false);
    }
  };

  const handleDelete = async (productionId) => {
    if (
      window.confirm(
        "Are you sure you want to delete this production? This action cannot be undone."
      )
    ) {
      try {
        await deleteProduction(productionId);
        // Immediately remove from local state to update UI
        setProductions((prev) => prev.filter((s) => s.id !== productionId));
        setMyParticipations((prev) => 
          prev.filter((p) => p.production?.id !== productionId)
        );
        // Remove from participants map
        setParticipants((prev) => {
          const updated = { ...prev };
          delete updated[productionId];
          return updated;
        });
        // Reload all data sources to ensure consistency
        await loadProductions();
        await loadMyParticipations();
        // Refresh parent component data
        if (onDataRefresh) {
          await onDataRefresh();
        }
      } catch (error) {
        console.error("Error deleting production:", error);
        alert(error.response?.data?.error || "Failed to delete production");
        // Reload on error to ensure state is correct
        await loadProductions();
        await loadMyParticipations();
      }
    }
  };


  // Check if user can manage any productions (is a director/admin of at least one)
  // User is a director/admin if they created any production or have participations with roles
  // Check both props productions and local state productions
  const allProductionsForCheck = useMemo(() => {
    const props = Array.isArray(productionsFromProps) ? productionsFromProps : [];
    const state = Array.isArray(productions) ? productions : [];
    return [...props, ...state];
  }, [productionsFromProps, productions]);

  const canManageAnyProduction = useMemo(() => {
    return (
      allProductionsForCheck.some((production) => production.createdBy?.id === user?.id) ||
      myParticipations.some((p) => {
        const roles = p.roles || [];
        return roles.includes("DIRECTOR") || roles.includes("ADMIN");
      })
    );
  }, [allProductionsForCheck, myParticipations, user]);

  // Get productions to display - either productions user created/manages, or productions they joined
  const productionsToDisplay = useMemo(() => {
    let productions = [];
    
    // Get all active production IDs from the backend (productions that actually exist)
    const activeProductionIds = new Set(
      allProductionsForCheck
        .filter((s) => s.isActive !== false) // Only active productions
        .map((s) => s.id)
    );
    
    if (canManageAnyProduction) {
      // For directors/admins: show productions they created or can manage
      productions = allProductionsForCheck.filter((production) => {
        // Only include active productions
        if (production.isActive === false) return false;
        return (
          production.createdBy?.id === user?.id ||
          myParticipations.some((p) => {
            const roles = p.roles || [];
            return (p.production?.id === production.id && 
                    (roles.includes("DIRECTOR") || roles.includes("ADMIN")));
          })
        );
      });
    } else {
      // For regular users: show productions they joined
      const participations = Array.isArray(myParticipations) ? myParticipations : [];
      productions = participations
        .filter((p) => {
          // Only include participations where the production exists and is active
          const production = p.production;
          if (!production || !production.id) return false;
          if (production.isActive === false) return false;
          // Double-check the production exists in active productions
          if (!activeProductionIds.has(production.id)) return false;
          return production.plays && production.plays.length > 0; // Must have at least one play
        })
        .map((p) => p.production)
        .filter(Boolean); // Remove any null/undefined productions
    }
    
    // Deduplicate productions by ID (in case same production appears in multiple sources)
    const seenIds = new Set();
    return productions.filter((production) => {
      if (!production?.id) return false;
      if (seenIds.has(production.id)) return false;
      // Final check: ensure production is active
      if (production.isActive === false) return false;
      seenIds.add(production.id);
      return true;
    });
  }, [canManageAnyProduction, allProductionsForCheck, myParticipations, user]);

  // Pagination constants and functions (matching CastingPage pattern)
  const PRODUCTIONS_PER_PAGE = 3;

  const getPaginatedProductions = (productions) => {
    if (!productions || !Array.isArray(productions)) return [];
    const startIndex = (currentPage - 1) * PRODUCTIONS_PER_PAGE;
    const endIndex = startIndex + PRODUCTIONS_PER_PAGE;
    return productions.slice(startIndex, endIndex);
  };

  const getTotalPages = (productionCount) => {
    return Math.ceil(productionCount / PRODUCTIONS_PER_PAGE);
  };

  const handlePageChange = (newPage) => {
    setCurrentPage(newPage);
  };

  const displayProductions = getPaginatedProductions(productionsToDisplay || []);
  const totalPages = getTotalPages((productionsToDisplay || []).length);

  if (loading) {
    return (
      <div className="production-dashboard-page">
        <div className="loading">Loading productions...</div>
      </div>
    );
  }

  return (
    <div className="production-dashboard-page">
      <div className="dashboard-header">
        <h2>Dashboard</h2>
      </div>
      <div className="dashboard-main-split">
          {/* Left Side - Join Production Form */}
          <div className="join-production-sidebar">
            <div className="sidebar-header">
              <h3>Join Production</h3>
            </div>
            <form onSubmit={handleJoinProduction} className="join-production-form">
              <div className="form-group">
                <label htmlFor="production-code">Production Code</label>
                <input
                  id="production-code"
                  type="text"
                  value={joinCode}
                  onChange={(e) => {
                    setJoinCode(e.target.value.toUpperCase().trim());
                    setJoinError("");
                  }}
                  placeholder="Enter code"
                  maxLength={6}
                  autoFocus
                  className={joinError ? "error" : ""}
                  disabled={joinLoading}
                />
                <div className="input-hint">6-character code</div>
              </div>

              {joinError && <div className="error-message">{joinError}</div>}
              {joinSuccess && (
                <div className="success-message">{joinSuccess}</div>
              )}

              <button
                type="submit"
                className="join-btn"
                disabled={joinLoading || !joinCode.trim()}
              >
                {joinLoading ? "Joining..." : "Join Production"}
              </button>
            </form>
            
            <button
              className="join-btn"
              onClick={() => setIsCreateModalOpen(true)}
              title="Create Production"
              style={{ marginTop: "12px" }}
            >
              + Create Production
            </button>
          </div>

          {/* Right Side - Productions with Horizontal Scroll */}
          <div className="productions-main">
            <div className="section-header">
              <h3>Your Productions</h3>
              <span className="productions-count-badge">
                {productionsToDisplay.length}
              </span>
            </div>
            {productionsToDisplay.length > 0 ? (
              <>
                <div className="productions-scroll-container">
                  <div className={`productions-grid layout-${displayProductions.length}`}>
                    {displayProductions.map((production) => {
                    const play = production?.plays?.[0];
                    const isCreator = production.createdBy?.id === user?.id;
                    const canManage = isCreator || canManageAnyProduction;

                    const handleProductionCardClick = (e) => {
                      // Don't trigger if clicking on buttons or interactive elements
                      if (e.target.closest('button') || e.target.closest('.production-actions')) {
                        return;
                      }
                      // Set the selected production in the global context
                      setSelectedProductionId(production.id);
                    };

                    return (
                      <div 
                        key={production.id} 
                        className="production-card"
                        onClick={handleProductionCardClick}
                      >
                        {canManage && (
                          <button
                            className="delete-btn-top"
                            onClick={() => handleDelete(production.id)}
                            title="Delete production"
                          >
                            ✕
                          </button>
                        )}
                        <div className="production-card-header">
                          <div className="production-code-display">
                            {production.code}
                          </div>
                          <div className="production-type-badge">
                            🎭
                          </div>
                        </div>

                        {play && (
                          <div className="production-play-info">
                            <div className="play-title">{play.title}</div>
                            {play.author && (
                              <div className="play-author">
                                by {play.author}
                              </div>
                            )}
                            {play.description && (
                              <div className="play-description">
                                {play.description.length > 100 
                                  ? `${play.description.substring(0, 100)}...` 
                                  : play.description}
                              </div>
                            )}
                          </div>
                        )}

                        <div className="production-card-body">
                          <div className="production-info-item">
                            <span className="info-label">👤 Creator:</span>
                            <span className="info-value">
                              {production.createdBy?.name || production.createdBy?.username || "Unknown"}
                            </span>
                          </div>
                          
                          <div className="production-info-item">
                            <span className="info-label">👥 Participants:</span>
                            <span className="info-value">
                              {participants[production.id]?.length || 0}
                              {production.maxParticipants && ` / ${production.maxParticipants}`}
                            </span>
                          </div>
                          
                          {production.createdAt && (
                            <div className="production-info-item">
                              <span className="info-label">📅 Created:</span>
                              <span className="info-value">
                                {new Date(production.createdAt).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric'
                                })}
                              </span>
                            </div>
                          )}
                        </div>

                        {canManage && (
                          <div className="production-card-footer">
                            <div className="production-actions">
                              <button
                                className="manage-roles-btn"
                                onClick={() => setRoleModalOpen(production.id)}
                                title="Manage participant roles"
                              >
                                👥 Manage Roles
                              </button>
                            </div>
                          </div>
                        )}

                      </div>
                    );
                  })}
                  </div>
                </div>
                {totalPages > 1 && (
                  <div className="pagination-controls">
                    <button
                      className="pagination-btn pagination-arrow"
                      onClick={() => handlePageChange(currentPage - 1)}
                      disabled={currentPage === 1}
                      title="Previous page"
                    >
                      ◀
                    </button>
                    <span className="pagination-info">
                      Page {currentPage} of {totalPages}
                    </span>
                    <button
                      className="pagination-btn pagination-arrow"
                      onClick={() => handlePageChange(currentPage + 1)}
                      disabled={currentPage === totalPages}
                      title="Next page"
                    >
                      ▶
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="empty-productions">
                <span className="empty-icon">🔐</span>
                <p>No productions joined yet</p>
                <p className="empty-subtitle">Enter a code to join a production</p>
              </div>
            )}
          </div>
        </div>
        
      {isCreateModalOpen && (
        <CreateProductionModal
          onClose={() => setIsCreateModalOpen(false)}
          onSubmit={handleCreateProduction}
          plays={plays || []}
        />
      )}

      {roleModalOpen && (
        <ProductionRoleAssignmentModal
          isOpen={true}
          onClose={() => setRoleModalOpen(null)}
          productionId={roleModalOpen}
          production={(productionsToDisplay || []).find(s => s.id === roleModalOpen)}
          onRolesUpdated={() => {
            loadParticipants(roleModalOpen);
            if (onDataRefresh) {
              onDataRefresh();
            }
          }}
        />
      )}
    </div>
  );
};

const CreateProductionModal = ({ onClose, onSubmit, plays = [] }) => {
  const [maxParticipants, setMaxParticipants] = useState("");
  const [productionName, setProductionName] = useState("");
  const [playMode, setPlayMode] = useState("new"); // "new" or "existing"
  const [selectedPlayId, setSelectedPlayId] = useState("");
  const [newPlayTitle, setNewPlayTitle] = useState("");
  const [newPlayAuthor, setNewPlayAuthor] = useState("");
  const [newPlayDescription, setNewPlayDescription] = useState("");

  // Get unassigned plays (plays without a production)
  const unassignedPlays = plays.filter(play => !play.production || !play.production.id);

  // Auto-fill production name when play title or selected play changes
  useEffect(() => {
    if (playMode === "new" && newPlayTitle.trim() && !productionName.trim()) {
      setProductionName(newPlayTitle.trim());
    } else if (playMode === "existing" && selectedPlayId) {
      const selectedPlay = unassignedPlays.find(p => p.id === Number(selectedPlayId));
      if (selectedPlay && !productionName.trim()) {
        setProductionName(selectedPlay.title);
      }
    }
  }, [newPlayTitle, selectedPlayId, playMode, productionName, unassignedPlays]);

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (playMode === "existing") {
      if (!selectedPlayId) {
        alert("Please select a play");
        return;
      }
      onSubmit({
        existingPlayId: Number(selectedPlayId),
        name: productionName.trim() || unassignedPlays.find(p => p.id === Number(selectedPlayId))?.title || "",
        maxParticipants: maxParticipants ? Number(maxParticipants) : null,
      });
    } else {
      if (!newPlayTitle.trim()) {
        alert("Please enter a play title");
        return;
      }
      const newPlay = {
        title: newPlayTitle.trim(),
        author: newPlayAuthor.trim() || null,
        description: newPlayDescription.trim() || null,
      };
      onSubmit({
        newPlay: newPlay,
        name: productionName.trim() || newPlayTitle.trim(),
        maxParticipants: maxParticipants ? Number(maxParticipants) : null,
      });
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content production-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2>Create Production</h2>
          <button className="modal-close-btn" onClick={onClose}>
            ✕
          </button>
        </div>
        <form onSubmit={handleSubmit} className="production-form">
          <div className="form-group">
            <label htmlFor="production-name">Production Name *</label>
            <input
              id="production-name"
              type="text"
              value={productionName}
              onChange={(e) => setProductionName(e.target.value)}
              placeholder="e.g., Hamlet Production 2024"
              required
              autoFocus
            />
            <small style={{ color: "#6b7280", fontSize: "12px", marginTop: "4px" }}>
              Defaults to play title if left empty
            </small>
          </div>
          <div className="form-group">
            <label>Play Selection *</label>
            <div style={{ display: "flex", gap: "12px", marginBottom: "12px" }}>
              <label style={{ display: "flex", alignItems: "center", cursor: "pointer" }}>
                <input
                  type="radio"
                  name="playMode"
                  value="new"
                  checked={playMode === "new"}
                  onChange={(e) => setPlayMode(e.target.value)}
                  style={{ marginRight: "6px" }}
                />
                Create New Play
              </label>
              <label style={{ display: "flex", alignItems: "center", cursor: "pointer" }}>
                <input
                  type="radio"
                  name="playMode"
                  value="existing"
                  checked={playMode === "existing"}
                  onChange={(e) => setPlayMode(e.target.value)}
                  style={{ marginRight: "6px" }}
                />
                Select Existing Play
              </label>
            </div>
            
            {playMode === "existing" ? (
              <select
                id="existing-play"
                value={selectedPlayId}
                onChange={(e) => setSelectedPlayId(e.target.value)}
                required={playMode === "existing"}
                style={{ width: "100%", padding: "8px", fontSize: "14px" }}
              >
                <option value="">-- Select a play --</option>
                {unassignedPlays.map((play) => (
                  <option key={play.id} value={play.id}>
                    {play.title} {play.author ? `by ${play.author}` : ""}
                  </option>
                ))}
              </select>
            ) : (
              <>
                <input
                  id="play-title"
                  type="text"
                  value={newPlayTitle}
                  onChange={(e) => setNewPlayTitle(e.target.value)}
                  placeholder="e.g., Hamlet, Romeo and Juliet"
                  required={playMode === "new"}
                  style={{ marginBottom: "12px" }}
                />
                <input
                  id="play-author"
                  type="text"
                  value={newPlayAuthor}
                  onChange={(e) => setNewPlayAuthor(e.target.value)}
                  placeholder="e.g., William Shakespeare"
                  style={{ marginBottom: "12px" }}
                />
                <textarea
                  id="play-description"
                  value={newPlayDescription}
                  onChange={(e) => setNewPlayDescription(e.target.value)}
                  placeholder="Play description or synopsis..."
                  rows="3"
                />
              </>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="max-participants">
              Max Participants (optional)
            </label>
            <input
              id="max-participants"
              type="number"
              min="1"
              value={maxParticipants}
              onChange={(e) => setMaxParticipants(e.target.value)}
              placeholder="Leave empty for unlimited"
            />
          </div>

          <div className="form-actions">
            <button type="button" className="btn-cancel" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-submit">
              Create Production
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProductionDashboardPage;
