import { describe, expect, it } from "vitest";

import { authErrorMessage, signInSchema, signUpSchema } from "@/lib/auth-schemas";
import { JOURNEY_TIPS, pickTip } from "@/lib/journey-tips";

describe("sign-up validation", () => {
  const valid = { username: "Thrall", email: "Hero@Azeroth.com ", password: "lok-tar-ogar" };

  it("accepts valid input and normalizes the email", () => {
    const result = signUpSchema.safeParse(valid);

    expect(result.success).toBe(true);
    expect(result.data?.email).toBe("hero@azeroth.com");
  });

  it.each([
    ["short username", { ...valid, username: "ab" }, "username"],
    ["username symbols", { ...valid, username: "<script>" }, "username"],
    ["bad email", { ...valid, email: "not-an-email" }, "email"],
    ["short password", { ...valid, password: "1234567" }, "password"],
    ["password over bcrypt limit", { ...valid, password: "x".repeat(73) }, "password"],
  ])("rejects %s", (_label, input, field) => {
    const result = signUpSchema.safeParse(input);

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path[0]).toBe(field);
  });
});

describe("sign-in validation", () => {
  it("requires a password but not its strength", () => {
    expect(signInSchema.safeParse({ email: "a@b.co", password: "x" }).success).toBe(true);
    expect(signInSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
  });
});

describe("authErrorMessage", () => {
  it("maps known Supabase codes to friendly copy", () => {
    expect(authErrorMessage("invalid_credentials")).toBe("Email or password is incorrect.");
    expect(authErrorMessage("user_already_exists")).toMatch(/already exists/);
  });

  it("falls back to a generic message for unknown codes", () => {
    expect(authErrorMessage("some_internal_failure")).toBe(
      "Something went wrong. Please try again.",
    );
    expect(authErrorMessage(undefined)).toBe("Something went wrong. Please try again.");
  });
});

describe("pickTip", () => {
  it("covers the whole tip list without going out of range", () => {
    expect(pickTip(() => 0)).toBe(JOURNEY_TIPS[0]);
    expect(pickTip(() => 0.9999)).toBe(JOURNEY_TIPS.at(-1));
  });
});
