# Halaalvest API database audit · 1 December 2026

The largest measured reduction was cooperative go-live. Finalizing 250 independent setup commitments issued 770 data statements before batching and 29 after. The Oversight portfolio summary went from six statements to one. An index also lets the private-upload cleanup job find an empty queue without scanning completed uploads. The release is pending.

## Coverage

The [route inventory](routes.tsv) maps all **466 mounted tRPC procedures**, **60 dashboard** and **14 marketing** Next.js method/path combinations, and **14 standalone Hono method/path patterns**. The count includes the two tRPC transport aliases, routes also served by the dashboard, and HTTP downloads and auth callbacks outside `/api`. The three additional rows describe shared request paths. The tRPC manifest was cross-checked against the exact sorted keys of `appRouter._def.procedures`. Groups, spreads, router factories and generated dashboard actions are expanded.

Each route points to its source entry and possible database operations in the [query-site index](query-sites.tsv). The index records the enclosing helper, source line, Prisma operation, selected relations, resolvable filter/order relations and literal raw-SQL relations. Follow the source for helper-built predicates, interpolated SQL fragments, dynamic model names and nested relation writes. The inventory was built from TypeScript symbols with project package exports and separate dashboard/marketing aliases. Default context and cleanup dependencies, app-update handlers, assistant-channel store methods and tRPC caller forwarding were followed as well.

Use these as source-level references. A row can include conditional branches, fallbacks or alternatives from a shared helper. A Prisma include can issue multiple statements. Hosted and standalone aliases share implementations. The measured counts below come from Prisma query events. Remaining routes received static coverage, including state-changing routes that were never executed as part of this audit.

| Shared path | When it reaches PostgreSQL |
| --- | --- |
| tRPC HTTP request | Once per request or batch, verify the supplied session, conditionally check QA authorization and the durable mobile device, resolve the user, tenant by slug/host/fallback ID and memberships. The mobile-device lookup includes membership, tenant, user and member profile. Its last-seen update is conditional. Missing inputs short-circuit. |
| Signed-mobile gate | Feature procedures check cooperative mobile access, sharing the result within a request. Recovery paths and the access snapshot have explicit exemptions. Tenant, staff, permission and minimum-role checks apply to the resolved membership. The operational-member gate also reads member identity and readiness. |
| Dashboard actions and downloads | The action wrapper passes the request context to the named handler. Its actor, role, migration and feature checks depend on the action. Dashboard exports use server context and their route-specific read helpers. Dashboard proxy role lookup applies only to restricted product paths. |
| HTTP service endpoints | Oversight validates its bearer key before opening the DB. Upload cleanup requires its secret and enablement flags. Assistant handlers have separate webhook/worker checks. Mobile build routes dispatch to registry read/publish/withdraw. Hono liveness is SQL-free and readiness runs one explicit probe. The marketing tenant-host rewrite dispatches to dashboard handlers where configured. |

## Endpoint measurements

PostgreSQL 16.13 ran on loopback. Tests invoked the actual Next.js GET handlers and the tRPC Fetch POST adapter with synthetic credentials. Times include authorization, Prisma and response serialization inside the handler. They exclude Vercel startup, internet latency and the Next.js network listener. Each primary comparison used three warmups and twelve timed sequential requests. P95 is the nearest-rank statistic over twelve samples. Database cache and machine load can influence these timings.

| Request and fixture | Data statements before → after | Median ms before → after | P95 ms before → after |
| --- | ---: | ---: | ---: |
| Oversight summary, 7 days | 6 → 1 | 189.20 → 46.52 | 218.80 → 72.03 |
| Oversight summary, 30 days | 6 → 1 | 200.29 → 59.89 | 210.47 → 81.91 |
| Oversight summary, 90 days, existing volume refusal | 6 → 1 | 181.53 → 77.09 | 194.65 → 131.88 |
| Oversight businesses, first 50 | 2 → 2 | 54.34 → 22.13 | 72.14 → 31.52 |
| Oversight businesses, cursor page of 49 | 2 → 2 | 35.88 → 21.90 | 39.16 → 24.48 |
| Oversight businesses, search matching one | 2 → 2 | 8.35 → 7.93 | 9.51 → 18.02 |
| Oversight businesses, empty search result | 1 → 1 | 0.94 → 1.32 | 1.79 → 3.24 |
| Enabled upload sweep, no work | 1 → 1 | 21.13 → 0.95 | 27.29 → 1.14 |
| Signed go-live, 1 member | 23 → 23 | 50.19 → 18.77 | 218.22 → 53.09 |
| Signed go-live, 25 members | 95 → 23 | 137.87 → 15.57 | 397.51 → 18.91 |
| Signed go-live, 250 members | 770 → 29 | 870.66 → 24.83 | 2,187.92 → 30.55 |

Go-live times varied across repeated runs on this shared machine. The first six-sample series measured **402.27 → 28.02 ms** at 250 members and **21.54 → 39.96 ms** at one member. A further twelve-sample series run in reverse revision order measured **1,262.67 → 158.91 ms** at 250. Every repeat produced the same statement counts. There is no reliable single-member latency benefit in these samples. Tiny directory pages also show timing noise.

## What the plans show

