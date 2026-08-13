import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import AppShell from "./app-shell";

const meta = {
  title: "Shell/AppShell",
  component: AppShell,
  parameters: { layout: "fullscreen" },
  args: {
    children: (
      <>
        <h1 className="text-2xl font-semibold">Home</h1>
        <p className="mt-3 text-muted">
          The application shell: a header, a primary navigation, and this content area.
        </p>
      </>
    ),
  },
} satisfies Meta<typeof AppShell>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

// Below `sm` the navigation collapses, so the shell is worth seeing at a phone width too.
export const Mobile: Story = {
  globals: { viewport: { value: "mobile1" } },
};
