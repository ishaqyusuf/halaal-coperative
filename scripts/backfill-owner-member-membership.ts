/**
 * One-off backfill (1 Dec 2026): owners onboarded with a member number got a
 * linked Member record but only the `tenant_admin` membership, so the mobile
 * app never offered the Member workspace. This adds the missing `member`
 * membership (isDefault false) for every user who is linked to a member
 * record in a tenant but has no `member` membership there, with an audit row
 * per fix. Existing memberships are never edited, and reruns are no-ops.
 *
 * Dry run (default, read-only):
 *   bun --env-file=/dev/null ../local-infra-kit/bin/with-env.ts --profile halaalvest -- \
 *     bun scripts/backfill-owner-member-membership.ts
 * Write:
 *   ... bun scripts/backfill-owner-member-membership.ts --apply
 */
import { createPrismaClient } from "../packages/db/src/prisma"

const apply = process.argv.slice(2).includes("--apply")

if (!process.env.HALAALVEST_DATABASE_URL?.trim()) {
  console.error("HALAALVEST_DATABASE_URL is not set. Run through with-env.")
  process.exit(1)
}

const prisma = createPrismaClient()
if (!prisma) {
  console.error("Database not configured.")
  process.exit(1)
}

try {
  const linkedMembers = await prisma.member.findMany({
    where: {
      userId: { not: null },
      user: {
        memberships: { none: { role: "member" } },
      },
    },
    select: {
      id: true,
      memberNumber: true,
      tenantId: true,
      userId: true,
      tenant: { select: { slug: true } },
      user: {
        select: {
          memberships: { select: { role: true, tenantId: true } },
        },
      },
    },
    orderBy: [{ tenantId: "asc" }, { memberNumber: "asc" }],
  })

  // Users are tenant-scoped, but match the membership tenant explicitly.
  const missing = linkedMembers.filter(
    (member) =>
      !member.user?.memberships.some(
        (membership) =>
          membership.role === "member" &&
          membership.tenantId === member.tenantId
      )
  )

  for (const member of missing) {
    const roles = member.user?.memberships
      .filter((membership) => membership.tenantId === member.tenantId)
      .map((membership) => membership.role)
      .join(",")
    console.log(
      `${apply ? "fix" : "would fix"} ${member.tenant.slug} ${member.memberNumber} (roles: ${roles || "none"})`
    )
    if (!apply) continue

    await prisma.$transaction(async (tx) => {
      await tx.membership.upsert({
        where: {
          tenantId_userId_role: {
            role: "member",
            tenantId: member.tenantId,
            userId: member.userId!,
          },
        },
        update: {},
        create: {
          isDefault: false,
          role: "member",
          tenantId: member.tenantId,
          userId: member.userId!,
        },
      })
      await tx.auditLog.create({
        data: {
          action: "member.membership_backfilled",
          actorType: "system",
          entityId: member.id,
          entityType: "Member",
          metadata: { userId: member.userId, reason: "owner_member_role" },
          occurredAt: new Date(),
          tenantId: member.tenantId,
        },
      })
    })
  }

  console.log(
    `${missing.length} linked member(s) without a member membership${apply ? " fixed" : " (dry run)"}.`
  )
} finally {
  await prisma.$disconnect()
}