**Oversight.** The fixture contained 120 cooperatives, 48,000 accounts and 51,689 role memberships. It included platform accounts without memberships, multi-role users, deleted users, QA cooperatives, purging cooperatives and archived cooperatives. The portfolio request used a fixed UTC instant and the same query parameters for both revisions. The summary now groups memberships by user before counting eligible accounts into UTC day buckets. PostgreSQL scans the tables once for the all-time portfolio total. For the 30-day case its complete plan ran in 64.82 ms. The three old user queries individually ran in 181.70, 189.52 and 193.13 ms. The original handler dispatched them concurrently. A trial rewrite with correlated subplans took 443.34 ms and was discarded. JSON hashes matched on all three summary windows, including the existing 503 above 10,000 new accounts.

The first directory page originally streamed 20,985 membership rows to compute 50 counts. The new query groups the same rows in PostgreSQL. Its individual SQL runtime **rose from 19.37 to 28.78 ms** while the handler became faster. A sequential scan of 45,914 nondeleted users and a hash join are reasonable here because the page covers 50 of 120 tenants. Scanning the 120-row tenant directory and sorting 99 eligible entries takes less than a millisecond. The existing membership tenant-led indexes support the join. Ordered IDs, continuation cursor and full JSON hashes matched on the first, second, single-result and empty pages. The unauthorized directory request returned 401. [Executed Oversight plans](oversight-plans.txt)

**Private upload cleanup.** The synthetic table contained 100,000 uploads, including 94,118 with a null completion timestamp. The tenant-led index could not seek the global queue. PostgreSQL inspected all 100,000 rows even when the worker found zero eligible uploads. The new partial B-tree covers `(status, created_at) WHERE deleted_at IS NULL`. Both branches of the OR can use it, including retries for unfinished deletes. The empty plan fell from **14.763 to 0.089 ms**, with six index-buffer hits. At a fixed cutoff with pending work, the five-row lookup fell from **15.683 to 1.497 ms**. The queue's existing age ordering and limit are retained. The handler timing used the idle queue. No blob provider was called. [Executed sweep plans](upload-sweep-plans.txt)

The fixture index occupied **2,965,504 bytes**. New uploads enter the index, status changes can move entries and completed deletions leave it. Applying the ordinary Prisma-generated `CREATE INDEX` also takes a write-blocking table lock while it builds. The route still runs only when invoked with its cleanup secret and flags. This change adds no schedule, traffic or retry.

**Go-live.** The fixture included 24,000 unrelated commitment rows and one predecessor per measured member. The API performed a real, signed tenant-admin finalization on disposable data. The comparisons used the same tenant, actor and plan IDs, reset the lifecycle state and dates, and excluded first-run loan product provisioning through warmups. The helper reads each tenant's candidate IDs once. It finds one predecessor per member with the existing `(tenant_id, member_id)` index and moves the selected dates in batches of up to 100. PostgreSQL performs the per-member indexed lookups inside each statement. Earlier and later plans for the same member are processed in order across batches. A missing target aborts the transaction.

The helper alone used 4 → 4 data statements for 1 member, 76 → 4 for 25, and 751 → 10 for 250. The complete endpoint above includes its other checks and writes. Statement counts exclude transaction control. Hashes of every measured plan ID and its resulting start/end dates matched the original. At 25 members the bulk predecessor query ran in 0.232 ms and its two updates took 0.271 and 0.195 ms. The original issued three individually inexpensive statements per member. Each distinct SQL shape was explained with the actual bound values. Write plans executed inside a transaction rolled back on the disposable fixture. [Executed go-live plans](go-live-plans.txt)

## Other cardinality findings

| Path | Finding and disposition |
| --- | --- |
| Finance desk | `getMobileAdminFinanceDesk` fetches a bounded page and batches visible IDs by queue type. Member and product projections, counts and approvals depend on the lanes present. Another item in an existing lane does not add a per-item read. |
| Account closing | `readAccountClosingPosition` reads the statement and guarantee count for each matching member. The database enforces uniqueness on `members.user_id`, bounding this loop to one profile for a signed user. |
| Workflow charges and season review | The charge transaction checks each quoted definition for a previously applied charge, including historical applications. Season review looks up and updates each submitted period inside its transaction. Both have input-dependent costs. Bulk rewrites would need equivalence coverage for legacy rows, concurrent approvals and per-season effects. They remain candidates without a measured change in this release. |
| Monthly generation, receipts and imports | Generation reads due settings together and invokes an idempotent operation per due tenant. Receipt and repayment postings can change the balance and eligibility of the next item in the same batch. The audit retains those ordered writes. |
| Substring searches and exports | An arbitrary case-insensitive substring is not supported by a normal prefix B-tree. A trigram index was unnecessary for the small measured tenant directory. Full financial exports and exact all-time totals can require reading the matching population. The measured global sweep was selective enough to justify a new index. |

## Validation and release state

The affected database, API and dashboard packages passed TypeScript checks. The database-backed and focused suites passed 75 tests, including tenant isolation, duplicate roles, deleted accounts, UTC boundaries, overlapping commitments, go-live guards, concurrent upload finalization and retryable cleanup. Another 33 context, transport, authorization and health tests passed. The local root migration and schema-push commands succeeded. Prisma reports all 107 migrations current on the project-local database. The generated migration is `20261201192651_index_dashboard_evidence_orphan_sweep`.

The affected hosted project is `halaalvest-dashboard` on Production. The release command automatically creates a detached worktree for a dirty checkout. The owner explicitly retained the no-worktree restriction while unrelated changes remained in the checkout. No Production release, hosted migration or post-release health verification was performed. The additive index and application changes can be rolled back independently. For an application rollback, restore the prior dashboard deployment. Dropping the index requires a separately authorized database change.
