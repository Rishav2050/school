import React from 'react';

export default function BlobBackground() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none -z-10">
      {/* Top Left Moss Blob */}
      <div 
        className="bg-blob blob-primary radius-pattern-0" 
        style={{ top: '-10%', left: '-5%', animationDelay: '0s' }}
      />
      {/* Top Right Clay Blob */}
      <div 
        className="bg-blob blob-secondary radius-pattern-2" 
        style={{ top: '15%', right: '-10%', animationDelay: '4s' }}
      />
      {/* Center Sand Blob */}
      <div 
        className="bg-blob blob-accent radius-pattern-4" 
        style={{ top: '50%', left: '20%', transform: 'translate(-50%, -50%)', animationDelay: '2s' }}
      />
      {/* Bottom Right Moss Blob */}
      <div 
        className="bg-blob blob-primary radius-pattern-1" 
        style={{ bottom: '-10%', right: '-5%', animationDelay: '6s' }}
      />
    </div>
  );
}
