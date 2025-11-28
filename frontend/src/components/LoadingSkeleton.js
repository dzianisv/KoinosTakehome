import React from 'react';

/**
 * LoadingSkeleton - Animated placeholder for loading states
 * Provides visual feedback while data is being fetched
 */
function LoadingSkeleton({ count = 5 }) {
  return (
    <div className="skeleton-container" aria-label="Loading items" aria-busy="true">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="skeleton-item">
          <div className="skeleton skeleton-name" />
          <div className="skeleton skeleton-price" />
        </div>
      ))}
    </div>
  );
}

export default LoadingSkeleton;
