import "dotenv/config";
import { randomUUID } from "node:crypto";
import { instanceToPlain } from "class-transformer";
import { Pool, PoolClient } from "pg";
import { UserEntity } from "../user/entities/user.entity";

interface PgErrorShape {
  code?: string;
  message?: string;
}

interface ColumnInfoRow {
  table_name: string;
  column_name: string;
  data_type: string;
}

function getPgErrorCode(error: unknown): string | undefined {
  if (typeof error === "object" && error !== null && "code" in error) {
    return (error as PgErrorShape).code;
  }
  return undefined;
}

async function expectPgError(
  client: PoolClient,
  sql: string,
  params: unknown[],
  expectedCode: string,
  label: string,
): Promise<void> {
  const sp = `sp_${randomUUID().replace(/-/g, "")}`;
  await client.query(`SAVEPOINT ${sp}`);
  let succeeded = false;
  try {
    await client.query(sql, params);
    succeeded = true;
  } catch (error: unknown) {
    const code = getPgErrorCode(error);
    await client.query(`ROLLBACK TO SAVEPOINT ${sp}`);
    if (code !== expectedCode) {
      const msg = error instanceof Error ? error.message : String(error);
      throw new Error(
        `Expected PostgreSQL error ${expectedCode} for "${label}", got ${code ?? "non-PG error"}: ${msg}`,
      );
    }
  } finally {
    if (succeeded) {
      await client.query(`ROLLBACK TO SAVEPOINT ${sp}`);
    }
    await client.query(`RELEASE SAVEPOINT ${sp}`);
  }

  if (succeeded) {
    throw new Error(
      `Expected PostgreSQL error ${expectedCode} for "${label}", but query succeeded`,
    );
  }
}

