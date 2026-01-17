import React, { useState, useEffect, useRef, useMemo } from "react";
import { getScriptLines, getScriptScenes } from "../API/api";
import { useAuth } from "../context/AuthContext";
import AnnotationToolbar from "./AnnotationToolbar";
import "./ScriptReader.css";

const ScriptReader = ({ script, myAssignedCharacters = [], showControls = false }) => {
  const { hasRole } = useAuth();
  const isDirector = hasRole("DIRECTOR") || hasRole("ADMIN");
  const [localShowControls, setLocalShowControls] = useState(false);
  
  const [allLines, setAllLines] = useState([]);
  const [scenes, setScenes] = useState([]);
  const [currentSceneIndex, setCurrentSceneIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [currentLineIndex, setCurrentLineIndex] = useState(0);
  const [highlightMyLines, setHighlightMyLines] = useState(true);
  const [showSceneSelector, setShowSceneSelector] = useState(false);
  const lineRefs = useRef({});
  
  // Annotation state
  const [annotations, setAnnotations] = useState({}); // lineId -> { highlights: [], underlines: [], comments: [] }
  const [selectedText, setSelectedText] = useState(null);
  const [toolbarPosition, setToolbarPosition] = useState(null);
  const [editingLineId, setEditingLineId] = useState(null);
  const [editedText, setEditedText] = useState("");
  
  const scriptContentRef = useRef(null);

  // Get current scene
  const currentScene = useMemo(() => {
    if (scenes.length === 0) return null;
    return scenes[currentSceneIndex] || scenes[0];
  }, [scenes, currentSceneIndex]);

  // Filter lines for current scene
  const lines = useMemo(() => {
    if (!currentScene) return allLines;
    const sceneText = currentScene.text || currentScene;
    const sceneStartIndex = allLines.findIndex(
      (line) => line.scene === sceneText && !line.character
    );
    if (sceneStartIndex === -1) return allLines;
    
    // Find next scene or end of script
    const nextSceneIndex = allLines.findIndex(
      (line, idx) => idx > sceneStartIndex && line.scene && line.scene !== sceneText && !line.character
    );
    
    return allLines.slice(
      sceneStartIndex,
      nextSceneIndex === -1 ? allLines.length : nextSceneIndex
    );
  }, [allLines, currentScene]);

  // Get character IDs for highlighting (only for non-directors)
  const myCharacterIds = useMemo(() => {
    if (isDirector) return [];
    return myAssignedCharacters.map((char) => Number(char.id)).filter(id => !isNaN(id));
  }, [myAssignedCharacters, isDirector]);

  // Load scenes when script changes
  useEffect(() => {
    if (script?.id) {
      loadScenes();
    }
  }, [script]);

  // Load script lines when script changes
  useEffect(() => {
    if (script?.id) {
      loadScriptLines();
    }
  }, [script]);

  // Reset to first scene when scenes change
  useEffect(() => {
    if (scenes.length > 0) {
      setCurrentSceneIndex(0);
      setCurrentLineIndex(0);
    }
  }, [scenes.length]);

  // Re-render when myAssignedCharacters changes (for actors)
  useEffect(() => {
    // Force re-render to update highlighting
  }, [myAssignedCharacters]);

  useEffect(() => {
    // Scroll to current line
    if (lineRefs.current[currentLineIndex]) {
      lineRefs.current[currentLineIndex].scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [currentLineIndex, lines]);

  // Close scene selector when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showSceneSelector && !event.target.closest('.zen-scene-indicator') && !event.target.closest('.zen-scene-selector-dropdown')) {
        setShowSceneSelector(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showSceneSelector]);

  // Handle text selection for annotations
  useEffect(() => {
    const handleSelection = () => {
      const selection = window.getSelection();
      if (selection.toString().trim().length > 0 && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        setToolbarPosition({
          x: rect.left + rect.width / 2,
          y: rect.top,
        });
        setSelectedText({
          text: selection.toString(),
          range: range.cloneRange(),
        });
      } else {
        // Don't clear if clicking on toolbar
        if (!document.activeElement?.closest('.annotation-toolbar')) {
          setToolbarPosition(null);
          setSelectedText(null);
        }
      }
    };

    document.addEventListener('mouseup', handleSelection);
    document.addEventListener('keyup', handleSelection);
    
    return () => {
      document.removeEventListener('mouseup', handleSelection);
      document.removeEventListener('keyup', handleSelection);
    };
  }, []);

  // Annotation handlers
  const handleHighlight = () => {
    if (!selectedText || !selectedText.range) return;
    
    const container = selectedText.range.commonAncestorContainer;
    const lineElement = container.nodeType === Node.TEXT_NODE 
      ? container.parentElement.closest('.zen-line')
      : container.closest('.zen-line');
    
    if (!lineElement) return;
    
    const lineId = lineElement.getAttribute('data-line-id');
    if (!lineId) return;
    
    const highlight = {
      id: Date.now(),
      text: selectedText.text,
      startOffset: selectedText.range.startOffset,
      endOffset: selectedText.range.endOffset,
      color: '#fef3c7', // Yellow highlight
    };
    
    setAnnotations(prev => ({
      ...prev,
      [lineId]: {
        ...prev[lineId],
        highlights: [...(prev[lineId]?.highlights || []), highlight],
      },
    }));
    
    window.getSelection().removeAllRanges();
    setToolbarPosition(null);
    setSelectedText(null);
  };

  const handleUnderline = () => {
    if (!selectedText || !selectedText.range) return;
    
    const container = selectedText.range.commonAncestorContainer;
    const lineElement = container.nodeType === Node.TEXT_NODE 
      ? container.parentElement.closest('.zen-line')
      : container.closest('.zen-line');
    
    if (!lineElement) return;
    
    const lineId = lineElement.getAttribute('data-line-id');
    if (!lineId) return;
    
    const underline = {
      id: Date.now(),
      text: selectedText.text,
      startOffset: selectedText.range.startOffset,
      endOffset: selectedText.range.endOffset,
    };
    
    setAnnotations(prev => ({
      ...prev,
      [lineId]: {
        ...prev[lineId],
        underlines: [...(prev[lineId]?.underlines || []), underline],
      },
    }));
    
    window.getSelection().removeAllRanges();
    setToolbarPosition(null);
    setSelectedText(null);
  };

  const handleComment = () => {
    if (!selectedText || !selectedText.range) return;
    
    const comment = prompt("Enter your comment:");
    if (!comment) return;
    
    const container = selectedText.range.commonAncestorContainer;
    const lineElement = container.nodeType === Node.TEXT_NODE 
      ? container.parentElement.closest('.zen-line')
      : container.closest('.zen-line');
    
    if (!lineElement) return;
    
    const lineId = lineElement.getAttribute('data-line-id');
    if (!lineId) return;
    
    const newComment = {
      id: Date.now(),
      text: selectedText.text,
      comment: comment,
      startOffset: selectedText.range.startOffset,
      endOffset: selectedText.range.endOffset,
    };
    
    setAnnotations(prev => ({
      ...prev,
      [lineId]: {
        ...prev[lineId],
        comments: [...(prev[lineId]?.comments || []), newComment],
      },
    }));
    
    window.getSelection().removeAllRanges();
    setToolbarPosition(null);
    setSelectedText(null);
  };

  const handleEdit = () => {
    if (!selectedText || !selectedText.range) return;
    
    const container = selectedText.range.commonAncestorContainer;
    const lineElement = container.nodeType === Node.TEXT_NODE 
      ? container.parentElement.closest('.zen-line')
      : container.closest('.zen-line');
    
    if (!lineElement) return;
    
    const lineId = lineElement.getAttribute('data-line-id');
    if (!lineId) return;
    
    // Find the line data
    const line = lines.find(l => {
      const lid = l.id || `line-${lines.indexOf(l)}`;
      return lid === lineId;
    });
    if (!line) return;
    
    setEditingLineId(lineId);
    setEditedText(line.lineText || '');
    window.getSelection().removeAllRanges();
    setToolbarPosition(null);
    setSelectedText(null);
  };

  const handleSaveEdit = (lineId) => {
    // Update the line text
    setAllLines(prev => prev.map(line => {
      if ((line.id || line.lineId) === lineId) {
        return { ...line, lineText: editedText };
      }
      return line;
    }));
    setEditingLineId(null);
    setEditedText("");
  };

  const handleCancelEdit = () => {
    setEditingLineId(null);
    setEditedText("");
  };

  // Apply annotations to text
  const applyAnnotations = (text, lineAnnotations) => {
    if (!lineAnnotations || (!lineAnnotations.highlights && !lineAnnotations.underlines)) {
      return text;
    }
    
    // Simple implementation: for now, just return text with annotation markers
    // In a full implementation, we'd need to properly wrap selected text ranges
    let result = text;
    const highlights = lineAnnotations.highlights || [];
    const underlines = lineAnnotations.underlines || [];
    
    // Sort annotations by position (reverse to apply from end to start)
    const allAnnotations = [
      ...highlights.map(h => ({ ...h, type: 'highlight' })),
      ...underlines.map(u => ({ ...u, type: 'underline' })),
    ].sort((a, b) => b.startOffset - a.startOffset);
    
    // Apply annotations from end to start to preserve indices
    allAnnotations.forEach(ann => {
      if (ann.startOffset < result.length && ann.endOffset <= result.length) {
        const before = result.substring(0, ann.startOffset);
        const selected = result.substring(ann.startOffset, ann.endOffset);
        const after = result.substring(ann.endOffset);
        
        const className = ann.type === 'highlight' ? 'zen-annotation-highlight' : 'zen-annotation-underline';
        result = `${before}<span class="${className}">${selected}</span>${after}`;
      }
    });
    
    return result;
  };

  const loadScenes = async () => {
    try {
      const response = await getScriptScenes(script.id);
      const scenesData = response.data || [];
      setScenes(scenesData);
      if (scenesData.length > 0) {
        setCurrentSceneIndex(0);
      }
    } catch (error) {
      console.error("Error loading scenes:", error);
    }
  };

  const loadScriptLines = async () => {
    try {
      setLoading(true);
      const response = await getScriptLines(script.id);
      setAllLines(response.data || []);
      setCurrentLineIndex(0);
    } catch (error) {
      console.error("Error loading script lines:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleNextLine = () => {
    if (currentLineIndex < lines.length - 1) {
      setCurrentLineIndex(currentLineIndex + 1);
    }
  };

  const handlePreviousLine = () => {
    if (currentLineIndex > 0) {
      setCurrentLineIndex(currentLineIndex - 1);
    }
  };

  const handleNextScene = () => {
    if (currentSceneIndex < scenes.length - 1) {
      setCurrentSceneIndex(currentSceneIndex + 1);
      setCurrentLineIndex(0);
    }
  };

  const handlePreviousScene = () => {
    if (currentSceneIndex > 0) {
      setCurrentSceneIndex(currentSceneIndex - 1);
      setCurrentLineIndex(0);
    }
  };

  const jumpToScene = (index) => {
    setCurrentSceneIndex(index);
    setCurrentLineIndex(0);
  };

  const isMyLine = (line) => {
    if (isDirector) return false; // Directors don't highlight character lines
    if (!line.character || !myCharacterIds.length) return false;
    // Handle both numeric and string IDs
    const lineCharId = Number(line.character.id);
    return myCharacterIds.some(id => Number(id) === lineCharId);
  };

  const isSceneMarker = (line) => {
    return line.scene && !line.character;
  };

  const isCurrentLine = (index) => {
    return index === currentLineIndex;
  };

  const isMyTurn = (line, index) => {
    return isMyLine(line) && isCurrentLine(index);
  };

  if (loading) {
    return (
      <div className="script-reader-loading">
        <div className="loading-spinner"></div>
        <p>Loading script...</p>
      </div>
    );
  }

  if (allLines.length === 0) {
    return (
      <div className="script-reader-empty">
        <span className="empty-icon">📄</span>
        <p>No lines found in script.</p>
      </div>
    );
  }

  const currentLine = lines[currentLineIndex];
  const controlsVisible = showControls || localShowControls;

  return (
    <div 
      className="script-reader zen-reader"
      onMouseEnter={() => setLocalShowControls(true)}
      onMouseLeave={() => setLocalShowControls(false)}
    >
      {/* Minimal Scene Indicator - Top Right - Always Visible */}
      {scenes.length > 0 && (
        <>
          <div 
            className="zen-scene-indicator visible"
            onClick={() => setShowSceneSelector(!showSceneSelector)}
          >
            <span className="zen-scene-number">
              Scene {currentSceneIndex + 1} / {scenes.length}
            </span>
            <div className="zen-scene-nav">
              <button
                className="zen-scene-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  handlePreviousScene();
                }}
                disabled={currentSceneIndex === 0}
                title="Previous Scene"
              >
                ‹
              </button>
              <button
                className="zen-scene-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  handleNextScene();
                }}
                disabled={currentSceneIndex === scenes.length - 1}
                title="Next Scene"
              >
                ›
              </button>
            </div>
          </div>

          {/* Scene Selector Dropdown */}
          {showSceneSelector && (
            <div className="zen-scene-selector-dropdown">
              <div className="zen-scene-selector-header">
                <span>Select Scene</span>
                <button
                  className="zen-close-btn"
                  onClick={() => setShowSceneSelector(false)}
                >
                  ×
                </button>
              </div>
              <div className="zen-scene-list">
                {scenes.map((scene, index) => (
                  <button
                    key={index}
                    className={`zen-scene-item ${currentSceneIndex === index ? 'active' : ''}`}
                    onClick={() => {
                      jumpToScene(index);
                      setShowSceneSelector(false);
                    }}
                  >
                    <span className="zen-scene-item-number">{index + 1}</span>
                    <span className="zen-scene-item-text">
                      {scene.text || scene.lineText || `Scene ${index + 1}`}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Scene Title - Subtle */}
      {scenes.length > 0 && currentScene && (
        <div className={`zen-scene-title ${controlsVisible ? 'visible' : ''}`}>
          {currentScene?.text || currentScene?.lineText || `Scene ${currentSceneIndex + 1}`}
        </div>
      )}

      {/* Floating Controls - Bottom Center */}
      <div className={`zen-controls ${controlsVisible ? 'visible' : ''}`}>
        <div className="zen-control-group">
          <button
            className="zen-nav-btn"
            onClick={handlePreviousLine}
            disabled={currentLineIndex === 0}
            title="Previous Line"
          >
            ‹
          </button>
          <span className="zen-line-counter">
            {currentLineIndex + 1} / {lines.length}
          </span>
          <button
            className="zen-nav-btn"
            onClick={handleNextLine}
            disabled={currentLineIndex === lines.length - 1}
            title="Next Line"
          >
            ›
          </button>
        </div>
        {!isDirector && (
          <label className="zen-toggle">
            <input
              type="checkbox"
              checked={highlightMyLines}
              onChange={(e) => setHighlightMyLines(e.target.checked)}
            />
            <span>Highlight</span>
          </label>
        )}
      </div>

      {/* Current Speaker Indicator - Subtle */}
      {currentLine && currentLine.character && !isDirector && controlsVisible && (
        <div className="zen-speaker-indicator">
          <span className="zen-speaker-name">
            {currentLine.character.name}
            {isMyTurn(currentLine, currentLineIndex) && (
              <span className="zen-your-turn"> • Your Turn</span>
            )}
          </span>
        </div>
      )}

      {/* Annotation Toolbar */}
      <AnnotationToolbar
        position={toolbarPosition}
        onHighlight={handleHighlight}
        onUnderline={handleUnderline}
        onComment={handleComment}
        onEdit={handleEdit}
        onClose={() => {
          setToolbarPosition(null);
          setSelectedText(null);
          window.getSelection().removeAllRanges();
        }}
      />

      {/* Script Content - Book/Manuscript Style */}
      <div 
        ref={scriptContentRef}
        className="zen-script-content"
      >
        {lines.map((line, index) => {
          const isMyCharacterLine = isMyLine(line);
          const isCurrent = isCurrentLine(index);
          const isMyTurnNow = isMyTurn(line, index);
          const isScene = isSceneMarker(line);
          const lineId = line.id ? String(line.id) : `line-${index}`;
          const lineAnnotations = annotations[lineId] || {};

          return (
            <div
              key={lineId}
              data-line-id={lineId}
              ref={(el) => (lineRefs.current[index] = el)}
              className={`zen-line ${isCurrent ? "zen-current" : ""} ${
                highlightMyLines && isMyCharacterLine && !isDirector ? "zen-my-line" : ""
              } ${isMyTurnNow ? "zen-my-turn" : ""} ${
                !line.character ? "zen-stage-direction" : ""
              } ${isScene && isDirector ? "zen-scene-marker" : ""}`}
            >
              {(line.character || line.scriptCharacterName) ? (
                <>
                  <div className="zen-character-name">
                    {line.character?.name || line.scriptCharacterName}
                  </div>
                  {editingLineId === lineId ? (
                    <div className="zen-edit-mode">
                      <textarea
                        value={editedText}
                        onChange={(e) => setEditedText(e.target.value)}
                        className="zen-edit-textarea"
                        autoFocus
                      />
                      <div className="zen-edit-actions">
                        <button onClick={() => handleSaveEdit(lineId)} className="zen-save-btn">Save</button>
                        <button onClick={handleCancelEdit} className="zen-cancel-btn">Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <div 
                      className="zen-dialogue"
                      dangerouslySetInnerHTML={{ 
                        __html: applyAnnotations(line.lineText || '', lineAnnotations) 
                      }}
                    />
                  )}
                  {lineAnnotations.comments && lineAnnotations.comments.length > 0 && (
                    <div className="zen-comments-list">
                      {lineAnnotations.comments.map(comment => (
                        <div key={comment.id} className="zen-comment-badge" title={comment.comment}>
                          💬 {comment.comment}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="zen-stage-text">
                  {editingLineId === lineId ? (
                    <div className="zen-edit-mode">
                      <textarea
                        value={editedText}
                        onChange={(e) => setEditedText(e.target.value)}
                        className="zen-edit-textarea"
                        autoFocus
                      />
                      <div className="zen-edit-actions">
                        <button onClick={() => handleSaveEdit(lineId)} className="zen-save-btn">Save</button>
                        <button onClick={handleCancelEdit} className="zen-cancel-btn">Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <span dangerouslySetInnerHTML={{ __html: applyAnnotations(line.lineText || '', lineAnnotations) }} />
                  )}
                  {lineAnnotations.comments && lineAnnotations.comments.length > 0 && (
                    <div className="zen-comments-list">
                      {lineAnnotations.comments.map(comment => (
                        <div key={comment.id} className="zen-comment-badge" title={comment.comment}>
                          💬 {comment.comment}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ScriptReader;
