import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

import { ProgressRing } from "@/components/eclipse/ProgressRing";

describe("ProgressRing", () => {
  it("renders a clamped percentage label", () => {
    const html = renderToStaticMarkup(<ProgressRing value={1.4} label="Core slots filled" />);
    expect(html).toContain("100%");
    expect(html).toContain("Core slots filled");
  });

  it("renders zero for empty progress", () => {
    const html = renderToStaticMarkup(<ProgressRing value={-2} label="Empty" />);
    expect(html).toContain("0%");
  });
});
