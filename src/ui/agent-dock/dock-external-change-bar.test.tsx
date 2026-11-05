// @vitest-environment jsdom
import { render } from "preact";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ChangeAction } from "../../files/external-change";
import { DockExternalChangeBar } from "./dock-external-change-bar";

let host: HTMLDivElement | null = null;

afterEach(() => {
  if (host !== null) {
    render(null, host);
    host.remove();
    host = null;
  }
});

describe("the bar inside the agent dock", () => {
  function mountDock(prompt: ChangeAction["kind"] | null, onResolve = vi.fn()) {
    host = document.createElement("div");
    document.body.appendChild(host);
    render(
      <DockExternalChangeBar prompt={prompt} fileName="index.ts" onResolve={onResolve} />,
      host,
    );
    return { node: host, onResolve };
  }
  const labels = (node: HTMLElement): string[] =>
    [...node.querySelectorAll("button")].map((button) => button.textContent ?? "");

  it("says the file changed, with Reload and Keep mine, the lead answer last", () => {
    const { node, onResolve } = mountDock("prompt-changed");
    expect(node.textContent).toContain("index.ts changed on disk and you have unsaved changes.");
    expect(labels(node)).toEqual(["Reload", "Keep mine"]);
    node.querySelectorAll("button")[0].click();
    expect(onResolve).toHaveBeenLastCalledWith("reload");
    node.querySelectorAll("button")[1].click();
    expect(onResolve).toHaveBeenLastCalledWith("keep-mine");
  });

  it("says the file was deleted, with Close and Save again", () => {
    const { node, onResolve } = mountDock("prompt-deleted");
    expect(node.textContent).toContain(
      "index.ts was deleted on disk and you have unsaved changes.",
    );
    expect(labels(node)).toEqual(["Close", "Save again"]);
    node.querySelectorAll("button")[1].click();
    expect(onResolve).toHaveBeenLastCalledWith("save-again");
  });

  it("stays silent for every prompt the table handles without asking", () => {
    for (const prompt of ["none", "reload", "mark-gone", null] as const) {
      const { node } = mountDock(prompt);
      expect(node.querySelector('[role="status"]')).toBeNull();
      render(null, node);
    }
  });
});
