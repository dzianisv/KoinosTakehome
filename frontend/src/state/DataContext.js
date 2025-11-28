import React, { createContext, useCallback, useContext, useState } from 'react';

const DataContext = createContext();

export function DataProvider({ children }) {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [adding, setAdding] = useState(false);

  /**
   * Clear error state (for retry functionality)
   */
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  /**
   * Add item with optimistic update
   * @param {Object} newItem - Item to add { name, category, price }
   * @returns {Promise<Object>} Created item with id
   */
  const addItem = useCallback(async (newItem) => {
    // Create optimistic item with temporary ID
    const optimisticItem = {
      ...newItem,
      id: `temp-${Date.now()}`,
      _optimistic: true
    };

    // Optimistically add to items list
    setAdding(true);
    setItems((prev) => [...prev, optimisticItem]);
    setPagination((prev) => ({
      ...prev,
      total: prev.total + 1
    }));

    try {
      const res = await fetch('/api/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newItem)
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const createdItem = await res.json();

      // Replace optimistic item with real item
      setItems((prev) =>
        prev.map((item) =>
          item.id === optimisticItem.id ? createdItem : item
        )
      );

      setAdding(false);
      return createdItem;
    } catch (err) {
      // Rollback optimistic update on error
      setItems((prev) => prev.filter((item) => item.id !== optimisticItem.id));
      setPagination((prev) => ({
        ...prev,
        total: prev.total - 1
      }));
      setAdding(false);
      setError(`Failed to add item: ${err.message}`);
      throw err;
    }
  }, []);

  /**
   * Fetch items with pagination and search support
   * @param {AbortSignal} signal - AbortController signal for cancellation
   * @param {Object} params - Query parameters { page, limit, q }
   */
  const fetchItems = useCallback(async (signal, params = {}) => {
    const { page = 1, limit = 10, q = '' } = params;

    setLoading(true);
    setError(null);

    try {
      const queryParams = new URLSearchParams({
        page: String(page),
        limit: String(limit)
      });

      if (q) {
        queryParams.set('q', q);
      }

      const res = await fetch(`/api/items?${queryParams}`, { signal });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data = await res.json();

      setItems(data.items);
      setPagination(data.pagination);

      return data;
    } catch (err) {
      // Don't set error state for aborted requests
      if (err.name !== 'AbortError') {
        setError(err.message);
        throw err;
      }
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <DataContext.Provider
      value={{
        items,
        pagination,
        loading,
        adding,
        error,
        fetchItems,
        setItems,
        setPagination,
        clearError,
        addItem
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export const useData = () => useContext(DataContext);