import React, { useEffect, useState, useCallback } from 'react';
import { useData } from '../state/DataContext';
import { Link } from 'react-router-dom';
import VirtualizedItemList from '../components/VirtualizedItemList';
import LoadingSkeleton from '../components/LoadingSkeleton';
import './Items.css';

function Items() {
  const { items, pagination, loading, error, fetchItems, clearError } = useData();
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [retryCount, setRetryCount] = useState(0);

  // Debounce search input (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
      setCurrentPage(1); // Reset to page 1 on new search
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch items when page, search, or retry changes
  // Uses AbortController to prevent memory leaks on unmount
  useEffect(() => {
    const controller = new AbortController();

    fetchItems(controller.signal, {
      page: currentPage,
      limit: 10,
      q: debouncedQuery
    }).catch((err) => {
      // Errors are handled in context, but log for debugging
      if (err && err.name !== 'AbortError') {
        console.error('Failed to fetch items:', err);
      }
    });

    // Cleanup: abort the fetch request if component unmounts
    return () => {
      controller.abort();
    };
  }, [fetchItems, currentPage, debouncedQuery, retryCount]);

  // Handle page navigation
  const handlePageChange = useCallback((newPage) => {
    setCurrentPage(newPage);
  }, []);

  // Handle search input change
  const handleSearchChange = useCallback((e) => {
    setSearchQuery(e.target.value);
  }, []);

  // Handle retry with exponential backoff
  const handleRetry = useCallback(() => {
    if (clearError) clearError();
    setRetryCount((prev) => prev + 1);
  }, [clearError]);

  // Error state with retry button
  if (error) {
    return (
      <div className="items-container">
        <div className="error-container" role="alert">
          <p className="error-message">
            Error loading items: {error}
          </p>
          <button
            className="retry-btn"
            onClick={handleRetry}
            aria-label="Retry loading items"
          >
            Try Again
          </button>
          {retryCount > 0 && (
            <p className="retry-count">Retry attempts: {retryCount}</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="items-container">
      {/* Search Input */}
      <div className="search-container">
        <label htmlFor="item-search" className="sr-only">
          Search items
        </label>
        <input
          id="item-search"
          type="search"
          className="search-input"
          placeholder="Search items..."
          value={searchQuery}
          onChange={handleSearchChange}
          aria-label="Search items"
        />
      </div>

      {/* Loading State */}
      {loading && <LoadingSkeleton count={5} />}

      {/* Items List */}
      {!loading && items.length > 0 && (
        <VirtualizedItemList items={items} />
      )}

      {/* Empty State */}
      {!loading && items.length === 0 && (
        <p className="empty-message">
          {debouncedQuery
            ? `No items found for "${debouncedQuery}"`
            : 'No items available'}
        </p>
      )}

      {/* Pagination Controls */}
      {!loading && pagination.totalPages > 0 && (
        <nav className="pagination" aria-label="Pagination">
          <button
            className="pagination-btn"
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage <= 1}
            aria-label="Previous page"
          >
            Previous
          </button>
          <span className="pagination-info">
            Page {currentPage} of {pagination.totalPages}
            {pagination.total > 0 && ` (${pagination.total} items)`}
          </span>
          <button
            className="pagination-btn"
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage >= pagination.totalPages}
            aria-label="Next page"
          >
            Next
          </button>
        </nav>
      )}
    </div>
  );
}

export default Items;