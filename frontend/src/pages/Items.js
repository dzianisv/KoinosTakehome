import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useData } from '../state/DataContext';
import { Link } from 'react-router-dom';
import VirtualizedItemList from '../components/VirtualizedItemList';
import LoadingSkeleton from '../components/LoadingSkeleton';
import './Items.css';

const MAX_RETRIES = 3;
const BASE_DELAY_MS = 1000;
const MAX_DELAY_MS = 8000;

function Items() {
  const { items, pagination, loading, error, fetchItems, clearError } = useData();
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [retryCount, setRetryCount] = useState(0);
  const [isRetrying, setIsRetrying] = useState(false);
  const [retryDelay, setRetryDelay] = useState(0);
  const retryTimeoutRef = useRef(null);

  // Debounce search input (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
      setCurrentPage(1); // Reset to page 1 on new search
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Calculate exponential backoff delay
  const getBackoffDelay = useCallback((attempt) => {
    const delay = BASE_DELAY_MS * Math.pow(2, attempt);
    return Math.min(delay, MAX_DELAY_MS);
  }, []);

  // Fetch items when page, search, or retry changes
  // Implements exponential backoff for failed requests
  useEffect(() => {
    const controller = new AbortController();

    const attemptFetch = async () => {
      try {
        await fetchItems(controller.signal, {
          page: currentPage,
          limit: 10,
          q: debouncedQuery
        });
        // Success - reset retry state
        setRetryCount(0);
        setIsRetrying(false);
        setRetryDelay(0);
      } catch (err) {
        if (err && err.name !== 'AbortError') {
          console.error('Failed to fetch items:', err);

          // Auto-retry with exponential backoff if under max retries
          if (retryCount < MAX_RETRIES) {
            const delay = getBackoffDelay(retryCount);
            setIsRetrying(true);
            setRetryDelay(delay);

            retryTimeoutRef.current = setTimeout(() => {
              if (clearError) clearError();
              setRetryCount((prev) => prev + 1);
            }, delay);
          } else {
            setIsRetrying(false);
          }
        }
      }
    };

    attemptFetch();

    // Cleanup: abort fetch and clear retry timeout
    return () => {
      controller.abort();
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current);
      }
    };
  }, [fetchItems, currentPage, debouncedQuery, retryCount, clearError, getBackoffDelay]);

  // Handle page navigation
  const handlePageChange = useCallback((newPage) => {
    setCurrentPage(newPage);
  }, []);

  // Handle search input change
  const handleSearchChange = useCallback((e) => {
    setSearchQuery(e.target.value);
  }, []);

  // Handle manual retry (resets retry count to start fresh)
  const handleRetry = useCallback(() => {
    if (clearError) clearError();
    setRetryCount(0);
    // Trigger a re-fetch by incrementing a hidden counter
    setRetryCount(1);
  }, [clearError]);

  // Error state with retry button and auto-retry status
  if (error) {
    return (
      <div className="items-container">
        <div className="error-container" role="alert">
          <p className="error-message">
            Error loading items: {error}
          </p>
          {isRetrying ? (
            <p className="retry-status">
              Retrying in {Math.round(retryDelay / 1000)}s... (attempt {retryCount + 1}/{MAX_RETRIES})
            </p>
          ) : (
            <>
              <button
                className="retry-btn"
                onClick={handleRetry}
                aria-label="Retry loading items"
              >
                Try Again
              </button>
              {retryCount >= MAX_RETRIES && (
                <p className="retry-exhausted">
                  Automatic retries exhausted after {MAX_RETRIES} attempts
                </p>
              )}
            </>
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