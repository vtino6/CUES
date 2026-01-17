import React, { useState, useEffect } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ProductionProvider } from "../context/ProductionContext";
import TabNavigation from "./TabNavigation";
import PlaysPage from "../pages/PlaysPage";
import RehearsalsPage from "../pages/RehearsalsPage";
import CastingPage from "../pages/CastingPage";
import ProductionDashboardPage from "../pages/ProductionDashboardPage";
import ScriptPage from "../pages/ScriptPage";
import StagePage from "../pages/StagePage";
import CuesPage from "../pages/CuesPage";
import {
  getPlays,
  getActors,
  getCharacters,
  getRehearsals,
  getAssignments,
  getMyParticipations,
  getAllProductions,
} from "../API/api";
import "./MainApp.css";

const MainApp = () => {
  const { isAuthenticated, loading: authLoading, token } = useAuth();
  const [activeTab, setActiveTab] = useState("dashboard"); // Start with dashboard tab
  const [selectedPlayId, setSelectedPlayId] = useState(null); // Track selected play for casting
  const [plays, setPlays] = useState([]);
  const [actors, setActors] = useState([]);
  const [characters, setCharacters] = useState([]);
  const [rehearsals, setRehearsals] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [productionParticipations, setProductionParticipations] = useState([]);
  const [productions, setProductions] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadAllData = async () => {
    try {
      setLoading(true);
      console.log("Starting to load data...");

      // Load critical data first in parallel (for casting page)
      const startTime = Date.now();
      const [actorsRes, charactersRes, assignmentsRes] = await Promise.all([
        getActors(),
        getCharacters(),
        getAssignments(),
      ]);
      const loadTime = Date.now() - startTime;
      console.log(`Critical data loaded in ${loadTime}ms`);

      // Update state immediately for casting page
      setActors(actorsRes.data || []);
      setCharacters(charactersRes.data || []);
      setAssignments(assignmentsRes.data || []);

      // Set loading to false so UI can render immediately
      setLoading(false);
      console.log("UI should now be visible");

      // Load remaining data sequentially to avoid memory pressure
      // (This matches yesterday's behavior that was working)
      try {
        const playsRes = await getPlays();
        setPlays(playsRes.data || []);
        console.log("Plays loaded");
      } catch (error) {
        console.error("Error loading plays:", error);
      }

      try {
        const rehearsalsRes = await getRehearsals();
        setRehearsals(rehearsalsRes.data || []);
        console.log("Rehearsals loaded");
      } catch (error) {
        console.error("Error loading rehearsals:", error);
      }

      try {
        const participationsRes = await getMyParticipations();
        setProductionParticipations(participationsRes.data || []);
        console.log("Production participations loaded");
      } catch (error) {
        console.error("Error loading production participations:", error);
      }

      try {
        const productionsRes = await getAllProductions();
        setProductions(productionsRes.data || []);
        console.log("Productions loaded");
      } catch (error) {
        console.error("Error loading productions:", error);
      }
    } catch (error) {
      console.error("Error loading data:", error);
      console.error("Error details:", {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        code: error.code,
        config: error.config,
      });

      let errorMessage = "Error loading data: ";
      if (error.code === "ERR_NETWORK" || error.message === "Network Error") {
        errorMessage +=
          "Cannot connect to server. Please ensure the backend is running on http://localhost:8081";
      } else if (error.response?.status === 401) {
        errorMessage += "Your session has expired. Please log in again.";
        // Don't show alert - interceptor will redirect
        setLoading(false);
        return;
      } else if (error.response?.data?.error) {
        errorMessage += error.response.data.error;
      } else if (error.message) {
        errorMessage += error.message;
      } else {
        errorMessage += "Unknown error. Please check the console for details.";
      }

      // Only show alert if not 401 (interceptor will redirect)
      if (error.response?.status !== 401) {
        alert(errorMessage);
      }
      setLoading(false);
    }
  };

  const loadProductionParticipations = async () => {
    try {
      const participationsRes = await getMyParticipations();
      setProductionParticipations(participationsRes.data || []);
    } catch (error) {
      console.error("Error loading production participations:", error);
    }
  };

  // All hooks must be called before any conditional returns
  useEffect(() => {
    // Wait for auth to finish loading, then check if authenticated
    if (!authLoading) {
      if (token && isAuthenticated()) {
        console.log("User authenticated, loading data...");
        loadAllData();
      } else {
        // Not authenticated, don't try to load data
        console.log("User not authenticated, skipping data load");
        setLoading(false);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, authLoading]);

  // Redirect to login if not authenticated
  if (authLoading) {
    return (
      <div className="app-loading">
        <div className="loading-spinner"></div>
        <p>Loading...</p>
      </div>
    );
  }

  if (!isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }

  const handleCardClick = (entity, type) => {
    if (type === "play") {
      // When clicking a play, switch to casting tab and select that play
      setSelectedPlayId(entity.id);
      setActiveTab("casting");
    } else {
      console.log("Card clicked:", entity, type);
    }
  };

  const handlePlaySelect = (playId) => {
    setSelectedPlayId(playId);
  };

  const renderActivePage = () => {
    switch (activeTab) {
      case "plays":
        return (
          <PlaysPage
            plays={plays}
            assignments={assignments}
            productionParticipations={productionParticipations}
            productions={productions}
            onCardClick={handleCardClick}
            onDataRefresh={loadAllData}
          />
        );
      case "casting":
        return (
          <CastingPage
            actors={actors}
            characters={characters}
            assignments={assignments}
            plays={plays}
            selectedPlayId={selectedPlayId}
            onPlaySelect={handlePlaySelect}
            onDataRefresh={loadAllData}
            onCardClick={handleCardClick}
            productionParticipations={productionParticipations}
            productions={productions}
          />
        );
      case "rehearsals":
        return (
          <RehearsalsPage
            rehearsals={rehearsals}
            plays={plays}
            selectedPlayId={selectedPlayId}
            onPlaySelect={handlePlaySelect}
            onDataRefresh={loadAllData}
            productionParticipations={productionParticipations}
            productions={productions}
          />
        );
      case "dashboard":
        return (
          <ProductionDashboardPage
            plays={plays}
            onDataRefresh={loadAllData}
            onPlaySelect={handlePlaySelect}
            onTabChange={setActiveTab}
            productionParticipations={productionParticipations}
            productions={productions}
          />
        );
      case "script":
        return (
          <ScriptPage
            plays={plays}
            characters={characters}
            assignments={assignments}
            selectedPlayId={selectedPlayId}
            onPlaySelect={handlePlaySelect}
            onDataRefresh={loadAllData}
            productionParticipations={productionParticipations}
            productions={productions}
          />
        );
      case "stage":
        return (
          <StagePage
            plays={plays}
            selectedPlayId={selectedPlayId}
            onPlaySelect={handlePlaySelect}
            onDataRefresh={loadAllData}
            productionParticipations={productionParticipations}
            productions={productions}
            characters={characters}
          />
        );
      case "cues":
        return (
          <CuesPage
            productions={productions}
            productionParticipations={productionParticipations}
            onTabChange={setActiveTab}
            onPlaySelect={handlePlaySelect}
          />
        );
      default:
        return (
          <ProductionDashboardPage
            plays={plays}
            onDataRefresh={loadAllData}
            productionParticipations={productionParticipations}
            productions={productions}
            onPlaySelect={handlePlaySelect}
            onTabChange={setActiveTab}
          />
        );
    }
  };

  if (loading) {
    return (
      <div className="app-loading">
        <div className="loading-spinner"></div>
        <p>Loading rehearsal data...</p>
      </div>
    );
  }

  return (
    <ProductionProvider
      productions={productions}
      productionParticipations={productionParticipations}
    >
      <div className="main-app">
        <TabNavigation activeTab={activeTab} onTabChange={setActiveTab} />
        <div className="app-content">{renderActivePage()}</div>
      </div>
    </ProductionProvider>
  );
};

export default MainApp;
