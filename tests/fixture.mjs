/**
 * Run a built Worker on loopback with an isolated in-memory database. No live
 * accounts, payment credentials, or development data are used by these tests.
 */
import { Miniflare } from "miniflare";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

export async function createFixture({ port = 0, bindings = {}, outboundService } = {}) {
  const root = resolve("dist/server");
  const config = JSON.parse(readFileSync(resolve(root, "wrangler.json"), "utf8"));
  const js = readdirSync(root, { recursive: true }).filter(
    (name) => name.endsWith(".js") && name !== "index.js",
  );
  const mf = new Miniflare({
    host: "127.0.0.1",
    port,
    modulesRoot: root,
    modules: ["index.js", ...js].map((name) => ({ type: "ESModule", path: resolve(root, name) })),
    compatibilityDate: config.compatibility_date,
    compatibilityFlags: config.compatibility_flags,
    d1Databases: ["DB"],
    bindings: { BANDWISE_REVIEWER_EMAIL: "reviewer@example.test", ...bindings },
    assets: { directory: resolve("dist/client"), routerConfig: { has_user_worker: true } },
    outboundService,
  });
  try {
    await mf.ready;
    const db = await mf.getD1Database("DB");
    for (const name of readdirSync("drizzle")
      .filter((s) => s.endsWith(".sql"))
      .sort()) {
      const statements = readFileSync(resolve("drizzle", name), "utf8").split(
        "--> statement-breakpoint",
      );
      await db.batch(statements.map((sql) => db.prepare(sql.trim())));
    }
    return { mf, db };
  } catch (e) {
    await mf.dispose();
    throw e;
  }
}
