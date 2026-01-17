import React, { useState } from "react";
import { joinProduction } from "../API/api";
import "./JoinProductionPage.css";

const JoinProductionPage = ({ onDataRefresh }) => {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!code.trim()) {
      setError("Please enter a production code");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      await joinProduction(code.trim());
      setSuccess("Successfully joined production!");
      setCode("");
      if (onDataRefresh) {
        await onDataRefresh();
      }
      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(""), 3000);
    } catch (error) {
      const errorMessage =
        error.response?.data?.error ||
        error.message ||
        "Failed to join production. Please check the code and try again.";
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="join-production-page">
      <div className="join-production-container">
        <div className="join-production-header">
          <h1>Join Production</h1>
          <p>Enter the 6-character code provided by your director</p>
        </div>

        <form onSubmit={handleSubmit} className="join-production-form">
          <div className="form-group">
            <label htmlFor="production-code">Production Code</label>
            <input
              id="production-code"
              type="text"
              value={code}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase().trim());
                setError("");
              }}
              placeholder="Enter code (e.g., A7K2M9)"
              maxLength={6}
              autoFocus
              className={error ? "error" : ""}
            />
            <div className="input-hint">6-character alphanumeric code</div>
          </div>

          {error && <div className="error-message">{error}</div>}
          {success && <div className="success-message">{success}</div>}

          <button
            type="submit"
            className="join-btn"
            disabled={loading || !code.trim()}
          >
            {loading ? "Joining..." : "Join Production"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default JoinProductionPage;




