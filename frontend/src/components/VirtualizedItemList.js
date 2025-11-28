import React from 'react';
import { List } from 'react-window';
import { Link } from 'react-router-dom';

const ITEM_HEIGHT = 56;
const LIST_HEIGHT = 400;

/**
 * Row renderer for virtualized list
 * react-window 2.x passes: { index, style, ...rowProps }
 */
function ItemRow({ index, style, items }) {
  const item = items[index];

  if (!item) return null;

  return (
    <div style={style} className="item-row" role="listitem">
      <Link to={`/items/${item.id}`} className="item-link">
        <span className="item-name">{item.name}</span>
        <span className="item-category">{item.category}</span>
      </Link>
      <span className="item-price">${item.price.toLocaleString()}</span>
    </div>
  );
}

/**
 * VirtualizedItemList - Renders items using react-window for performance
 * Enables smooth scrolling even with thousands of items
 * Uses react-window 2.x API
 */
function VirtualizedItemList({ items, height = LIST_HEIGHT }) {
  if (!items || items.length === 0) {
    return null;
  }

  return (
    <div className="virtualized-list-container" role="list" aria-label="Items list">
      <List
        height={height}
        width="100%"
        rowCount={items.length}
        rowHeight={ITEM_HEIGHT}
        rowComponent={ItemRow}
        rowProps={{ items }}
        className="virtualized-list"
        style={{ overflow: 'visible' }}
      />
    </div>
  );
}

export default VirtualizedItemList;
