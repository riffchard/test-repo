import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import PrimaryNav from "./primary-nav";

const meta = {
  title: "Shell/PrimaryNav",
  component: PrimaryNav,
} satisfies Meta<typeof PrimaryNav>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

// The hamburger and its drawer only exist below `sm`.
export const Mobile: Story = {
  globals: { viewport: { value: "mobile1" } },
};
