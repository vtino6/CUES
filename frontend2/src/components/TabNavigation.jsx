import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useProduction } from "../context/ProductionContext";
import cueLogo from "../assets/images/cue-logo.svg";
import "./TabNavigation.css";

const TabNavigation = ({ activeTab, onTabChange }) => {
  const { user, logout, hasPrivilege } = useAuth();
  const { selectedProduction, selectedProductionId, setSelectedProductionId, productions } = useProduction();
  const navigate = useNavigate();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showProductionMenu, setShowProductionMenu] = useState(false);
  const menuRef = useRef(null);
  const productionMenuRef = useRef(null);

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setShowUserMenu(false);
      }
      if (productionMenuRef.current && !productionMenuRef.current.contains(event.target)) {
        setShowProductionMenu(false);
      }
    };

    if (showUserMenu || showProductionMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showUserMenu, showProductionMenu]);

  const allTabs = [
    { id: "dashboard", label: "Dashboard", icon: "⚙️", requiredPrivilege: null }, // Everyone can access dashboard
    { id: "cues", label: "Cues", icon: "🎚️", requiredPrivilege: null }, // Everyone can see cues
    { id: "plays", label: "Plays", icon: "🎭", requiredPrivilege: null }, // Everyone can see plays (filtered by productions)
    { id: "casting", label: "Casting", icon: "🎬", requiredPrivilege: null }, // Everyone can see casting
    { id: "rehearsals", label: "Rehearsals", icon: "📅", requiredPrivilege: null }, // Everyone can see rehearsals
    { id: "script", label: "Script", icon: "📜", requiredPrivilege: null }, // Everyone can access script
    { id: "stage", label: "Stage", icon: "🎟️", requiredPrivilege: null }, // Stage layouts synced to script
  ];

  // Filter tabs based on privileges
  const tabs = allTabs.filter((tab) => {
    if (!tab.requiredPrivilege) return true; // No privilege required
    return hasPrivilege(tab.requiredPrivilege);
  });

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const handleProductionSelect = (productionId) => {
    setSelectedProductionId(productionId);
    setShowProductionMenu(false);
  };

  const activeProductions = productions.filter(s => s.isActive !== false);
  const displayName = selectedProduction 
    ? (selectedProduction.name 
        ? `${selectedProduction.name} (${selectedProduction.code})`
        : selectedProduction.code)
    : "Select Production";

  return (
    <div className="tab-navigation">
      <div className="tab-container">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            className={`tab-button ${activeTab === tab.id ? "active" : ""}`}
            onClick={() => onTabChange(tab.id)}
          >
            {tab.id === "cues" ? (
              <img src={cueLogo} alt="Cue" className="tab-icon tab-logo" />
            ) : (
              <span className="tab-icon">{tab.icon}</span>
            )}
            <span className="tab-label">{tab.label}</span>
          </button>
        ))}
      </div>
      
      <div className="navigation-right">
        <div className="production-selector-container" ref={productionMenuRef}>
          <button
            className={`production-selector-button ${!selectedProductionId ? "no-production" : ""}`}
            onClick={() => setShowProductionMenu(!showProductionMenu)}
            title={selectedProduction ? displayName : "Please select a production"}
          >
            <span className="production-icon">🎭</span>
            <span className="production-name">{displayName}</span>
            <span className="dropdown-arrow">{showProductionMenu ? "▲" : "▼"}</span>
          </button>
          
          {showProductionMenu && (
            <div className="production-menu-dropdown">
              {activeProductions.length === 0 ? (
                <div className="production-menu-empty">
                  <p>No active productions</p>
                  <small>Create or join a production from the Dashboard</small>
                </div>
              ) : (
                activeProductions.map((production) => {
                  const productionName = production.name;
                  return (
                    <button
                      key={production.id}
                      className={`production-menu-item ${selectedProductionId === production.id ? "active" : ""}`}
                      onClick={() => handleProductionSelect(production.id)}
                    >
                      {productionName ? (
                        <>
                          <div className="production-menu-item-name">{productionName}</div>
                          <div className="production-menu-item-code">{production.code}</div>
                        </>
                      ) : (
                        <div className="production-menu-item-code">{production.code}</div>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>

        <div className="user-menu-container" ref={menuRef}>
        <button
          className="user-menu-button"
          onClick={() => setShowUserMenu(!showUserMenu)}
        >
          <span className="user-icon">👤</span>
          <span className="user-name">{user?.name || "User"}</span>
          <span className="dropdown-arrow">{showUserMenu ? "▲" : "▼"}</span>
        </button>
        
        {showUserMenu && (
          <div className="user-menu-dropdown">
            <div className="user-info">
              <div className="user-name-full">{user?.name} {user?.last}</div>
              <div className="user-email">{user?.email}</div>
              {/* Roles are now production-scoped, so we don't display them here */}
            </div>
            <div className="user-menu-divider"></div>
            <button className="user-menu-item" onClick={handleLogout}>
              Logout
            </button>
          </div>
        )}
      </div>
      </div>
    </div>
  );
};

export default TabNavigation;

