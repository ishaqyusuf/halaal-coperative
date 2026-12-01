import { describe, expect, test } from "bun:test"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const source = readFileSync(join(import.meta.dir, "home-ask-line.tsx"), "utf8")

/** The JSX of the typed-question Text, from its opening tag to its close. */
function questionText() {
  const start = source.indexOf('testID="home-ask-line-text"')
  expect(start).toBeGreaterThan(-1)
  const open = source.lastIndexOf("<Text", start)
  const close = source.indexOf("</Text>", start)
  return source.slice(open, close)
}

describe("home Ask line layout", () => {
  // Play build 25 (1 Dec 2026): the cursor was the UI Text, which re-applies
  // `text-base` with its own font size and line height. On Android that
  // nested span measured the one-line ask row ~350dp tall.
  test("the typed question nests no UI Text, only bare React Native spans", () => {
    const body = questionText().slice("<Text".length)
    expect(body).not.toMatch(/<Text[\s>]/)
    expect(body).toContain('<RNText className="text-primary">|</RNText>')
  })

  test("the cursor span sets colour only, never size or line height", () => {
    const cursor = questionText().match(/<RNText className="([^"]*)">/)
    expect(cursor?.[1]).toBe("text-primary")
  })
})
