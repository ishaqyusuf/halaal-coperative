import { isMarketingSentryEnabled } from "./sentry-policy"

const config = {
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN_MARKETING,
  environment: process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT_MARKETING,
  release: process.env.NEXT_PUBLIC_SENTRY_RELEASE_MARKETING,
}

let client: Promise<typeof import("./sentry") | null> | undefined

export function loadMarketingSentryClient() {
  if (
    !isMarketingSentryEnabled({
      deploymentEnvironment: config.environment,
      dsn: config.dsn,
      nodeEnvironment: process.env.NODE_ENV,
    })
  )
    return null

  client ??= import("./sentry")
    .then((module) => {
      module.initializeMarketingSentry(config)
      return module
    })
    .catch(() => {
      client = undefined
      return null
    })
  return client
}
