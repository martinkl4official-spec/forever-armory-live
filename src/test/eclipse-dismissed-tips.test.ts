import { afterEach, describe, expect, it } from "vitest";

import {
  clearDismissedTips,
  dismissTip,
  loadDismissedTips,
} from "@/lib/eclipse-dismissed-tips";

describe("eclipse dismissed tips", () => {
  afterEach(() => {
    clearDismissedTips();
  });

  it("stores unique tip ids", () => {
    expect(loadDismissedTips()).toEqual([]);
    dismissTip("a");
    dismissTip("a");
    dismissTip("b");
    expect(loadDismissedTips()).toEqual(["a", "b"]);
  });
});
