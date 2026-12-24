BEGIN;

INSERT INTO suppliers (id, name, status) VALUES
(1, 'Atlas Components', 'Active'),
(2, 'Pacific Materials', 'Delayed'),
(3, 'Nexus Manufacturing', 'Active')
ON CONFLICT (id) DO NOTHING;

INSERT INTO inventory (part, stock_on_hand, daily_demand) VALUES
('Hydraulic Pump', 200, 20),
('Engine Sensor', 100, 25),
('Control Module', 300, 20)
ON CONFLICT (part) DO NOTHING;

INSERT INTO purchase_orders (id, supplier_id, part, quantity) VALUES
('PO-1001', 1, 'Hydraulic Pump', 100),
('PO-1002', 2, 'Engine Sensor', 250),
('PO-1003', 2, 'Control Module', 150)
ON CONFLICT (id) DO NOTHING;

COMMIT;
