import type { StorybookConfig } from "@storybook/nextjs-vite";

const config: StorybookConfig = {
  // Every component owns its folder, so its stories sit beside it rather than in a
  // parallel tree that has to be kept in step by hand.
  stories: ["../components/**/*.stories.@(ts|tsx)"],
  addons: ["@storybook/addon-docs"],
  framework: {
    name: "@storybook/nextjs-vite",
    options: {},
  },
};

export default config;
