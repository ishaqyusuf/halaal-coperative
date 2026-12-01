import { describe, expect, it } from "bun:test"
import {
  oversightBusinesses,
  oversightSummary,
  oversightUsers,
} from "./oversight"

type Call = { model: string; method: string; args: any }

function fakeDb(data: {
  summary?: {
    businesses: bigint
    activeBusinesses: bigint
    newBusinesses: bigint
    day: string | null
    accounts: bigint | null
  }[]
  tenants?: any[]
  users?: any[]
  memberships?: { tenantId: string; userId: string }[]
  peopleCounts?: { tenantId: string; users: bigint }[]
}) {
  const calls: Call[] = []
  const db = {
    $queryRaw: async () => data.summary ?? data.peopleCounts ?? [],
    tenant: {
      findMany: async (args: any) => {
        calls.push({ model: "tenant", method: "findMany", args })
        return data.tenants ?? []
      },
    },
    user: {
      findMany: async (args: any) => {
        calls.push({ model: "user", method: "findMany", args })
        return data.users ?? []
      },
    },
    membership: {
      findMany: async (args: any) => {
        calls.push({ model: "membership", method: "findMany", args })
        return data.memberships ?? []
      },
    },
  }
  return { db: db as any, calls }
}

describe("oversight summary", () => {
  it("reports halaalvest totals with no orders and a UTC daily user series", async () => {
    const totals = { businesses: 4n, activeBusinesses: 3n, newBusinesses: 1n }
    const { db } = fakeDb({
      summary: [
        { ...totals, day: null, accounts: 18n },
        { ...totals, day: "2026-11-18", accounts: 2n },
      ],
    })
    const result = await oversightSummary(
      db,
      7,
      new Date("2026-11-18T12:00:00Z")
    )
    expect(result.projectId).toBe("halaalvest")
    expect(result.period.from).toBe("2026-11-12T00:00:00.000Z")
    expect(result.totals).toEqual({
      businesses: 4,
      activeBusinesses: 3,
      users: 20,
      newUsers: 2,
      orders: 0,
      newBusinesses: 1,
    })
    expect(result.series).toHaveLength(7)
    expect(result.series.at(-1)).toEqual({
      date: "2026-11-18",
      orders: 0,
      users: 2,
    })
  })

  it("refuses a series beyond the supported volume", async () => {
    const { db } = fakeDb({
      summary: [
        {
          businesses: 1n,
          activeBusinesses: 1n,
          newBusinesses: 0n,
          day: "2026-11-18",
          accounts: 10_001n,
        },
      ],
    })
    await expect(
      oversightSummary(db, 90, new Date("2026-11-18T12:00:00Z"))
    ).rejects.toThrow("volume")
  })
})

describe("oversight directories", () => {
  it("lists live cooperatives, counting each person once", async () => {
    const created = new Date("2026-01-01T00:00:00Z")
    const tenants = Array.from({ length: 51 }, (_, i) => ({
      id: `t${i}`,
      name: `Coop ${i}`,
      slug: `coop-${i}`,
      status: i === 0 ? "active" : i === 1 ? "pending" : "suspended",
      createdAt: created,
      updatedAt: created,
    }))
    const { db } = fakeDb({
      tenants,
      peopleCounts: [{ tenantId: "t0", users: 2n }],
    })
    const result = await oversightBusinesses(db, "", undefined)
    expect(result.items).toHaveLength(50)
    expect(result.nextCursor).toBe("t49")
    expect(result.items[0]).toMatchObject({
      status: "active",
      type: "Cooperative",
      users: 2,
      orders: 0,
    })
    expect(result.items[1]?.status).toBe("pending")
    expect(result.items[2]?.status).toBe("suspended")
  })

  it("lists accounts with their live cooperative count", async () => {
    const { db, calls } = fakeDb({
      users: [
        {
          id: "u1",
          fullName: "Ada",
          email: "ada@example.com",
          createdAt: new Date("2026-02-01T00:00:00Z"),
        },
      ],
      memberships: [
        { tenantId: "t1", userId: "u1" },
        { tenantId: "t2", userId: "u1" },
      ],
    })
    const result = await oversightUsers(db, "ada", undefined)
    expect(result).toEqual({
      items: [
        {
          id: "u1",
          name: "Ada",
          email: "ada@example.com",
          createdAt: "2026-02-01T00:00:00.000Z",
          businesses: 2,
        },
      ],
      nextCursor: null,
    })
    const where = calls.find((c) => c.model === "user")?.args.where
    expect(JSON.stringify(where)).toContain("insensitive")
  })
})
