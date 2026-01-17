import { useProductionPermissions } from "../hooks/useProductionPermissions";
import { deactivateProduction, deleteProduction } from "../API/api";

const ProductionActions = ({ productionId, onRefresh }) => {
  const { canManageProduction } = useProductionPermissions(productionId);

  const handleDeactivate = async () => {
    if (window.confirm("Are you sure you want to deactivate this production?")) {
      try {
        await deactivateProduction(productionId);
        if (onRefresh) await onRefresh();
      } catch (error) {
        console.error("Error deactivating production:", error);
        alert(error.response?.data?.error || "Failed to deactivate production");
      }
    }
  };

  const handleDelete = async () => {
    if (
      window.confirm(
        "Are you sure you want to delete this production? This cannot be undone."
      )
    ) {
      try {
        await deleteProduction(productionId);
        if (onRefresh) await onRefresh();
      } catch (error) {
        console.error("Error deleting production:", error);
        alert(error.response?.data?.error || "Failed to delete production");
      }
    }
  };

  if (!canManageProduction) {
    return null; // Only directors/admins can manage productions
  }

  return (
    <div className="production-actions">
      <button
        className="deactivate-btn"
        onClick={handleDeactivate}
        title="Deactivate production"
      >
        ⏸
      </button>
      <button
        className="delete-btn"
        onClick={handleDelete}
        title="Delete production"
      >
        ✕
      </button>
    </div>
  );
};

export default ProductionActions;
