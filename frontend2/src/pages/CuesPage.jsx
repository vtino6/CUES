import React, { useState, useEffect } from "react";
import { getCuesForProduction, getAllCuesForProduction, createCue, markCueAsRead, getUnreadCueCount } from "../API/api";
import { useAuth } from "../context/AuthContext";
import { useProduction } from "../context/ProductionContext";
import cueLogo from "../assets/images/cue-logo.svg";
import "./CuesPage.css";

const CuesPage = ({ productions, productionParticipations, onTabChange, onPlaySelect }) => {
  const { user, hasPrivilege } = useAuth();
  const { selectedProduction } = useProduction();
  const isDirector = hasPrivilege("MANAGE_PRODUCTIONS");
  const [cues, setCues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isSendModalOpen, setIsSendModalOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [targetUserId, setTargetUserId] = useState(null);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (selectedProduction) {
      loadCues();
      loadUnreadCount();
      // Refresh unread count every 30 seconds
      const interval = setInterval(loadUnreadCount, 30000);
      return () => clearInterval(interval);
    } else {
      setCues([]);
      setUnreadCount(0);
    }
  }, [selectedProduction, isDirector]);

  const loadCues = async () => {
    try {
      setLoading(true);
      
      if (!selectedProduction) {
        setCues([]);
        return;
      }
      
      let response;
      if (isDirector) {
        response = await getAllCuesForProduction(selectedProduction.id);
      } else {
        response = await getCuesForProduction(selectedProduction.id);
      }
      const loadedCues = response.data || [];
      setCues(loadedCues);
    } catch (error) {
      console.error("Error loading cues:", error);
      setCues([]);
    } finally {
      setLoading(false);
    }
  };

  const loadUnreadCount = async () => {
    try {
      if (selectedProduction?.id) {
        const response = await getUnreadCueCount(selectedProduction.id);
        setUnreadCount(response.data?.count || 0);
      } else {
        setUnreadCount(0);
      }
    } catch (error) {
      console.error("Error loading unread count:", error);
      setUnreadCount(0);
    }
  };

  const handleCueClick = async (cue) => {
    try {
      // Mark as read
      await markCueAsRead(cue.id);
      await loadUnreadCount();
      await loadCues();
    } catch (error) {
      console.error("Error handling cue click:", error);
    }
  };

  const handleSendCue = async (e) => {
    e.preventDefault();
    if (!message.trim() || !selectedProduction) return;

    try {
      setSending(true);
      await createCue(selectedProduction.id, message.trim(), targetUserId || null);
      setMessage("");
      setTargetUserId(null);
      setIsSendModalOpen(false);
      await loadCues();
      await loadUnreadCount();
    } catch (error) {
      console.error("Error sending cue:", error);
      alert("Failed to send cue. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const formatTimeAgo = (timestamp) => {
    if (!timestamp) return "";
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? "s" : ""} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? "s" : ""} ago`;
    return date.toLocaleDateString();
  };

  const isCueRead = (cue) => {
    if (!user || !cue) return false;
    // If the user sent the cue themselves, it's automatically considered "read" for them
    const createdById = cue.createdBy?.id;
    const userId = user.id;
    if (createdById && userId && Number(createdById) === Number(userId)) return true;
    // Otherwise, check if there's a read receipt
    if (!cue.readReceipts || !Array.isArray(cue.readReceipts)) return false;
    return cue.readReceipts.some(receipt => receipt.user?.id && Number(receipt.user.id) === Number(userId));
  };

  // Get participants for the send modal
  const participants = selectedProduction?.participations || [];
  const actorParticipants = participants.filter(p => 
    p.user && p.user.roles && p.user.roles.some(r => r.name === "ACTOR")
  );

  if (loading) {
    return (
      <div className="cues-page">
        <div className="cues-loading">Loading cues...</div>
      </div>
    );
  }

  return (
    <div className="cues-page">
      <div className="cues-header">
        <div className="cues-header-title">
          <img src={cueLogo} alt="Cue Logo" className="cue-logo" />
          <h1>Cues</h1>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          {unreadCount > 0 && (
            <span className="unread-badge">{unreadCount} unread</span>
          )}
          {isDirector && selectedProduction && (
            <button
              className="send-cue-btn"
              onClick={() => setIsSendModalOpen(true)}
            >
              + Send Cue
            </button>
          )}
        </div>
      </div>

      {!selectedProduction ? (
        <div className="cues-empty">
          <p>Please select a production from the dropdown in the top right to view cues.</p>
        </div>
      ) : cues.length === 0 ? (
        <div className="cues-empty">
          <p>No cues yet for this production. {isDirector && "Send a message to get started!"}</p>
        </div>
      ) : (
        <div className="cues-list">
          {cues.map((cue) => {
            const read = isCueRead(cue);
            const production = cue.production;
            const play = production?.plays?.[0];
            return (
              <div
                key={cue.id}
                className={`cue-card ${read ? "read" : "unread"}`}
                onClick={() => handleCueClick(cue)}
              >
                <img src={cueLogo} alt="Cue" className="cue-icon-logo" />
                <div className="cue-content">
                  <div className="cue-header">
                    <span className="cue-sender">
                      {cue.createdBy?.name || cue.createdBy?.username || "Unknown"}
                    </span>
                    <span className="cue-time">{formatTimeAgo(cue.createdAt)}</span>
                  </div>
                  
                  {/* Production and Play Information */}
                  {production && (
                    <div className="cue-session-info">
                      <span className="cue-session-code">Production: {production.code}</span>
                      {play && (
                        <span className="cue-play-name">• {play.title}</span>
                      )}
                    </div>
                  )}
                  
                  <p className="cue-message">{cue.message}</p>
                  
                  {isDirector && cue.readReceipts && cue.readReceipts.length > 0 && (
                    <div className="cue-read-receipts">
                      <span>Read by: {cue.readReceipts.map(r => r.user?.name || r.user?.username).join(", ")}</span>
                    </div>
                  )}
                  {!read && <span className="unread-indicator">New</span>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Send Cue Modal */}
      {isSendModalOpen && (
        <div className="modal-overlay" onClick={() => setIsSendModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Send Cue</h2>
              <button className="modal-close" onClick={() => setIsSendModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleSendCue}>
              <div className="form-group">
                <label>Message</label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Enter your message..."
                  rows={5}
                  required
                  style={{ width: "100%", padding: "8px", borderRadius: "4px", border: "1px solid #ddd" }}
                />
              </div>
              <div className="form-group">
                <label>
                  <input
                    type="checkbox"
                    checked={targetUserId === null}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setTargetUserId(null);
                      } else {
                        setTargetUserId(actorParticipants[0]?.user?.id || null);
                      }
                    }}
                  />
                  Send to all actors
                </label>
              </div>
              {targetUserId !== null && (
                <div className="form-group">
                  <label>Send to specific actor</label>
                  <select
                    value={targetUserId || ""}
                    onChange={(e) => setTargetUserId(e.target.value ? Number(e.target.value) : null)}
                    style={{ width: "100%", padding: "8px", borderRadius: "4px", border: "1px solid #ddd" }}
                  >
                    <option value="">Select an actor...</option>
                    {actorParticipants.map(p => (
                      <option key={p.user.id} value={p.user.id}>
                        {p.user.name || p.user.username}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="modal-footer">
                <button type="button" onClick={() => setIsSendModalOpen(false)}>Cancel</button>
                <button type="submit" disabled={sending || !message.trim()}>
                  {sending ? "Sending..." : "Send"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CuesPage;
