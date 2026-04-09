import { query } from './index';

const schema = `
CREATE TABLE IF NOT EXISTS Company (
  company_id INT PRIMARY KEY,
  name VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS Warehouse (
  warehouse_id INT PRIMARY KEY,
  company_id INT REFERENCES Company(company_id),
  name VARCHAR(100),
  location VARCHAR(200),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS Product (
  product_id INT PRIMARY KEY,
  company_id INT REFERENCES Company(company_id),
  name VARCHAR(100),
  product_type VARCHAR(50),                 
  low_stock_threshold INT DEFAULT 10,
  sku VARCHAR(50),
  is_bundle BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS Inventory (
  inventory_id INT PRIMARY KEY,
  product_id INT REFERENCES Product(product_id),
  warehouse_id INT REFERENCES Warehouse(warehouse_id),
  quantity INT DEFAULT 0,
  last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS Inventory_Log (
  log_id INT PRIMARY KEY,
  inventory_id INT REFERENCES Inventory(inventory_id),
  warehouse_id INT REFERENCES Warehouse(warehouse_id),
  product_id INT REFERENCES Product(product_id),
  change_qty INT,
  previous_qty INT,
  transaction_type VARCHAR(50),
  reference_type VARCHAR(50),
  performed_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS Supplier (
  supplier_id INT PRIMARY KEY,
  company_id INT REFERENCES Company(company_id),
  name VARCHAR(100),
  contact VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS Supplier_Product (
  supplier_id INT REFERENCES Supplier(supplier_id),
  product_id INT REFERENCES Product(product_id),
  price_per_qty DECIMAL(10,2),
  supply_date DATE,
  PRIMARY KEY (supplier_id, product_id)
);

CREATE TABLE IF NOT EXISTS Bundle_product (
  bundle_id INT REFERENCES Product(product_id),
  component_product_id INT REFERENCES Product(product_id),
  quantity INT,
  PRIMARY KEY (bundle_id, component_product_id)
);

CREATE TABLE IF NOT EXISTS Sale (
  sale_id INT PRIMARY KEY,
  company_id INT REFERENCES Company(company_id),
  warehouse_id INT REFERENCES Warehouse(warehouse_id),
  sale_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  total_amount DECIMAL(12,2),
  performed_by INT
);

CREATE TABLE IF NOT EXISTS Sale_Item (
  sale_item_id INT PRIMARY KEY,
  sale_id INT REFERENCES Sale(sale_id),
  product_id INT REFERENCES Product(product_id),
  quantity INT,
  price_per_unit DECIMAL(10,2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
`;

const seedData = `
-- Upsert Data logic using ON CONFLICT DO NOTHING
-- This ensures the mock data is only seeded if it doesn't already exist.

INSERT INTO Company (company_id, name) VALUES (1, 'Acme Corp') ON CONFLICT DO NOTHING;

INSERT INTO Warehouse (warehouse_id, company_id, name, location) 
VALUES (1, 1, 'Main Warehouse', 'New York') ON CONFLICT DO NOTHING;

INSERT INTO Product (product_id, company_id, name, product_type, low_stock_threshold, sku, is_bundle) VALUES 
(1, 1, 'Widget A', 'Physical', 20, 'WID-001', FALSE),
(2, 1, 'Widget B', 'Physical', 10, 'WID-002', FALSE),
(3, 1, 'Widget C', 'Physical', 15, 'WID-003', FALSE),   -- Product with no recent sales
(4, 1, 'Bundle X', 'Bundle', 10, 'BUN-001', TRUE)       -- Bundle product (should be ignored)
ON CONFLICT DO NOTHING;

INSERT INTO Inventory (inventory_id, product_id, warehouse_id, quantity) VALUES 
(1, 1, 1, 5),    -- Low Stock (Threshold 20) -> Should alert
(2, 2, 1, 50),   -- Normal Stock (Threshold 10) -> Should NOT alert
(3, 3, 1, 2),    -- Low Stock, but we will make it have NO recent sales -> Should NOT alert based on recent activity condition
(4, 4, 1, 1)     -- Low Stock, but is_bundle -> Should NOT alert
ON CONFLICT DO NOTHING;

-- Log sales. We use negative change_qty to represent sales.
INSERT INTO Inventory_Log (log_id, inventory_id, warehouse_id, product_id, change_qty, previous_qty, transaction_type, reference_type, performed_by, created_at) VALUES 
(1, 1, 1, 1, -10, 15, 'Sale', 'INV-001', 1, NOW() - INTERVAL '10 days'), -- Recent sale for Product 1
(2, 1, 1, 1, -5, 5, 'Sale', 'INV-002', 1, NOW() - INTERVAL '5 days'),  -- Recent sale for Product 1
(3, 2, 1, 2, -2, 52, 'Sale', 'INV-003', 1, NOW() - INTERVAL '2 days'),   -- Recent sale for Product 2
(4, 3, 1, 3, -10, 12, 'Sale', 'INV-004', 1, NOW() - INTERVAL '40 days')  -- OLD sale for Product 3 (> 30 days)
ON CONFLICT DO NOTHING;

INSERT INTO Supplier (supplier_id, company_id, name, contact) VALUES 
(1, 1, 'Cheap Supplier Inc', 'cheap@supplier.com'),
(2, 1, 'Expensive Supplier Corp', 'expensive@supplier.com')
ON CONFLICT DO NOTHING;

-- Product 1 has two suppliers. Our query should pick the cheaper one (Supplier 1).

INSERT INTO Supplier_Product (supplier_id, product_id, price_per_qty, supply_date) VALUES 
(1, 1, 10.50, '2023-01-01'),
(2, 1, 15.00, '2023-01-01')
ON CONFLICT DO NOTHING;
`;

export const initializeDatabase = async () => {
  try {
    console.log('[DB] Initializing schema...');
    await query(schema);
    console.log('[DB] Schema verified.');

    console.log('[DB] Seeding mock data...');
    await query(seedData);
    console.log('[DB] Mock data seeded successfully.');
  } catch (error) {
    console.error('[DB] Error initializing database:', error);
  }
};
