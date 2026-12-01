import type { PrismaClient } from "../../generated/prisma/client"

/**
 * Oversight portfolio reads (contract v1). Only live cooperatives count:
 * QA cooperatives and ones being purged stay out, as do archived ones.
 * Halaalvest has no commercial orders, so `orders` is always 0 and Oversight
 * hides it for this project.
 */
type Db = Pick<PrismaClient, "$queryRaw" | "membership" | "tenant" | "user">

const PAGE = 50
const SERIES_LIMIT = 10_000

const liveTenant = {
  dataClassification: "live" as const,
  qaPurgeStartedAt: null,
  status: { not: "archived" as const },
}

// Platform accounts with no cooperative, or members of a live cooperative.
const liveAccounts = {
  deletedAt: null,
  OR: [
    { memberships: { none: {} } },
    { memberships: { some: { tenant: liveTenant } } },
  ],
}

export const oversightPeriods = [7, 30, 90] as const
export type OversightPeriod = (typeof oversightPeriods)[number]

function utcDay(date: Date) {
  return date.toISOString().slice(0, 10)
}

export async function oversightSummary(
  db: Db,
  days: OversightPeriod,
  now = new Date()
) {
  const to = now
  const from = new Date(
    Date.UTC(to.getUTCFullYear(), to.getUTCMonth(), to.getUTCDate() - days + 1)
  )
  // A null day holds eligible accounts outside the window. Counting that
  // bucket as well gives the all-time total in the same snapshot.
  const result = await db.$queryRaw<
    {
      businesses: bigint
      activeBusinesses: bigint
      newBusinesses: bigint
      day: string | null
      accounts: bigint | null
    }[]
  >`
    WITH live_tenants AS (
      SELECT id, status, created_at FROM tenants
      WHERE data_classification = 'live' AND qa_purge_started_at IS NULL
        AND status <> 'archived'
    ), tenant_counts AS (
      SELECT count(*) AS businesses,
             count(*) FILTER (WHERE status = 'active') AS "activeBusinesses",
             count(*) FILTER (WHERE created_at BETWEEN ${from.toISOString()}::timestamptz
                                                 AND ${to.toISOString()}::timestamptz) AS "newBusinesses"
      FROM live_tenants
    ), membership_scope AS (
      SELECT m.user_id, bool_or(t.id IS NOT NULL) AS has_live_tenant
      FROM memberships m LEFT JOIN live_tenants t ON t.id = m.tenant_id
      GROUP BY m.user_id
    ), account_counts AS (
      SELECT CASE WHEN u.created_at BETWEEN ${from.toISOString()}::timestamptz AND ${to.toISOString()}::timestamptz
                  THEN to_char(u.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') END AS day,
             count(*) AS accounts
      FROM users u LEFT JOIN membership_scope m ON m.user_id = u.id
      WHERE u.deleted_at IS NULL AND (m.user_id IS NULL OR m.has_live_tenant)
      GROUP BY 1
    )
    SELECT t.*, a.day, a.accounts
    FROM tenant_counts t LEFT JOIN account_counts a ON true
  `
  // The ungrouped tenant aggregate always yields a row, even for an empty database.
  const { businesses, activeBusinesses, newBusinesses } = result[0]!
  let users = 0
  let newUsers = 0
  const buckets = new Map<
    string,
    { date: string; orders: number; users: number }
  >()
  for (let i = 0; i < days; i++) {
    const date = utcDay(new Date(from.getTime() + i * 86_400_000))
    buckets.set(date, { date, orders: 0, users: 0 })
  }
  for (const row of result) {
    const count = Number(row.accounts ?? 0)
    users += count
    if (row.day !== null) {
      buckets.get(row.day)!.users = count
      newUsers += count
    }
  }
  if (newUsers > SERIES_LIMIT) {
    throw new Error("Oversight series exceeds supported volume")
  }

  return {
    version: 1 as const,
    projectId: "halaalvest" as const,
    asOf: to.toISOString(),
    period: { from: from.toISOString(), to: to.toISOString() },
    capabilities: { businessStatus: false, campaigns: false },
    totals: {
      businesses: Number(businesses),
      activeBusinesses: Number(activeBusinesses),
      users,
      newUsers,
      orders: 0,
      newBusinesses: Number(newBusinesses),
    },
    series: [...buckets.values()],
  }
}

function page<T extends { id: string }>(rows: T[]) {
  return {
    rows: rows.slice(0, PAGE),
    nextCursor: rows.length > PAGE ? (rows[PAGE - 1]?.id ?? null) : null,
  }
}

const insensitive = "insensitive" as const

export async function oversightBusinesses(
  db: Db,
  search: string,
  cursor?: string
) {
  const result = page(
    await db.tenant.findMany({
      where: {
        ...liveTenant,
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: insensitive } },
                { slug: { contains: search, mode: insensitive } },
              ],
            }
          : {}),
      },
      orderBy: { id: "asc" },
      take: PAGE + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    })
  )

  // A person can hold several roles in one cooperative; count people once.
  const tenantIds = result.rows.map((tenant) => tenant.id)
  const counts = tenantIds.length
    ? await db.$queryRaw<{ tenantId: string; users: bigint }[]>`
        SELECT m.tenant_id AS "tenantId", count(DISTINCT m.user_id) AS users
        FROM memberships m
        JOIN users u ON u.id = m.user_id AND u.deleted_at IS NULL
        WHERE m.tenant_id = ANY(${tenantIds}::uuid[])
        GROUP BY m.tenant_id
      `
    : []
  const people = new Map(counts.map((row) => [row.tenantId, Number(row.users)]))

  return {
    items: result.rows.map((tenant) => ({
      id: tenant.id,
      name: tenant.name,
      slug: tenant.slug,
      status:
        tenant.status === "active"
          ? ("active" as const)
          : tenant.status === "pending"
            ? ("pending" as const)
            : ("suspended" as const),
      type: "Cooperative",
      createdAt: tenant.createdAt.toISOString(),
      updatedAt: tenant.updatedAt.toISOString(),
      users: people.get(tenant.id) ?? 0,
      orders: 0,
    })),
    nextCursor: result.nextCursor,
  }
}

export async function oversightUsers(db: Db, search: string, cursor?: string) {
  const result = page(
    await db.user.findMany({
      where: {
        AND: [
          liveAccounts,
          ...(search
            ? [
                {
                  OR: [
                    { fullName: { contains: search, mode: insensitive } },
                    { email: { contains: search, mode: insensitive } },
                  ],
                },
              ]
            : []),
        ],
      },
      orderBy: { id: "asc" },
      take: PAGE + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      select: { id: true, fullName: true, email: true, createdAt: true },
    })
  )

  const pairs = result.rows.length
    ? await db.membership.findMany({
        where: {
          userId: { in: result.rows.map((user) => user.id) },
          tenant: liveTenant,
        },
        select: { tenantId: true, userId: true },
        distinct: ["tenantId", "userId"],
      })
    : []
  const cooperatives = new Map<string, number>()
  for (const pair of pairs) {
    cooperatives.set(pair.userId, (cooperatives.get(pair.userId) ?? 0) + 1)
  }

  return {
    items: result.rows.map((user) => ({
      id: user.id,
      name: user.fullName,
      email: user.email,
      createdAt: user.createdAt.toISOString(),
      businesses: cooperatives.get(user.id) ?? 0,
    })),
    nextCursor: result.nextCursor,
  }
}
