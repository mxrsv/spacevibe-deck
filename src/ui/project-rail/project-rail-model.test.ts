import { describe, expect, it } from "vitest";
import type { RailItem } from "../rail-view-model";
import { isWideGlyph, projectInitials, rowStatusLine } from "./project-rail-model";

describe("projectInitials", () => {
  it("reads two initials off a Latin name", () => {
    expect(projectInitials("spacevibe-deck")).toBe("SD");
    expect(projectInitials("api")).toBe("A");
    expect(projectInitials("---")).toBe("?");
  });

  it("gives a wide first grapheme the 24 box alone (RCP-4)", () => {
    expect(projectInitials("東京 app")).toBe("東");
    expect(projectInitials("🚀 launch")).toBe("🚀");
    expect(projectInitials("한국 site")).toBe("한");
    expect(isWideGlyph("東")).toBe(true);
    expect(isWideGlyph("🚀")).toBe(true);
    expect(isWideGlyph("SD")).toBe(false);
  });
});

/** An agent row with just the fields the status line reads. */
function agentRow(over: {
  status: RailItem["status"];
  title?: string;
  message?: string;
  sentence?: string;
  state?: string;
  detail?: string | null;
}): Pick<RailItem, "status" | "title" | "entry"> {
  return {
    status: over.status,
    title: over.title ?? "auth",
    entry: {
      kind: "agent",
      state: over.state ?? "asked",
      detail: over.detail ?? null,
      message: over.message ?? "",
      sentence: over.sentence ?? over.message ?? "Claude",
    } as unknown as RailItem["entry"],
  };
}

describe("rowStatusLine", () => {
  it("prints the agent's own words for a question, and for a failure", () => {
    expect(
      rowStatusLine(agentRow({ status: "needs-input", message: "Which radius should win?" })),
    ).toEqual({ tone: "need", text: "Which radius should win?" });
    expect(
      rowStatusLine(
        agentRow({ status: "failed", state: "failed", message: "Tests failed: 2 of 14" }),
      ),
    ).toEqual({ tone: "fail", text: "Tests failed: 2 of 14" });
  });

  it("falls back to the state word the rail already uses when the agent has said nothing", () => {
    expect(rowStatusLine(agentRow({ status: "needs-input" }))).toEqual({
      tone: "need",
      text: "Needs you",
    });
    expect(rowStatusLine(agentRow({ status: "needs-input", detail: "permission prompt" }))).toEqual(
      { tone: "need", text: "Permission prompt" },
    );
    expect(rowStatusLine(agentRow({ status: "failed", state: "failed" }))).toEqual({
      tone: "fail",
      text: "Failed",
    });
  });

  it("does not say it twice when the first line already prints the sentence", () => {
    const row = agentRow({
      status: "needs-input",
      title: "Which radius should win?",
      message: "Which radius should win?",
      detail: "input needed",
    });
    expect(rowStatusLine(row)).toEqual({ tone: "need", text: "Input needed" });
  });

  it("says Finished for a finished run nobody opened, whatever it last said", () => {
    expect(rowStatusLine(agentRow({ status: "unread", message: "Done. Merged the PR." }))).toEqual({
      tone: "done",
      text: "Finished",
    });
  });

  it("is absent for the branch-line states and for a shell", () => {
    for (const status of ["working", "idle", "done", "ended"] as const) {
      expect(rowStatusLine(agentRow({ status, message: "Running" }))).toBeNull();
    }
    expect(
      rowStatusLine({
        status: "idle",
        title: "zsh",
        entry: { kind: "shell" } as unknown as RailItem["entry"],
      }),
    ).toBeNull();
  });
});
