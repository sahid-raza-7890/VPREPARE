import React from 'react';

export const DeepAurora: React.FC = () => {
  return (
    <div className="aurora-container">
      <div className="aurora" />
      <div className="aurora-secondary" />
      {/* Grid Overlay */}
      <div className="absolute inset-0 opacity-[0.05] bg-[linear-gradient(to_right,rgba(255,255,255,0.1)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.1)_1px,transparent_1px)] [background-size:40px_40px]" />
    </div>
  );
};
