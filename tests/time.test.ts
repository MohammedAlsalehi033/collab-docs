import { expect, test } from "vitest";
import { timeAgo } from "../lib/time";

const ago = (seconds: number) => timeAgo(new Date(Date.now() - seconds * 1000));

test("times are shown in the largest unit that fits", () => {
  expect(ago(5)).toBe("just now");
  expect(ago(60)).toBe("1 minute ago");
  expect(ago(3 * 3600)).toBe("3 hours ago");
  expect(ago(86_400)).toBe("yesterday");
  expect(ago(40 * 86_400)).toMatch(/^\w{3} \d+, \d{4}$/);
});
