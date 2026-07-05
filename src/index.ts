export interface Env {
	DB: D1Database;
}

type Pizza = {
	seed: string;
	toppings: Record<string, number>;
};

type PizzaRow = {
	id: string;
	created_at: number;
	pizza_json: string;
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

		return new Response("Not Found", { status: 404 });
	}
};