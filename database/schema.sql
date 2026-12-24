CREATE TABLE IF NOT EXISTS suppliers (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    status TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS inventory (
    part TEXT PRIMARY KEY,
    stock_on_hand INTEGER NOT NULL CHECK (stock_on_hand >= 0),
    daily_demand INTEGER NOT NULL CHECK (daily_demand > 0)
);

CREATE TABLE IF NOT EXISTS purchase_orders (
    id TEXT PRIMARY KEY,
    supplier_id INTEGER NOT NULL REFERENCES suppliers(id),
    part TEXT NOT NULL REFERENCES inventory(part),
    quantity INTEGER NOT NULL CHECK (quantity > 0)
);
