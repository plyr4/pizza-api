export interface Env {
	DB: D1Database;
}

type PizzaRow = {
	id: string;
	created_at: number;
	pizza_json: string;
};

type Pizza = {
	seed: string;
	toppings: Record<string, number>;
};

function cors() {
	return {
		"Access-Control-Allow-Origin": "*",
		"Access-Control-Allow-Methods": "GET,POST,OPTIONS",
		"Access-Control-Allow-Headers": "Content-Type"
	};
}

function isPizza(value: any): value is Pizza {
	if (typeof value !== "object" || value === null) return false;
	if (typeof value.seed !== "string") return false;
	if (typeof value.toppings !== "object" || value.toppings === null) return false;
	if (Array.isArray(value.toppings)) return false;

	return true;
}

export default {
	async fetch(req: Request, env: Env): Promise<Response> {
		const url = new URL(req.url);

		if (req.method === "OPTIONS") {
			return new Response(null, { headers: cors() });
		}

		if (req.method === "GET" && url.pathname === "/") {
			return new Response("pizza api alive");
		}

		if (req.method === "GET" && url.pathname === "/pizzas") {
			const res = await env.DB.prepare(
				"SELECT * FROM pizzas ORDER BY created_at DESC LIMIT 50"
			).all();

			const results = (res.results ?? []) as PizzaRow[];

			return new Response(
				JSON.stringify(
					results.map((r: any) => ({
						id: r.id,
						createdAt: new Date(r.created_at).toISOString(),
						...JSON.parse(r.pizza_json)
					}))
				),
				{
					headers: {
						"content-type": "application/json",
						...cors()
					}
				}
			);
		}

		if (req.method === "POST" && url.pathname === "/pizzas") {
			let pizza: unknown;

			try {
				pizza = await req.json();
			} catch {
				return new Response("invalid json", { status: 400, headers: cors() });
			}

			if (!isPizza(pizza)) {
				return new Response("bad payload", { status: 400, headers: cors() });
			}

			const id = crypto.randomUUID();

			await env.DB.prepare(
				"INSERT INTO pizzas (id, created_at, pizza_json) VALUES (?, ?, ?)"
			)
				.bind(id, Date.now(), JSON.stringify(pizza))
				.run();

			return new Response(JSON.stringify({ id }), {
				headers: {
					"content-type": "application/json",
					...cors()
				}
			});
		}

		if (req.method === "GET" && url.pathname === "/potd") {
			const today = new Date().toISOString().split("T")[0];

			const cached = await env.DB.prepare(
				"SELECT p.* FROM pizza_of_the_day potd JOIN pizzas p ON p.id = potd.pizza_id WHERE potd.date = ?"
			).bind(today).first() as PizzaRow | null;

			if (cached) {
				return new Response(
					JSON.stringify({
						id: cached.id,
						createdAt: new Date(cached.created_at).toISOString(),
						...JSON.parse(cached.pizza_json)
					}),
					{ headers: { "content-type": "application/json", ...cors() } }
				);
			}

			const pizza = await env.DB.prepare(
				"SELECT * FROM pizzas ORDER BY RANDOM() LIMIT 1"
			).first() as PizzaRow | null;

			if (!pizza) {
				return new Response(null, { status: 204, headers: cors() });
			}

			await env.DB.prepare(
				"INSERT OR IGNORE INTO pizza_of_the_day (date, pizza_id) VALUES (?, ?)"
			).bind(today, pizza.id).run();

			return new Response(
				JSON.stringify({
					id: pizza.id,
					createdAt: new Date(pizza.created_at).toISOString(),
					...JSON.parse(pizza.pizza_json)
				}),
				{ headers: { "content-type": "application/json", ...cors() } }
			);
		}

		return new Response("Not Found", { status: 404 });
	}
};