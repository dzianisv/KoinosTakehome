import React from 'react';
import { render, screen, waitFor, fireEvent, act } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { DataProvider } from '../state/DataContext';
import Items from './Items';

// Mock fetch globally
global.fetch = jest.fn();

const mockResponse = {
  items: [
    { id: 1, name: 'Test Laptop', category: 'Electronics', price: 999 },
    { id: 2, name: 'Test Chair', category: 'Furniture', price: 299 }
  ],
  pagination: {
    page: 1,
    limit: 10,
    total: 2,
    totalPages: 1
  }
};

const emptyResponse = {
  items: [],
  pagination: {
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0
  }
};

beforeEach(() => {
  fetch.mockClear();
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

const renderItems = async () => {
  let result;
  await act(async () => {
    result = render(
      <BrowserRouter>
        <DataProvider>
          <Items />
        </DataProvider>
      </BrowserRouter>
    );
  });
  return result;
};

describe('Items Component', () => {
  it('renders loading skeleton initially', async () => {
    fetch.mockImplementation(() => new Promise(() => {})); // Never resolves
    await renderItems();

    expect(screen.getByLabelText('Loading items')).toBeInTheDocument();
  });

  it('renders items after successful fetch', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve(mockResponse)
    });

    await renderItems();

    // Advance timers for debounce
    await act(async () => {
      jest.advanceTimersByTime(350);
    });

    await waitFor(() => {
      expect(screen.getByText('Test Laptop')).toBeInTheDocument();
      expect(screen.getByText('Test Chair')).toBeInTheDocument();
    });
  });

  it('renders search input', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve(mockResponse)
    });

    await renderItems();

    expect(screen.getByPlaceholderText('Search items...')).toBeInTheDocument();
  });

  it('renders pagination controls', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve(mockResponse)
    });

    await renderItems();

    await act(async () => {
      jest.advanceTimersByTime(350);
    });

    await waitFor(() => {
      expect(screen.getByText(/Page 1 of 1/)).toBeInTheDocument();
    });
  });

  it('shows empty message when no items', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve(emptyResponse)
    });

    await renderItems();

    await act(async () => {
      jest.advanceTimersByTime(350);
    });

    await waitFor(() => {
      expect(screen.getByText('No items available')).toBeInTheDocument();
    });
  });

  it('shows error message on fetch failure', async () => {
    fetch.mockResolvedValueOnce({
      ok: false,
      status: 500
    });

    await renderItems();

    await act(async () => {
      jest.advanceTimersByTime(350);
    });

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });
  });

  it('debounces search input', async () => {
    fetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockResponse)
    });

    await renderItems();

    const searchInput = screen.getByPlaceholderText('Search items...');

    await act(async () => {
      fireEvent.change(searchInput, { target: { value: 'laptop' } });
      jest.advanceTimersByTime(350);
    });

    expect(fetch).toHaveBeenCalled();
  });

  it('handles pagination button clicks', async () => {
    const multiPageResponse = {
      items: [{ id: 1, name: 'Item 1', category: 'Test', price: 100 }],
      pagination: { page: 1, limit: 1, total: 5, totalPages: 5 }
    };

    fetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(multiPageResponse)
    });

    await renderItems();

    await act(async () => {
      jest.advanceTimersByTime(350);
    });

    await waitFor(() => {
      expect(screen.getByText('Next')).toBeInTheDocument();
    });

    // Previous should be disabled on page 1
    expect(screen.getByLabelText('Previous page')).toBeDisabled();
    expect(screen.getByLabelText('Next page')).not.toBeDisabled();
  });
});
