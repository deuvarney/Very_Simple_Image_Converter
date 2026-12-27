import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, waitFor } from "storybook/test";
import ErrorBoundary from "./ErrorBoundary";
import Features from "./Features";
import PageHeader from "./PageHeader";

const meta = { title: "Page/Sections" } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Header: Story = {
  render: () => <PageHeader />,
  play: async ({ canvasElement }) => {
    // The logo is decorative, so no accessibility scan would notice it missing
    const logo = canvasElement.querySelector("img")!;
    await waitFor(() => expect(logo.naturalWidth).toBeGreaterThan(0));
  },
};
export const FeatureList: Story = { render: () => <Features /> };

function Broken(): never {
  throw new Error("Thrown on purpose by this story");
}

export const Crashed: Story = {
  render: () => (
    <ErrorBoundary
      title="Something went wrong"
      description="Reload the page to start again."
      action="Reload"
    >
      <Broken />
    </ErrorBoundary>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("alert")).toHaveTextContent(
      "Something went wrong",
    );
  },
};
