import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { HoldToConfirm } from "@/components/ui/hold-to-confirm";
import { LearningRoom } from "@/components/eclipse/LearningRoom";

describe("accessibility regression", { timeout: 20_000 }, () => {
  it("lets a keyboard user confirm a destructive action without holding", () => {
    const onConfirm = vi.fn();
    render(<HoldToConfirm onConfirm={onConfirm}>Remove friend</HoldToConfirm>);
    const button = screen.getByRole("button", { name: "Remove friend" });
    fireEvent.click(button, { detail: 0 });
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("keeps Learning Room class, search, and level controls labelled", async () => {
    render(
      <LearningRoom
        hero={{ id: "haal", name: "Haal", className: "Hunter", level: 12 }}
        classSlug="hunter"
        spell={undefined}
        onClassChange={() => undefined}
        onOpenSpell={() => undefined}
      />,
    );
    expect(screen.getByLabelText("Class")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText("Search abilities")).toBeEnabled());
    expect(screen.getByRole("group", { name: "Level view" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "At my level" })).toHaveAttribute("aria-pressed", "true");
  });
});
