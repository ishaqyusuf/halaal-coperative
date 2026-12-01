import { expect, test } from "bun:test"
import { createPrismaClient } from "../prisma"
import { oversightBusinesses, oversightSummary } from "./oversight"

const url = process.env.HALAALVEST_DATABASE_URL
const local =
  url && ["127.0.0.1", "localhost", "[::1]"].includes(new URL(url).hostname)
const run =
  local && process.env.RUN_LOCAL_DB_INTEGRATION === "1" ? test : test.skip

run(
  "Oversight counts live people once, across role, tenant and UTC boundaries",
  async () => {
    const db = createPrismaClient()!
    const rollback = new Error("fixture complete")
    const now = new Date("2097-12-07T00:00:00Z")
    const from = new Date("2097-12-01T00:00:00Z")
    const prefix = `oversight-${crypto.randomUUID()}`
    await expect(
      db.$transaction(
        async (tx) => {
          const before = await oversightSummary(tx, 7, now)
          const ids = Array.from({ length: 5 }, () => crypto.randomUUID())
          const [active, pending, qa, archived, purging] = ids
          await tx.tenant.createMany({
            data: ids.map((id) => ({
              id,
              name: prefix,
              slug: `${prefix}-${id}`,
              createdAt: from,
              dataClassification: id === qa ? "qa" : "live",
              qaPurgeStartedAt: id === purging ? from : null,
              status:
                id === archived
                  ? "archived"
                  : id === pending
                    ? "pending"
                    : "active",
            })),
          })
          const users = Array.from({ length: 8 }, () => crypto.randomUUID())
          await tx.user.createMany({
            data: users.map((id, i) => ({
              id,
              tenantId: active,
              fullName: "Fixture",
              email: `${id}@example.invalid`,
              createdAt:
                i === 0
                  ? new Date(+from - 1)
                  : i === 1
                    ? now
                    : i === 2
                      ? new Date(+now + 1)
                      : from,
              deletedAt: i === 7 ? now : null,
            })),
          })
          // User 0 has no membership. User 1 holds two roles and belongs to QA too.
          await tx.membership.createMany({
            data: [
              { tenantId: active, userId: users[1], role: "member" },
              { tenantId: active, userId: users[1], role: "tenant_admin" },
              { tenantId: qa, userId: users[1], role: "member" },
              ...[pending, qa, archived, purging, active, active].map(
                (tenantId, i) => ({
                  tenantId,
                  userId: users[i + 2],
                  role: "member" as const,
                })
              ),
            ],
          })
          await tx.$executeRaw`SET LOCAL TIME ZONE 'America/Los_Angeles'`
          const after = await oversightSummary(tx, 7, now)
          expect(after.totals).toEqual({
            businesses: before.totals.businesses + 2,
            activeBusinesses: before.totals.activeBusinesses + 1,
            newBusinesses: before.totals.newBusinesses + 2,
            users: before.totals.users + 4,
            newUsers: before.totals.newUsers + 2,
            orders: 0,
          })
          expect(
            after.series.map((day, i) => day.users - before.series[i].users)
          ).toEqual([1, 0, 0, 0, 0, 0, 1])
          const page = await oversightBusinesses(tx, prefix)
          expect(page.items.map(({ id, users }) => [id, users])).toEqual(
            [active, pending].sort().map((id) => [id, id === active ? 2 : 1])
          )
          expect(page.nextCursor).toBeNull()
          throw rollback
        },
        { timeout: 30_000 }
      )
    ).rejects.toBe(rollback)
  }
)
