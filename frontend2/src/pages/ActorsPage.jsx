import React from "react";
import EntityCard from "../components/EntityCard";
import "./Page.css";

const ActorsPage = ({ actors, onCardClick }) => {
  if (!actors || actors.length === 0) {
    return (
      <div className="page-container">
        <div className="empty-state">
          <span className="empty-icon">👤</span>
          <h2>No Actors Yet</h2>
          <p>Add actors to your production</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Actors</h1>
        <span className="page-count">
          {actors.length} {actors.length === 1 ? "actor" : "actors"}
        </span>
      </div>
      <div className="card-grid">
        {actors.map((actor) => (
          <EntityCard
            key={`actor-${actor.id}`}
            entity={actor}
            type="actor"
            onClick={() => onCardClick && onCardClick(actor, "actor")}
          />
        ))}
      </div>
    </div>
  );
};

export default ActorsPage;




