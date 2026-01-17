import { createContext, useContext, useState, useEffect, useMemo } from "react";
import { getProductionById } from "../API/api";

const ProductionContext = createContext(null);

export const ProductionProvider = ({ children, productions = [], productionParticipations = [] }) => {
  const [selectedProductionId, setSelectedProductionId] = useState(null);
  const [selectedProductionData, setSelectedProductionData] = useState(null);

  // Merge productions from both sources, prioritizing the ones with plays loaded
  const mergedProductions = useMemo(() => {
    const productionsMap = new Map();
    
    // First, add all productions from the productions array (should have plays from getAllProductions)
    productions.forEach(p => {
      if (p && p.id) {
        productionsMap.set(p.id, p);
      }
    });
    
    // Then, add productions from participations (also have plays from getMyParticipations)
    productionParticipations.forEach(participation => {
      const production = participation?.production;
      if (production && production.id) {
        // Only use participation production if it has plays and the existing one doesn't
        const existing = productionsMap.get(production.id);
        if (!existing || (!existing.plays && production.plays)) {
          productionsMap.set(production.id, production);
        }
      }
    });
    
    return Array.from(productionsMap.values());
  }, [productions, productionParticipations]);

  // Auto-select first production if only one exists and none is selected
  useEffect(() => {
    if (mergedProductions.length > 0 && !selectedProductionId) {
      const activeProductions = mergedProductions.filter(p => p.isActive !== false);
      if (activeProductions.length === 1) {
        setSelectedProductionId(activeProductions[0].id);
      }
    }
  }, [mergedProductions, selectedProductionId]);

  // Clear selection if selected production is no longer in the list
  useEffect(() => {
    if (selectedProductionId && !mergedProductions.find(p => p.id === selectedProductionId)) {
      setSelectedProductionId(null);
      setSelectedProductionData(null);
    }
  }, [mergedProductions, selectedProductionId]);

  // Always fetch full production data when selected to ensure we have the latest data including plays
  useEffect(() => {
    if (selectedProductionId) {
      // Always fetch to ensure we have the latest data with plays
      getProductionById(selectedProductionId)
        .then(response => {
          if (response.data) {
            setSelectedProductionData(response.data);
          }
        })
        .catch(error => {
          console.error("Error fetching production data:", error);
          // Fallback to merged productions if fetch fails
          const production = mergedProductions.find(p => p.id === selectedProductionId);
          if (production) {
            setSelectedProductionData(production);
          }
        });
    } else {
      setSelectedProductionData(null);
    }
  }, [selectedProductionId, mergedProductions]);

  const selectedProduction = selectedProductionData || mergedProductions.find(p => p.id === selectedProductionId) || null;

  const value = {
    selectedProductionId,
    selectedProduction,
    setSelectedProductionId,
    productions: mergedProductions,
  };

  return <ProductionContext.Provider value={value}>{children}</ProductionContext.Provider>;
};

// Hook export for Fast Refresh compatibility
export function useProduction() {
  const context = useContext(ProductionContext);
  if (context === null || context === undefined) {
    throw new Error("useProduction must be used within a ProductionProvider");
  }
  return context;
}