describe("Lesson 3.1: PostgreSQL Schema, Types, Constraints & ON DELETE", () => {
  let pool: Pool;

  beforeAll(async () => {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL is not set in projects/ps-store-nest/.env");
    }

    pool = new Pool({ connectionString });
    try {
      await pool.query("SELECT 1");
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      throw new Error(
        `Cannot connect to PostgreSQL (start Docker Desktop and run "npm run db:start"): ${msg}`,
      );
    }
  });

  afterAll(async () => {
    if (pool) {
      await pool.end();
    }
  });

  async function withRollback(
    fn: (client: PoolClient) => Promise<void>,
  ): Promise<void> {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await fn(client);
    } finally {
      try {
        await client.query("ROLLBACK");
      } catch {
        // Ignore rollback error if connection was dropped
      } finally {
        client.release();
      }
    }
  }

  async function insertTestUser(
    client: PoolClient,
    suffix: string,
    balance = 10000,
  ): Promise<string> {
    const id = randomUUID();
    await client.query(
      `INSERT INTO "users" ("id", "name", "email", "password", "balance", "birth_day", "updated_at")
       VALUES ($1, $2, $3, $4, $5, $6, NOW())`,
      [
        id,
        `test_user_${suffix}`,
        `test_${suffix}@example.com`,
        "hashed_secret",
        balance,
        "2000-01-15",
      ],
    );
    return id;
  }

  async function insertTestProduct(
    client: PoolClient,
    suffix: string,
    price = 6999,
  ): Promise<string> {
    const id = randomUUID();
    await client.query(
      `INSERT INTO "products" ("id", "title", "slug", "cover_url", "price", "type")
       VALUES ($1, $2, $3, $4, $5, 'GAME')`,
      [
        id,
        `Test Game ${suffix}`,
        `test-game-${suffix}`,
        "https://example.com/cover.png",
        price,
      ],
    );
    return id;
  }

  it("1. stores money columns in safe integer/bigint/numeric types (never Float)", async () => {
    const { rows } = await pool.query<ColumnInfoRow>(
      `SELECT table_name, column_name, data_type
       FROM information_schema.columns
       WHERE table_schema = 'public'
         AND (
           (table_name = 'users' AND column_name = 'balance') OR
           (table_name = 'products' AND column_name = 'price') OR
           (table_name = 'orders' AND column_name = 'total') OR
           (table_name = 'order_items' AND column_name = 'price') OR
           (table_name = 'transactions' AND column_name = 'amount')
         )`,
    );

    expect(rows).toHaveLength(5);
    for (const row of rows) {
      expect(["integer", "bigint", "numeric"]).toContain(row.data_type);
    }
  });

  it("2. stores timestamps in TIMESTAMPTZ (UTC) and birth_day in DATE", async () => {
    const { rows } = await pool.query<ColumnInfoRow>(
      `SELECT table_name, column_name, data_type
       FROM information_schema.columns
       WHERE table_schema = 'public'
         AND (
           (table_name = 'users' AND column_name IN ('created_at', 'updated_at', 'birth_day')) OR
           (table_name = 'sessions' AND column_name IN ('expires_at', 'created_at')) OR
           (table_name = 'orders' AND column_name = 'created_at') OR
           (table_name = 'user_ownerships' AND column_name = 'bought_at')
         )`,
    );

    const byKey = new Map(
      rows.map((r) => [`${r.table_name}.${r.column_name}`, r.data_type]),
    );

    expect(byKey.get("users.birth_day")).toBe("date");
    expect(byKey.get("users.created_at")).toBe("timestamp with time zone");
    expect(byKey.get("users.updated_at")).toBe("timestamp with time zone");
    expect(byKey.get("sessions.expires_at")).toBe("timestamp with time zone");
    expect(byKey.get("sessions.created_at")).toBe("timestamp with time zone");
    expect(byKey.get("orders.created_at")).toBe("timestamp with time zone");
    expect(byKey.get("user_ownerships.bought_at")).toBe(
      "timestamp with time zone",
    );
  });

  it("3. enforces composite UNIQUE(user_id, product_id) on cart_items and favorites", async () => {
    await withRollback(async (client) => {
      const uid = await insertTestUser(client, "uniq");
      const pid = await insertTestProduct(client, "uniq");

      await client.query(
        'INSERT INTO "cart_items" ("id", "user_id", "product_id") VALUES ($1, $2, $3)',
        [randomUUID(), uid, pid],
      );
      await expectPgError(
        client,
        'INSERT INTO "cart_items" ("id", "user_id", "product_id") VALUES ($1, $2, $3)',
        [randomUUID(), uid, pid],
        "23505",
        "duplicate cart_items (user_id, product_id)",
      );

      await client.query(
        'INSERT INTO "favorites" ("id", "user_id", "product_id") VALUES ($1, $2, $3)',
        [randomUUID(), uid, pid],
      );
      await expectPgError(
        client,
        'INSERT INTO "favorites" ("id", "user_id", "product_id") VALUES ($1, $2, $3)',
        [randomUUID(), uid, pid],
        "23505",
        "duplicate favorites (user_id, product_id)",
      );
    });
  });

  it("4. has user_ownerships table with UNIQUE(user_id, product_id) and orders.idempotency_key UNIQUE", async () => {
    await withRollback(async (client) => {
      const uid = await insertTestUser(client, "own");
      const pid = await insertTestProduct(client, "own");

      await client.query(
        'INSERT INTO "user_ownerships" ("id", "user_id", "product_id") VALUES ($1, $2, $3)',
        [randomUUID(), uid, pid],
      );
      await expectPgError(
        client,
        'INSERT INTO "user_ownerships" ("id", "user_id", "product_id") VALUES ($1, $2, $3)',
        [randomUUID(), uid, pid],
        "23505",
        "duplicate user_ownerships (user_id, product_id)",
      );

      const idemKey = `idem_${randomUUID()}`;
      await client.query(
        `INSERT INTO "orders" ("id", "user_id", "total", "status", "idempotency_key")
         VALUES ($1, $2, $3, 'PENDING', $4)`,
        [randomUUID(), uid, 6999, idemKey],
      );
      await expectPgError(
        client,
        `INSERT INTO "orders" ("id", "user_id", "total", "status", "idempotency_key")
         VALUES ($1, $2, $3, 'PENDING', $4)`,
        [randomUUID(), uid, 6999, idemKey],
        "23505",
        "duplicate orders.idempotency_key",
      );
    });
  });

  it("5. applies ON DELETE CASCADE to technical tails (cart_items, favorites, sessions, game_details)", async () => {
    await withRollback(async (client) => {
      const uid = await insertTestUser(client, "casc");
      const pid = await insertTestProduct(client, "casc");

      await client.query(
        `INSERT INTO "game_details" ("id", "product_id", "developer", "rating", "age_rating", "genres", "platforms")
         VALUES ($1, $2, 'Studio', 4.8, '18+', ARRAY['Action'], ARRAY['PS5']::"Platform"[])`,
        [randomUUID(), pid],
      );
      await client.query(
        'INSERT INTO "cart_items" ("id", "user_id", "product_id") VALUES ($1, $2, $3)',
        [randomUUID(), uid, pid],
      );
      await client.query(
        'INSERT INTO "favorites" ("id", "user_id", "product_id") VALUES ($1, $2, $3)',
        [randomUUID(), uid, pid],
      );
      await client.query(
        `INSERT INTO "sessions" ("id", "user_id", "token_hash", "expires_at")
         VALUES ($1, $2, 'hash_1', NOW() + INTERVAL '1 day')`,
        [randomUUID(), uid],
      );

      // Deleting user cascades cart_items, favorites, sessions
      await client.query('DELETE FROM "users" WHERE "id" = $1', [uid]);

      const cartLeft = await client.query<{ cnt: string }>(
        'SELECT COUNT(*) AS cnt FROM "cart_items" WHERE "user_id" = $1',
        [uid],
      );
      const favLeft = await client.query<{ cnt: string }>(
        'SELECT COUNT(*) AS cnt FROM "favorites" WHERE "user_id" = $1',
        [uid],
      );
      const sessLeft = await client.query<{ cnt: string }>(
        'SELECT COUNT(*) AS cnt FROM "sessions" WHERE "user_id" = $1',
        [uid],
      );
      expect(Number(cartLeft.rows[0].cnt)).toBe(0);
      expect(Number(favLeft.rows[0].cnt)).toBe(0);
      expect(Number(sessLeft.rows[0].cnt)).toBe(0);

      // Deleting product (without orders/ownerships) cascades game_details
      await client.query('DELETE FROM "products" WHERE "id" = $1', [pid]);
      const detailsLeft = await client.query<{ cnt: string }>(
        'SELECT COUNT(*) AS cnt FROM "game_details" WHERE "product_id" = $1',
        [pid],
      );
      expect(Number(detailsLeft.rows[0].cnt)).toBe(0);
    });
  });

  it("6. applies ON DELETE RESTRICT to financial/ownership history (orders, order_items, transactions, user_ownerships)", async () => {
    await withRollback(async (client) => {
      const uidOrder = await insertTestUser(client, "rest_ord");
      const uidTx = await insertTestUser(client, "rest_tx");
      const uidOwn = await insertTestUser(client, "rest_own");
      const pidOrder = await insertTestProduct(client, "rest_order");
      const pidOwn = await insertTestProduct(client, "rest_own");

      const oid = randomUUID();
      await client.query(
        'INSERT INTO "orders" ("id", "user_id", "total", "status") VALUES ($1, $2, $3, \'COMPLETED\')',
        [oid, uidOrder, 6999],
      );
      await client.query(
        'INSERT INTO "order_items" ("id", "order_id", "product_id", "price") VALUES ($1, $2, $3, $4)',
        [randomUUID(), oid, pidOrder, 6999],
      );
      await client.query(
        'INSERT INTO "transactions" ("id", "user_id", "amount", "type") VALUES ($1, $2, $3, \'PURCHASE\')',
        [randomUUID(), uidTx, 6999],
      );
      await client.query(
        'INSERT INTO "user_ownerships" ("id", "user_id", "product_id") VALUES ($1, $2, $3)',
        [randomUUID(), uidOwn, pidOwn],
      );

      // Product referenced in order_items cannot be deleted
      await expectPgError(
        client,
        'DELETE FROM "products" WHERE "id" = $1',
        [pidOrder],
        "23503",
        "RESTRICT delete product referenced by order_items",
      );

      // Product referenced in user_ownerships cannot be deleted
      await expectPgError(
        client,
        'DELETE FROM "products" WHERE "id" = $1',
        [pidOwn],
        "23503",
        "RESTRICT delete product referenced by user_ownerships",
      );

      // Order referenced by order_items cannot be deleted
      await expectPgError(
        client,
        'DELETE FROM "orders" WHERE "id" = $1',
        [oid],
        "23503",
        "RESTRICT delete order referenced by order_items",
      );

      // Each financial/ownership relation independently restricts deleting user
      await expectPgError(
        client,
        'DELETE FROM "users" WHERE "id" = $1',
        [uidOrder],
        "23503",
        "RESTRICT delete user referenced by orders",
      );
      await expectPgError(
        client,
        'DELETE FROM "users" WHERE "id" = $1',
        [uidTx],
        "23503",
        "RESTRICT delete user referenced by transactions",
      );
      await expectPgError(
        client,
        'DELETE FROM "users" WHERE "id" = $1',
        [uidOwn],
        "23503",
        "RESTRICT delete user referenced by user_ownerships",
      );
    });
  });

  it("7. enforces CHECK constraints against negative money and self-friendship", async () => {
    await withRollback(async (client) => {
      const uid = await insertTestUser(client, "chk");
      const pid = await insertTestProduct(client, "chk");
      const oid = randomUUID();
      await client.query(
        'INSERT INTO "orders" ("id", "user_id", "total", "status") VALUES ($1, $2, 1000, \'PENDING\')',
        [oid, uid],
      );

      await expectPgError(
        client,
        `INSERT INTO "users" ("id", "name", "email", "password", "balance", "birth_day", "updated_at")
         VALUES ($1, 'neg_user', 'neg@example.com', 'hash', -1, '2000-01-01', NOW())`,
        [randomUUID()],
        "23514",
        "CHECK users.balance >= 0",
      );

      await expectPgError(
        client,
        `INSERT INTO "products" ("id", "title", "slug", "cover_url", "price", "type")
         VALUES ($1, 'Neg Game', 'neg-game', 'https://example.com/x.png', -100, 'GAME')`,
        [randomUUID()],
        "23514",
        "CHECK products.price >= 0",
      );

      await expectPgError(
        client,
        'INSERT INTO "orders" ("id", "user_id", "total", "status") VALUES ($1, $2, -50, \'PENDING\')',
        [randomUUID(), uid],
        "23514",
        "CHECK orders.total >= 0",
      );

      await expectPgError(
        client,
        'INSERT INTO "order_items" ("id", "order_id", "product_id", "price") VALUES ($1, $2, $3, -10)',
        [randomUUID(), oid, pid],
        "23514",
        "CHECK order_items.price >= 0",
      );

      await expectPgError(
        client,
        'INSERT INTO "transactions" ("id", "user_id", "amount", "type") VALUES ($1, $2, -50, \'PURCHASE\')',
        [randomUUID(), uid],
        "23514",
        "CHECK transactions.amount >= 0 (or > 0)",
      );

      await expectPgError(
        client,
        'INSERT INTO "friendships" ("id", "sender_id", "receiver_id") VALUES ($1, $2, $2)',
        [randomUUID(), uid],
        "23514",
        "CHECK friendships sender_id <> receiver_id",
      );
    });
  });

  it("8. interleaving (2.2 + 2.5): UserEntity Allowlist hides password and keeps numeric balance", () => {
    const plain = instanceToPlain(
      new UserEntity({
        id: "u-1",
        name: "Alice",
        email: "alice@example.com",
        password: "super-secret-password",
        balance: 6999,
        birthDay: new Date("2000-01-15"),
        isOnline: true,
      }),
    ) as Record<string, unknown>;

    expect(plain.password).toBeUndefined();
    expect(plain.balance).toBe(6999);
    expect(typeof plain.balance).toBe("number");
  });
});
