import { describe, expect, it } from "bun:test"
import {
  canHandOffToProvisionedHost,
  getVercelProvisioningConfig,
} from "./vercel-domains"

describe("handoff to a provisioned host", () => {
  it("only hands off when the host is attached or attach isn't set up", () => {
    expect(canHandOffToProvisionedHost("verified")).toBe(true)
    expect(canHandOffToProvisionedHost("skipped")).toBe(true)
    expect(canHandOffToProvisionedHost("failed")).toBe(false)
    expect(canHandOffToProvisionedHost("pending_verification")).toBe(false)
  })
})

describe("Vercel provisioning config", () => {
  it("uses the legacy marketing token only for the branch-pinned Preview setup", () => {
    const preview = getVercelProvisioningConfig({
      HALAAL_VEST_VERCEL_API_TOKEN: "legacy-token",
      HALAAL_VEST_VERCEL_TEAM_ID: "team_legacy",
      VERCEL_DOMAIN_GIT_BRANCH: "preview",
      VERCEL_PROJECT_ID: "prj_dashboard",
    })
    expect(preview).toMatchObject({
      gitBranch: "preview",
      isConfigured: true,
      projectIdOrName: "prj_dashboard",
      teamId: "team_legacy",
      token: "legacy-token",
    })
  })

  it("keeps Production skipped when only legacy names exist", () => {
    const production = getVercelProvisioningConfig({
      HALAAL_VEST_VERCEL_API_TOKEN: "legacy-token",
      HALAAL_VEST_VERCEL_PROJECT_ID: "prj_unknown",
    })
    expect(production.isConfigured).toBe(false)
    expect(production.token).toBeNull()
  })

  it("uses the legacy token in Production once the dashboard project is named", () => {
    const production = getVercelProvisioningConfig({
      HALAAL_VEST_VERCEL_API_TOKEN: "legacy-token",
      HALAAL_VEST_VERCEL_PROJECT_ID: "prj_unknown",
      HALAAL_VEST_VERCEL_TEAM_ID: "team_legacy",
      VERCEL_PROJECT_ID: "prj_dashboard",
    })
    expect(production).toMatchObject({
      gitBranch: null,
      isConfigured: true,
      projectIdOrName: "prj_dashboard",
      teamId: "team_legacy",
      token: "legacy-token",
    })
  })

  it("prefers the standard names when set", () => {
    expect(
      getVercelProvisioningConfig({
        HALAAL_VEST_VERCEL_API_TOKEN: "legacy-token",
        VERCEL_API_TOKEN: "standard-token",
        VERCEL_DOMAIN_GIT_BRANCH: "preview",
        VERCEL_PROJECT_ID: "prj_dashboard",
      }).token
    ).toBe("standard-token")
  })
})
