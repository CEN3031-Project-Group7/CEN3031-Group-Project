import { todayUTC } from "@/lib/puzzles";

// puzzles.ts imports the server client, we don't need it for these
jest.mock("@/lib/supabase/server", () => ({ createClient: jest.fn() }));

describe("todayUTC", () => {
  test("gives the date as YYYY-MM-DD", () => {
    expect(todayUTC(new Date("2026-11-30T15:00:00Z"))).toBe("2026-11-30");
  });

  test("uses UTC, not local time", () => {
    // 11pm in Florida on nov 29 is already nov 30 in UTC
    expect(todayUTC(new Date("2026-11-29T23:00:00-05:00"))).toBe("2026-11-30");
  });

  test("still the same day right before midnight UTC", () => {
    expect(todayUTC(new Date("2026-11-30T23:59:59Z"))).toBe("2026-11-30");
  });
});
