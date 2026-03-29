export interface OverviewData {
  revenue: { today: number; this_week: number; this_month: number };
  events: {
    page_views: number;
    add_to_cart: number;
    checkout_started: number;
    purchases: number;
    remove_from_cart: number;
  };
  conversion_rate: number;
}
export interface Product {
  product_id: string;
  total_orders: number;
  total_revenue: number;
  avg_order_value: number;
}
export interface TopProductsData { products: Product[] }
export interface ActivityEvent {
  id: string;
  event_type: string;
  timestamp: string;
  product_id: string | null;
  amount: number | null;
  currency: string;
}
export interface RecentActivityData { events: ActivityEvent[] }
export interface ChartDay { date: string; revenue: number; purchases: number }
export interface RevenueChartData { chart: ChartDay[] }
export interface AuthUser { id: string; email: string; store_id: string }
