import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import PrimaryNav from "./primary-nav";

const { usePathname } = vi.hoisted(() => ({ usePathname: vi.fn<() => string>() }));

vi.mock("next/navigation", () => ({ usePathname }));

beforeEach(() => {
  usePathname.mockReturnValue("/");
});

// Whether the links are *painted* is decided by Tailwind's `hidden`/`sm:flex`, which
// jsdom does not evaluate, so these cover the state the component itself owns and the
// e2e suite covers what the viewport decides.
describe("PrimaryNav", () => {
  it("renders every link inside the primary landmark", () => {
    render(<PrimaryNav />);

    const nav = screen.getByRole("navigation", { name: "Primary" });

    expect(nav).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "About" })).toHaveAttribute("href", "/about");
    expect(screen.getByRole("link", { name: "Settings" })).toHaveAttribute(
      "href",
      "/settings",
    );
  });

  it("starts closed and toggles the drawer when the hamburger is pressed", async () => {
    const user = userEvent.setup();

    render(<PrimaryNav />);

    const hamburger = screen.getByRole("button", { name: "Open menu" });

    expect(hamburger).toHaveAttribute("aria-expanded", "false");
    expect(hamburger).toHaveAttribute("aria-controls", "primary-nav-links");

    await user.click(hamburger);

    const opened = screen.getByRole("button", { name: "Close menu" });

    expect(opened).toHaveAttribute("aria-expanded", "true");

    await user.click(opened);

    expect(screen.getByRole("button", { name: "Open menu" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("marks the link for the current path as the current page", () => {
    usePathname.mockReturnValue("/about");

    render(<PrimaryNav />);

    expect(screen.getByRole("link", { name: "About" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Home" })).not.toHaveAttribute("aria-current");
  });
});
