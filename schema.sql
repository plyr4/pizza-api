CREATE TABLE IF NOT EXISTS pizzas (
    id TEXT PRIMARY KEY,
    created_at INTEGER NOT NULL,
    pizza_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS pizza_of_the_day (
    date TEXT PRIMARY KEY,
    pizza_id TEXT NOT NULL,
    FOREIGN KEY (pizza_id) REFERENCES pizzas(id)
);