import { query } from '../db';
import { LowStockAlertsResponse, LowStockAlert } from '../types';

export class AlertService {
  /**
   * Calculates low stock alerts based on business conditions.
   * 
   * Logic implemented:
   * 1. Low stock condition: current warehouse inventory < product.low_stock_threshold
   * 2. Recent Sales condition: Item must have had sales globally in the last 30 days (ProductActive CTE).
   * 3. Multi-warehouse granularity: Data is joined and calculated per-warehouse.
   * 4. Cheapest Supplier: Distinct on product_id ordering by price ascending.
   * 5. Days Until Stockout: Calculated per warehouse. If no sales in THAT warehouse, days_until_stockout is null.
   * 
   * Edge Case Handling:
   * - Zero sales -> days_until_stockout = null. Handled by left joining the per-warehouse sales.
   * - Very high consumption -> avoid division error (check avg_daily_sales > 0).
   * - Negative/corrupt inventory -> clamped using GREATEST(0, quantity).
   * - Bundle products -> intentionally excluded as their individual stockout risk depends on components, meaning we only alert on leaf components.
   * - Missing limits/divisions by 0 -> Handled safely via CASE.
   */
  static async getLowStockAlerts(companyId: number): Promise<LowStockAlertsResponse> {
    // 1. Validate if the company exists
    const companyCheck = await query('SELECT 1 FROM Company WHERE company_id = $1', [companyId]);
    if (companyCheck.rowCount === 0) {
      throw new Error('COMPANY_NOT_FOUND');
    }

    // 2. Fetch the alerts
    const sql = `
      -- CTE for overall active products in the last 30 days
      WITH ProductActive AS (
        SELECT DISTINCT product_id
        FROM Inventory_Log
        WHERE change_qty < 0
          AND created_at >= NOW() - INTERVAL '30 days'
      ),
      -- CTE for per-warehouse daily consumption in the last 30 days
      RecentSalesPerWarehouse AS (
        SELECT
          product_id,
          warehouse_id,
          SUM(ABS(change_qty)) / 30.0 AS avg_daily_sales
        FROM
          Inventory_Log
        WHERE
          change_qty < 0
          AND created_at >= NOW() - INTERVAL '30 days'
        GROUP BY
          product_id,
          warehouse_id
      ),
      -- CTE for the cheapest supplier per product
      CheapestSupplier AS (
        SELECT DISTINCT ON (sp.product_id)
          sp.product_id,
          s.supplier_id,
          s.name,
          s.contact,
          sp.price_per_qty
        FROM
          Supplier_Product sp
        JOIN
          Supplier s ON s.supplier_id = sp.supplier_id
        ORDER BY
          sp.product_id, sp.price_per_qty ASC
      )
      SELECT
        p.product_id,
        p.name AS product_name,
        p.sku,
        w.warehouse_id,
        w.name AS warehouse_name,
        GREATEST(0, i.quantity) AS current_stock,
        p.low_stock_threshold AS threshold,
        CASE
          WHEN rs.avg_daily_sales IS NOT NULL AND rs.avg_daily_sales > 0 THEN 
            GREATEST(0, i.quantity) / rs.avg_daily_sales
          ELSE NULL
        END AS days_until_stockout,
        cs.supplier_id,
        cs.name AS supplier_name,
        cs.contact AS supplier_contact_email
      FROM
        Product p
      JOIN
        Inventory i ON p.product_id = i.product_id
      JOIN
        Warehouse w ON i.warehouse_id = w.warehouse_id
      JOIN
        ProductActive pa ON p.product_id = pa.product_id
      LEFT JOIN
        RecentSalesPerWarehouse rs ON p.product_id = rs.product_id AND w.warehouse_id = rs.warehouse_id
      LEFT JOIN
        CheapestSupplier cs ON p.product_id = cs.product_id
      WHERE
        p.company_id = $1
        AND i.quantity < p.low_stock_threshold
        AND p.is_bundle = FALSE; -- Explicitly ignoring bundles, as components will generate alerts if low.
    `;

    const result = await query(sql, [companyId]);

    const alerts: LowStockAlert[] = result.rows.map((row: any) => ({
      product_id: row.product_id,
      product_name: row.product_name,
      sku: row.sku,
      warehouse_id: row.warehouse_id,
      warehouse_name: row.warehouse_name,
      current_stock: Number(row.current_stock),
      threshold: row.threshold,
      // Map float to floor integer, outputting null if division failed/was unavailable
      days_until_stockout: row.days_until_stockout !== null 
                           ? Math.floor(Number(row.days_until_stockout)) 
                           : null,
      supplier: row.supplier_id ? {
        id: row.supplier_id,
        name: row.supplier_name,
        contact_email: row.supplier_contact_email
      } : null
    }));

    return {
      alerts,
      total_alerts: alerts.length
    };
  }
}
