CREATE TABLE IF NOT EXISTS pizzas (
    id TEXT PRIMARY KEY,
    created_at INTEGER NOT NULL,
    pizza_json TEXT NOT NULL
);