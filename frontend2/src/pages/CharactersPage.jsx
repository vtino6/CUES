import React from "react";
import EntityCard from "../components/EntityCard";
import "./Page.css";

const CharactersPage = ({ characters, onCardClick }) => {
  if (!characters || characters.length === 0) {
    return (
      <div className="page-container">
        <div className="empty-state">
          <span className="empty-icon">🎪</span>
          <h2>No Characters Yet</h2>
          <p>Add characters from your plays</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Characters</h1>
        <span className="page-count">
          {characters.length}{" "}
          {characters.length === 1 ? "character" : "characters"}
        </span>
      </div>
      <div className="card-grid">
        {characters.map((character) => (
          <EntityCard
            key={`character-${character.id}`}
            entity={character}
            type="character"
            onClick={() => onCardClick && onCardClick(character, "character")}
            isDroppable={true}
          />
        ))}
      </div>
    </div>
  );
};

export default CharactersPage;




