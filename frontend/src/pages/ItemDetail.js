import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import './ItemDetail.css';

function ItemDetail() {
  const { id } = useParams();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetch(`/api/items/${id}`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) {
          throw new Error(res.status === 404 ? 'Item not found' : 'Failed to load');
        }
        return res.json();
      })
      .then((data) => {
        setItem(data);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setError(err.message);
          setLoading(false);
        }
      });

    // Cleanup: abort fetch on unmount to prevent memory leak
    return () => {
      controller.abort();
    };
  }, [id]);

  if (loading) {
    return (
      <div className="item-detail-container">
        <div className="item-detail-skeleton">
          <div className="skeleton skeleton-title" />
          <div className="skeleton skeleton-text" />
          <div className="skeleton skeleton-text" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="item-detail-container">
        <p className="error-message" role="alert">{error}</p>
        <Link to="/" className="back-link">Back to items</Link>
      </div>
    );
  }

  return (
    <div className="item-detail-container">
      <Link to="/" className="back-link">← Back to items</Link>
      <div className="item-detail-card">
        <h2 className="item-detail-title">{item.name}</h2>
        <div className="item-detail-info">
          <p>
            <span className="label">Category:</span>
            <span className="value">{item.category}</span>
          </p>
          <p>
            <span className="label">Price:</span>
            <span className="value price">${item.price.toLocaleString()}</span>
          </p>
        </div>
      </div>
    </div>
  );
}

export default ItemDetail;