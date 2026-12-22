import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { LearningRoom, type LearningHeroContext } from "@/components/eclipse/LearningRoom";

const haal: LearningHeroContext = {
  id: "haal",
  name: "Haal",
  className: "Hunter",
  level: 12,
};

function renderRoom(overrides: Partial<Parameters<typeof LearningRoom>[0]> = {}) {
  const onClassChange = vi.fn();
  const onOpenSpell = vi.fn();
  render(
    <LearningRoom
      hero={haal}
      classSlug="hunter"
      spell={undefined}
      onClassChange={onClassChange}
      onOpenSpell={onOpenSpell}
      {...overrides}
    />,
  );
  return { onClassChange, onOpenSpell };
}

describe("Learning Room view", { timeout: 20_000 }, () => {
  it("groups Mend Pet and limits ranks to the hero level", async () => {
    renderRoom();
    fireEvent.click(await screen.findByRole("button", { name: /Mend Pet/ }));
    expect(screen.getByText(/Heals your pet 20 health/)).toBeInTheDocument();
    expect(screen.queryByText(/Heals your pet 245 health/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "At my level" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("link", { name: /Rank 1/ })).toHaveAttribute(
      "href",
      "/app/learning?hero=haal&class=hunter&spell=136",
    );
  });

  it("shows every Mend Pet rank in All levels and finds an ability by search", async () => {
    renderRoom();
    fireEvent.click(await screen.findByRole("button", { name: "All levels" }));
    fireEvent.click(screen.getByRole("button", { name: /Mend Pet/ }));
    expect(screen.getByText(/Heals your pet 245 health/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Search abilities"), { target: { value: "lore" } });
    expect(screen.getByRole("button", { name: /Beast Lore/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Mend Pet/ })).not.toBeInTheDocument();
  });

  it("skips level filtering when the hero level is unknown", async () => {
    renderRoom({ hero: { ...haal, level: null } });
    await screen.findByRole("button", { name: /Mend Pet/ });
    expect(screen.queryByRole("button", { name: "At my level" })).not.toBeInTheDocument();
    expect(screen.getByText(/level is unknown/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Mend Pet/ }));
    expect(screen.getByText(/Heals your pet 245 health/)).toBeInTheDocument();
    expect(screen.getByText(/Level 60/)).toBeInTheDocument();
  });

  it("loads Paladin from the local corpus and still switches class", async () => {
    const { onClassChange } = renderRoom({
      classSlug: "paladin",
      hero: { ...haal, className: "Paladin", level: 60 },
    });
    expect(await screen.findByRole("button", { name: /Flash of Light/ })).toBeInTheDocument();
    expect(screen.queryByText(/No local spellbook/)).not.toBeInTheDocument();
    expect(screen.getByText(/Holy heals, Protection guards, and Retribution judges/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Class"), { target: { value: "warrior" } });
    expect(onClassChange).toHaveBeenCalledWith("warrior");
  });

  it("marks a talent ability separately from the spell text", async () => {
    renderRoom({ hero: { ...haal, level: 60 } });
    await screen.findByRole("button", { name: /Mend Pet/ });
    fireEvent.change(screen.getByLabelText("Search abilities"), { target: { value: "Bestial Wrath" } });
    const button = screen.getByRole("button", { name: /Bestial Wrath/ });
    expect(button).toHaveTextContent("Talent");
    fireEvent.click(button);
    expect(screen.getByText(/When to use \(local note\): unavailable/)).toBeInTheDocument();
    expect(screen.getByText(/Send your pet into a rage/)).toBeInTheDocument();
  });

  it("keeps a linked rank that is above the hero level", async () => {
    renderRoom({ spell: "13544" });
    expect(await screen.findByText(/above level 12/i)).toBeInTheDocument();
    expect(screen.getByText(/Heals your pet 245 health/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Rank 7/ })).toHaveAttribute("aria-current", "true");
  });
});
