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
        error,
        fetchItems,
        setItems,
        setPagination
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export const useData = () => useContext(DataContext);