import React from 'react';

export default function OrganicCard({ children, className = '', shapeIndex, hoverEffect = true }) {
  // Cycle between patterns if index is defined, else use standard rounded-3xl
  let radiusClass = 'radius-standard';
  if (shapeIndex !== undefined) {
    const index = parseInt(shapeIndex) % 6;
    radiusClass = `radius-pattern-${index}`;
  }

  return (
    <div 
      className={`organic-card ${radiusClass} ${hoverEffect ? 'hover:-translate-y-1 hover:rotate-1' : ''} ${className}`}
    >
      {children}
    </div>
  );
}
