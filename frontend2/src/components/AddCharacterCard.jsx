import React from "react";
import "./AddCharacterCard.css";

const AddCharacterCard = ({ onClick }) => {
  return (
    <div className="add-character-card" onClick={onClick}>
      <div className="add-card-content">
        <div className="add-icon">+</div>
        <div className="add-text">Add Character</div>
      </div>
    </div>
  );
};

export default AddCharacterCard;




