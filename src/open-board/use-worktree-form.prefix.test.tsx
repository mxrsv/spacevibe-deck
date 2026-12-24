// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { act } from "preact/test-utils";
import { mount, settle } from "../ui/controls/preset-test-kit";
import { resetRepoConfigStoreForTests } from "../repo-config/repo-config-store";
import { useWorktreeForm, type UseWorktreeForm } from "./use-worktree-form";

const mocks = vi.hoisted(() => ({
  readRepoConfig: vi.fn(),
}));
vi.mock("../host/worktree-host", () => ({ addWorktree: vi.fn() }));
vi.mock("../host/repo-config-host", () => ({ readRepoConfig: mocks.readRepoConfig }));
vi.mock("../repo-config/repo-config-enabled", () => ({ repoConfigEnabled: () => true }));
vi.mock("../repo-config/worktree-setup", () => ({ runWorktreeSetup: vi.fn() }));

const config = (branchPrefix: string) => ({
  shared: null,
  local: null,
  effective: { setup: [], sharedFiles: [], branchPrefix },
  origin: {},
  errors: [],
});

function Probe({ out }: { out: { form?: UseWorktreeForm } }) {
  out.form = useWorktreeForm();
  return null;
}

afterEach(() => {
  resetRepoConfigStoreForTests();
  mocks.readRepoConfig.mockReset();
});

describe("create-worktree form branch prefix", () => {
  it("prefills the empty branch field with the repo's prefix after picking the repo", async () => {
    mocks.readRepoConfig.mockResolvedValue(config("kt/"));
    const out: { form?: UseWorktreeForm } = {};
    const view = await mount(<Probe out={out} />);
    await act(async () => out.form?.setRepo("/w/deck"));
    await settle();
    expect(out.form?.state.branch).toBe("kt/");
    expect(out.form?.state.destPath).toContain("/w/deck-worktrees/kt/");
    await view.unmount();
  });

  it("never overwrites a branch the user already typed", async () => {
    let load: (value: unknown) => void = () => {};
    mocks.readRepoConfig.mockReturnValue(new Promise((resolve) => (load = resolve)));
    const out: { form?: UseWorktreeForm } = {};
    const view = await mount(<Probe out={out} />);
    await act(async () => out.form?.setRepo("/w/deck"));
    await act(async () => out.form?.setBranch("mine"));
    await act(async () => load(config("kt/")));
    await settle();
    expect(out.form?.state.branch).toBe("mine");
    await view.unmount();
  });

  it("adds nothing for a repo without a prefix", async () => {
    mocks.readRepoConfig.mockResolvedValue(config(""));
    const out: { form?: UseWorktreeForm } = {};
    const view = await mount(<Probe out={out} />);
    await act(async () => out.form?.setRepo("/w/deck"));
    await settle();
    expect(out.form?.state.branch).toBe("");
    await view.unmount();
  });
});
