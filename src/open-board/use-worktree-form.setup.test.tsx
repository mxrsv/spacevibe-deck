// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { act } from "preact/test-utils";
import { mount } from "../ui/controls/preset-test-kit";
import { useWorktreeForm, type UseWorktreeForm } from "./use-worktree-form";

const mocks = vi.hoisted(() => ({
  addWorktree: vi.fn(async () => ({ ok: true as const, path: "/wt/feat" })),
  runWorktreeSetup: vi.fn(() => new Promise<never>(() => {})),
}));
vi.mock("../host/worktree-host", () => ({ addWorktree: mocks.addWorktree }));
vi.mock("../repo-config/worktree-setup", () => ({ runWorktreeSetup: mocks.runWorktreeSetup }));

function Probe({ out }: { out: { form?: UseWorktreeForm } }) {
  out.form = useWorktreeForm();
  return null;
}

describe("create-worktree form and repo setup", () => {
  it("reports success before setup finishes and starts setup without waiting for it", async () => {
    const out: { form?: UseWorktreeForm } = {};
    const view = await mount(<Probe out={out} />);
    await act(async () => {
      out.form?.setRepo("/repo");
      out.form?.setBranch("feat");
    });
    const onSuccess = vi.fn();
    await act(async () => {
      await out.form?.submit(onSuccess);
    });
    expect(onSuccess).toHaveBeenCalledWith("/wt/feat");
    expect(mocks.runWorktreeSetup).toHaveBeenCalledWith({
      repoPath: "/repo",
      worktreePath: "/wt/feat",
      copyShared: true,
    });
    expect(out.form?.state.creating).toBe(false);
    await view.unmount();
  });
});
