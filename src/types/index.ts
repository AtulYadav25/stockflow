export interface SupplierInfo {
  id: number;
  name: string;
  contact_email: string;
}

export interface LowStockAlert {
  product_id: number;
  product_name: string;
  sku: string;
  warehouse_id: number;
  warehouse_name: string;
  current_stock: number;
  threshold: number;
  days_until_stockout: number | null;
  supplier: SupplierInfo | null;
}

export interface LowStockAlertsResponse {
  alerts: LowStockAlert[];
  total_alerts: number;
}
