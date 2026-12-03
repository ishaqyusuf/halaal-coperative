import { lazy } from "react"

const loadCountrySearch = () => import("./country-search")

export const CountrySearch = lazy(loadCountrySearch)

export function prefetchCountrySearch() {
  void loadCountrySearch().catch(() => {
    // Opening the picker can retry a failed speculative request.
  })
}
