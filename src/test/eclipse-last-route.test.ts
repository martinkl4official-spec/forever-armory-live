import { afterEach, describe, expect, it } from "vitest";

import { loadLastEclipseRoute, rememberEclipseRoute } from "@/lib/eclipse-last-route";

describe("eclipse last route", () => {
  afterEach(() => {
    window.localStorage.removeItem("fa-eclipse-last-route");
  });

  it("remembers app and lookup paths only", () => {
    rememberEclipseRoute("/welcome");
    expect(loadLastEclipseRoute()).toBeNull();
    rememberEclipseRoute("/app/heroes");
    expect(loadLastEclipseRoute()).toBe("/app/heroes");
    rememberEclipseRoute("/lookup");
    expect(loadLastEclipseRoute()).toBe("/lookup");
  });
});
