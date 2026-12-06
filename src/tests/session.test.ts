import { describe, expect, it } from "vitest";
import { sessionFor } from "../lib/market-state";

describe("sessionFor (America/New_York Intl)", () => {
  it("handles December EST regular session (14:30 to 21:00 UTC)", () => {
    expect(sessionFor(new Date("2026-12-07T14:29:00Z"))).toBe("pre");
    expect(sessionFor(new Date("2026-12-07T14:30:00Z"))).toBe("regular");
    expect(sessionFor(new Date("2026-12-07T20:59:00Z"))).toBe("regular");
    expect(sessionFor(new Date("2026-12-07T21:00:00Z"))).toBe("post");
  });

  it("handles Saturday closed", () => {
    expect(sessionFor(new Date("2026-12-05T16:00:00Z"))).toBe("closed");
  });

  it("handles July EDT regular session (13:30 to 20:00 UTC, no hard-coded offset)", () => {
    expect(sessionFor(new Date("2026-07-01T13:29:00Z"))).toBe("pre");
    expect(sessionFor(new Date("2026-07-01T13:30:00Z"))).toBe("regular");
    expect(sessionFor(new Date("2026-07-01T19:59:00Z"))).toBe("regular");
    expect(sessionFor(new Date("2026-07-01T20:00:00Z"))).toBe("post");
  });
});
