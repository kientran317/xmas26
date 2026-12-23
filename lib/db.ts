// Kết nối cơ sở dữ liệu.
// - Trên Vercel: Postgres từ Marketplace (Neon, Supabase...), đọc DATABASE_URL hoặc POSTGRES_URL.
// - Trên máy, khi chưa có biến kết nối: Postgres nhúng (PGlite), lưu ở .data/pglite.
// - Trong test: PGlite trong bộ nhớ (xem tests/helpers.ts).

export interface Queryable {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>
}

export interface Db extends Queryable {
  tx<T>(fn: (q: Queryable) => Promise<T>): Promise<T>
}

export const SCHEMA = `
create table if not exists game (
  id int primary key default 1 check (id = 1),
  name text not null default 'Giáng sinh team Product',
  budget text not null default '350.000 đến 500.000 đ',
  phase text not null default 'join' check (phase in ('join', 'drawn', 'revealed')),
  reveal_order text[] not null default '{}'
);
insert into game (id) values (1) on conflict (id) do nothing;
alter table game add column if not exists reveal_started_at timestamptz;
alter table game add column if not exists admin_sub text;
alter table game add column if not exists reveal_log text[] not null default '{}';
create table if not exists players (
  id uuid primary key,
  google_sub text not null unique,
  real_name text not null,
  nickname text not null unique,
  slot int not null unique,
  wishes text[],
  note text,
  card_hung_at timestamptz,
  card_removed boolean not null default false,
  recipient_id uuid,
  gift_ready boolean not null default false,
  created_at timestamptz not null default now()
);
alter table players add column if not exists drawn_at timestamptz;
alter table players add column if not exists assignment_changed boolean not null default false;
`

function connectionString(): string | undefined {
  return (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.DATABASE_URL_UNPOOLED ||
    process.env.POSTGRES_URL_NON_POOLING ||
    undefined
  )
}

async function createPgDb(url: string): Promise<Db> {
  const { Pool } = await import('pg')
  const local = /localhost|127\.0\.0\.1/.test(url)
  const pool = new Pool({
    connectionString: url,
    max: 3,
    ssl: local ? undefined : { rejectUnauthorized: false },
  })
  return {
    async query(sql, params) {
      const r = await pool.query(sql, params as unknown[])
      return r.rows
    },
    async tx(fn) {
      const client = await pool.connect()
      try {
        await client.query('begin')
        const q: Queryable = {
          async query(sql, params) {
            const r = await client.query(sql, params as unknown[])
            return r.rows
          },
        }
        const result = await fn(q)
        await client.query('commit')
        return result
      } catch (e) {
        await client.query('rollback').catch(() => {})
        throw e
      } finally {
        client.release()
      }
    },
  }
}

export async function createPgliteDb(dataDir?: string): Promise<Db> {
  const { PGlite } = await import('@electric-sql/pglite')
  const pg = dataDir ? new PGlite(dataDir) : new PGlite()
  await pg.waitReady
  // PGlite chạy một kết nối duy nhất: xếp hàng các transaction để không lồng nhau.
  let chain: Promise<unknown> = Promise.resolve()
  const run = <T>(fn: () => Promise<T>): Promise<T> => {
    const next = chain.then(fn, fn)
    chain = next.catch(() => {})
    return next
  }
  return {
    query(sql, params) {
      return run(async () => (await pg.query(sql, params as unknown[])).rows as never)
    },
    tx(fn) {
      return run(() =>
        pg.transaction(async (t) =>
          fn({
            async query(sql, params) {
              return (await t.query(sql, params as unknown[])).rows as never
            },
          }),
        ),
      )
    },
  }
}

export async function migrate(db: Db) {
  await db.tx(async (q) => {
    await q.query('select pg_advisory_xact_lock(31122026)')
    for (const stmt of SCHEMA.split(';').map((s) => s.trim()).filter(Boolean)) {
      await q.query(stmt)
    }
  })
}

const g = globalThis as unknown as { __cayThongDb?: Promise<Db> }

export function getDb(): Promise<Db> {
  if (!g.__cayThongDb) {
    g.__cayThongDb = (async () => {
      const url = connectionString()
      let db: Db
      if (url) {
        db = await createPgDb(url)
      } else {
        if (process.env.VERCEL) {
          throw new Error(
            'Chưa có biến kết nối cơ sở dữ liệu. Hãy cài Postgres từ Vercel Marketplace và nối vào project.',
          )
        }
        const path = await import('node:path')
        const fs = await import('node:fs')
        const dir = path.join(process.cwd(), '.data', 'pglite')
        fs.mkdirSync(dir, { recursive: true })
        db = await createPgliteDb(dir)
      }
      await migrate(db)
      return db
    })()
    g.__cayThongDb.catch(() => {
      g.__cayThongDb = undefined
    })
  }
  return g.__cayThongDb
}
