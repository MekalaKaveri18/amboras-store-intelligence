export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat('en-US').format(n);
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

export function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export const EVENT_META: Record<string, { label: string; color: string; emoji: string }> = {
  page_view:        { label: 'Page View',        color: '#6366f1', emoji: '👁️' },
  add_to_cart:      { label: 'Add to Cart',       color: '#f59e0b', emoji: '🛒' },
  remove_from_cart: { label: 'Remove from Cart',  color: '#ef4444', emoji: '❌' },
  checkout_started: { label: 'Checkout Started',  color: '#8b5cf6', emoji: '📋' },
  purchase:         { label: 'Purchase',          color: '#10b981', emoji: '✅' },
};

// Map product_id to a human-readable name (mirrors seed data)
export const PRODUCT_NAMES: Record<string, string> = {
  prod_001: 'Wireless Headphones',
  prod_002: 'Mechanical Keyboard',
  prod_003: 'USB-C Hub',
  prod_004: 'Desk Lamp',
  prod_005: 'Webcam 4K',
  prod_006: 'Mouse Pad XL',
  prod_007: 'Standing Desk Mat',
  prod_008: 'Cable Management Kit',
};
