import React, { useState, useMemo, useEffect, useRef } from "react";
import ScriptUploadModal from "../components/ScriptUploadModal";
import ScriptReader from "../components/ScriptReader";
import PermissionGate from "../components/PermissionGate";
import { getScriptsByPlay, parseScript, rematchScriptCharacters, getScriptScenes, selectScriptForProduction } from "../API/api";
import { useAuth } from "../context/AuthContext";
import { useProduction } from "../context/ProductionContext";
import "./ScriptPage.css";

const ScriptPage = ({
  plays,
  characters,
  assignments,
  selectedPlayId,
  onPlaySelect,
  onDataRefresh,
  productionParticipations,
  productions,
}) => {
  const { user, hasRole } = useAuth();
  const { selectedProduction } = useProduction();
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [scripts, setScripts] = useState([]);
  const [selectedScript, setSelectedScript] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showControls, setShowControls] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const lastSyncedProductionScript = useRef(null);

  // Handle navigation from Cue (check sessionStorage)
  useEffect(() => {
    const navigateToScene = sessionStorage.getItem("navigateToScene");
    if (navigateToScene && selectedScript) {
      sessionStorage.removeItem("navigateToScene");
      // Scroll to scene after a delay to ensure script is loaded
      setTimeout(() => {
        const sceneElement = document.querySelector(`[data-scene-key="${navigateToScene}"]`);
        if (!sceneElement) {
          // Try alternative selectors - look for scene text in the document
          const allElements = document.querySelectorAll('*');
          for (const elem of allElements) {
            const text = elem.textContent || '';
            if (text.includes(navigateToScene) || (navigateToScene.split(' ').length > 0 && text.includes(navigateToScene.split(' ')[0]))) {
              elem.scrollIntoView({ behavior: "smooth", block: "start" });
              elem.classList.add("highlight-scene");
              setTimeout(() => {
                elem.classList.remove("highlight-scene");
              }, 2000);
              return;
            }
          }
        } else {
          sceneElement.scrollIntoView({ behavior: "smooth", block: "start" });
          sceneElement.classList.add("highlight-scene");
          setTimeout(() => {
            sceneElement.classList.remove("highlight-scene");
          }, 2000);
        }
      }, 1000);
    }
  }, [selectedScript]);

  // Filter plays based on selected production
  const availablePlays = useMemo(() => {
    // If no production is selected, return empty array
    if (!selectedProduction) {
      return [];
    }

    // First, try to get plays from the selected production directly
    if (selectedProduction?.plays && selectedProduction.plays.length > 0) {
      // Use plays from the production object directly
      return selectedProduction.plays;
    }

    // Fallback: filter from the plays prop if production doesn't have plays loaded
    if (plays && plays.length > 0) {
      // Filter plays by production_id if available
      return plays.filter((play) => {
        const playProductionId = play.production?.id ? Number(play.production.id) : play.production_id ? Number(play.production_id) : null;
        const selectedId = Number(selectedProduction.id);
        return playProductionId === selectedId;
      });
    }

    return [];
  }, [plays, selectedProduction]);

  // Find user's production for the selected play
  const userProductionForPlay = useMemo(() => {
    if (!selectedPlayId) return null;
    const numericId = Number(selectedPlayId);

    // First preference: a production the current user has joined
    const participationProduction = productionParticipations?.find((participation) => {
      const production = participation.production;
      if (production?.plays && production.plays.length > 0) {
        return production.plays.some(play => play?.id === numericId) && production?.isActive;
      }
      return false;
    })?.production;
    if (participationProduction) return participationProduction;

    // Directors/Admins can manage productions they created even if they didn't "join"
    const isAdminOrDirector = hasRole("ADMIN") || hasRole("DIRECTOR");
    if (isAdminOrDirector && productions?.length) {
      return productions.find(
        (production) =>
          production?.plays && production.plays.some(play => play?.id === numericId) &&
          production?.isActive &&
          production?.createdBy?.id === user?.id
      );
    }

    return null;
  }, [selectedPlayId, productionParticipations, productions, hasRole, user]);

  useEffect(() => {
    if (!userProductionForPlay?.id || !selectedScript?.id) return;
    const cacheKey = `${userProductionForPlay.id}-${selectedScript.id}`;
    if (lastSyncedProductionScript.current === cacheKey) return;

    (async () => {
      try {
        await selectScriptForProduction(userProductionForPlay.id, selectedScript.id);
        lastSyncedProductionScript.current = cacheKey;
      } catch (error) {
        console.error("Error ensuring production script selection:", error);
      }
    })();
  }, [userProductionForPlay?.id, selectedScript?.id]);

  // Load scripts for selected play
  useEffect(() => {
    if (selectedPlayId) {
      loadScripts();
    } else {
      setScripts([]);
      setSelectedScript(null);
    }
  }, [selectedPlayId]);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showMenu && !event.target.closest('.zen-menu-btn') && !event.target.closest('.zen-menu-panel')) {
        setShowMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showMenu]);

  // Poll for script selection changes from other users
  useEffect(() => {
    if (!userProductionForPlay || !selectedPlayId) return;

    const pollInterval = setInterval(async () => {
      try {
        // Refresh production participations to get updated production data
        if (onDataRefresh) {
          await onDataRefresh();
        }
        
        // Check if production's selected script changed
        const updatedProduction = productionParticipations?.find((p) => 
          p.production?.id === userProductionForPlay.id
        )?.production;
        
        if (updatedProduction?.selectedScript?.id && 
            updatedProduction.selectedScript.id !== selectedScript?.id) {
          // Script selection changed, update local state
          const response = await getScriptsByPlay(selectedPlayId);
          const newScript = response.data?.find(s => s.id === updatedProduction.selectedScript.id);
          if (newScript) {
            setSelectedScript(newScript);
            setScripts(response.data || []);
          }
        }
      } catch (error) {
        console.error("Error polling for script selection:", error);
      }
    }, 3000); // Poll every 3 seconds

    return () => clearInterval(pollInterval);
  }, [userProductionForPlay, selectedPlayId, selectedScript, productionParticipations, onDataRefresh]);

  const loadScripts = async () => {
    if (!selectedPlayId) return;
    
    try {
      setLoading(true);
      const response = await getScriptsByPlay(selectedPlayId);
      setScripts(response.data || []);
      
      // Auto-select script based on session's selected script, or most recent
      if (response.data && response.data.length > 0) {
        let scriptToSelect = null;
        
        // First, check if production has a selected script
        if (userProductionForPlay?.selectedScript?.id) {
          scriptToSelect = response.data.find(s => s.id === userProductionForPlay.selectedScript.id);
        }
        
        // If no production selection, use most recent script
        if (!scriptToSelect && !selectedScript) {
          scriptToSelect = response.data.sort((a, b) => 
            new Date(b.uploadedAt) - new Date(a.uploadedAt)
          )[0];
        }
        
        if (scriptToSelect) {
          setSelectedScript(scriptToSelect);
        }
      }
    } catch (error) {
      console.error("Error loading scripts:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleScriptUpload = async () => {
    // Clear selected script since we're uploading a new one
    setSelectedScript(null);
    await loadScripts();
    if (onDataRefresh) {
      await onDataRefresh();
    }
    // Auto-select the newly uploaded script (should be the only one now)
    setTimeout(async () => {
      try {
        const response = await getScriptsByPlay(selectedPlayId);
        if (response.data && response.data.length > 0) {
          const newest = response.data.sort((a, b) => 
            new Date(b.uploadedAt) - new Date(a.uploadedAt)
          )[0];
          setSelectedScript(newest);
          setScripts(response.data);
          
          // Update session's selected script to the newly uploaded one
          if (userProductionForPlay && newest) {
            try {
              await selectScriptForProduction(userProductionForPlay.id, newest.id);
            } catch (error) {
              console.error("Error updating production script selection:", error);
            }
          }
        }
      } catch (error) {
        console.error("Error loading new script:", error);
      }
    }, 1000);
  };

  const handleParseScript = async (scriptId) => {
    try {
      setLoading(true);
      await parseScript(scriptId);
      await loadScripts();
      // Re-select the parsed script
      const updatedScript = scripts.find(s => s.id === scriptId);
      if (updatedScript) {
        setSelectedScript(updatedScript);
      }
    } catch (error) {
      console.error("Error parsing script:", error);
      alert(error.response?.data?.error || "Failed to parse script");
    } finally {
      setLoading(false);
    }
  };

  const handleRematchCharacters = async (scriptId) => {
    try {
      setLoading(true);
      await rematchScriptCharacters(scriptId);
      await loadScripts();
      // Re-select the script to refresh
      const updatedScript = scripts.find(s => s.id === scriptId);
      if (updatedScript) {
        setSelectedScript(updatedScript);
      }
      // Force refresh of script lines by updating selectedScript
      setSelectedScript({ ...updatedScript, id: scriptId });
    } catch (error) {
      console.error("Error re-matching characters:", error);
      alert(error.response?.data?.error || "Failed to re-match characters");
    } finally {
      setLoading(false);
    }
  };

  // Get selected play info
  const selectedPlay = useMemo(() => {
    if (!selectedPlayId || !plays) return null;
    return plays.find((p) => p.id === selectedPlayId);
  }, [selectedPlayId, plays]);

  // Get user's assigned characters for the selected play
  const myAssignedCharacters = useMemo(() => {
    if (!user || !selectedPlayId || !assignments) return [];
    
    return assignments
      .filter((assignment) => {
        return (
          assignment.user?.id === user.id &&
          assignment.character?.play?.id === Number(selectedPlayId)
        );
      })
      .map((assignment) => assignment.character)
      .filter((char) => char != null);
  }, [user, selectedPlayId, assignments]);

  return (
    <div 
      className="script-page zen-mode"
      onMouseEnter={() => setShowControls(true)}
      onMouseLeave={() => setShowControls(false)}
    >
      {/* Play Selector */}
      {!selectedPlayId && (
        <div className="play-selector-container">
          <div className="play-selector">
            <h2>Select a Play</h2>
            <p>Choose a play to view and read its script</p>
            {availablePlays && availablePlays.length > 0 ? (
              <div className="play-selector-grid">
                {availablePlays.map((play) => (
                  <div
                    key={play.id}
                    className="play-selector-card"
                    onClick={() => onPlaySelect && onPlaySelect(play.id)}
                  >
                    <span className="play-selector-icon">📜</span>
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
                <span className="empty-icon">📜</span>
                {!selectedProduction ? (
                  <p>Please select a production from the dropdown in the top right to view plays.</p>
                ) : (
                  <p>No plays available in this production.</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Content - Zen Mode */}
      {selectedPlayId && (
        <div className="script-zen-container">
          {/* Floating Menu Button - Top Right */}
          <button
            className={`zen-menu-btn ${showControls ? 'visible' : ''}`}
            onClick={() => setShowMenu(!showMenu)}
            title="Menu"
          >
            ⋯
          </button>

          {/* Floating Menu - Appears on menu click */}
          {showMenu && (
            <div className="zen-menu-panel">
              {/* Play Info */}
              {selectedPlay && (
                <div className="zen-menu-play-info">
                  <h3>{selectedPlay.title}</h3>
                  {selectedPlay.author && (
                    <p className="zen-menu-author">{selectedPlay.author}</p>
                  )}
                </div>
              )}
              <button
                className="zen-menu-item"
                onClick={() => {
                  onPlaySelect && onPlaySelect(null);
                  setShowMenu(false);
                }}
              >
                Change Play
              </button>
              {scripts.length > 0 && (
                <div className="zen-menu-item-group">
                  <label>Script:</label>
                  <select
                    value={selectedScript?.id || ""}
                    onChange={async (e) => {
                      const script = scripts.find(s => s.id === Number(e.target.value));
                      setSelectedScript(script);
                      
                      if (userProductionForPlay && script) {
                        try {
                          await selectScriptForProduction(userProductionForPlay.id, script.id);
                        } catch (error) {
                          console.error("Error updating production script selection:", error);
                        }
                      }
                      setShowMenu(false);
                    }}
                    className="zen-script-select"
                  >
                    {scripts.map((script) => (
                      <option key={script.id} value={script.id}>
                        {script.fileName} {script.isParsed ? "✓" : ""}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              {selectedScript && !selectedScript.isParsed && (
                <PermissionGate privilege="MANAGE_SCRIPTS">
                  <button
                    className="zen-menu-item"
                    onClick={() => {
                      handleParseScript(selectedScript.id);
                      setShowMenu(false);
                    }}
                    disabled={loading}
                  >
                    {loading ? "Parsing..." : "Parse Script"}
                  </button>
                </PermissionGate>
              )}
              {selectedScript && selectedScript.isParsed && (
                <PermissionGate privilege="MANAGE_SCRIPTS">
                  <button
                    className="zen-menu-item"
                    onClick={() => {
                      handleRematchCharacters(selectedScript.id);
                      setShowMenu(false);
                    }}
                    disabled={loading}
                  >
                    {loading ? "Re-matching..." : "Re-match Characters"}
                  </button>
                </PermissionGate>
              )}
              <PermissionGate privilege="MANAGE_SCRIPTS">
                <button
                  className="zen-menu-item"
                  onClick={() => {
                    setIsUploadModalOpen(true);
                    setShowMenu(false);
                  }}
                >
                  Upload Script
                </button>
              </PermissionGate>
            </div>
          )}

          {/* Floating Upload Button - Only for admins/directors */}
          <PermissionGate privilege="MANAGE_SCRIPTS">
            <button
              className={`zen-upload-btn ${showControls ? 'visible' : ''}`}
              onClick={() => setIsUploadModalOpen(true)}
              title="Upload Script"
            >
              +
            </button>
          </PermissionGate>

          {/* Script Reader */}
          {selectedScript && selectedScript.isParsed ? (
            <ScriptReader
              key={`script-${selectedScript.id}-${myAssignedCharacters.length}`}
              script={selectedScript}
              myAssignedCharacters={myAssignedCharacters}
              showControls={showControls}
            />
          ) : selectedScript && !selectedScript.isParsed ? (
            <div className="zen-empty-state">
              <p>Script uploaded. Parsing in progress...</p>
            </div>
          ) : scripts.length === 0 ? (
            <div className="zen-empty-state">
              <p>No script uploaded for this play yet.</p>
              <PermissionGate privilege="MANAGE_SCRIPTS">
                <button
                  className="zen-upload-link"
                  onClick={() => setIsUploadModalOpen(true)}
                >
                  Upload a script
                </button>
              </PermissionGate>
            </div>
          ) : null}
        </div>
      )}

      <ScriptUploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onSubmit={handleScriptUpload}
        playId={selectedPlayId}
        playTitle={selectedPlay?.title}
      />
    </div>
  );
};

export default ScriptPage;

