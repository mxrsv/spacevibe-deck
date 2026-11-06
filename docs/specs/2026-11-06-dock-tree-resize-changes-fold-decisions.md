# Dock: resizable file tree, Changes fold-all, card path press (decision ledger)

Settled in a grilling on 2026-11-06. The owner answered "approve" to every recommended answer. Later specs, plans and build prompts cite these IDs (W20).

Code facts behind the decisions:
- The file tree pane is a fixed `w-65` (`src/ui/agent-dock/dock-file-body.tsx`).
- On a Changes card header, a press on the path calls `openFileInBackground` (a preview tab, the view does not change). A press elsewhere on the header folds the card. The `↗` button (`Open in File`) and the menu's Open call `openFile` and switch to the tab (`dock-changes-stack.tsx`).

| ID | Decision (quoted) | Requirement | Acceptance check |
|----|-------------------|-------------|------------------|
| L1 | "Thanh kéo mảnh nằm trong khe đỏ" between the editor and the file tree, on the file tab. Cursor `col-resize`, no line drawn at rest. | The gap between editor and tree is a drag handle that resizes the tree pane. | Drag the gap in the real app: the tree width follows the pointer. |
| L2 | "Kéo từ 180 đến 50% bề rộng body, mặc định 260. Nhớ độ rộng cho mọi file tab (một giá trị chung). Nhấp đúp về 260." | Clamp 180 to 50% of the body width. One shared remembered width, kept next to `dockTreePane`. Double press resets to 260. | Drag past both limits (clamped). Switch file tabs (same width). Double press (260). |
| L3 | "Thẻ diff ở stack Changes" is what "collapse tất cả" acts on; "Chỉ Collapse all, không có Expand all". | One `Collapse all` control folds every card in the Changes stack. No `Expand all`. | With N cards open, one press folds all N. |
| L4 | "Đặt ở hàng đầu của Changes, cạnh nút refresh/filter có sẵn. Icon hai mũi tên chụm lại từ `@hugeicons`. Tooltip `Collapse all`. Mờ đi khi mọi thẻ đã gấp." | Button in the Changes header row, hugeicons collapse icon, tooltip `Collapse all`, disabled when every card is folded. | Visible in the header, disabled at all-folded, tooltip text. |
| L5 | "Không thêm nút mở rộng. Trạng thái không nhớ riêng, dùng cơ chế fold hiện tại." | Reuse `toggleDockCardFold` state. No new persistence. | No new store. Reload gives the current fold behaviour. |
| L6 | "Bấm tên file trên header thẻ: unfold thẻ để xem diff, giống bấm khoảng trống. Mở file thật dành cho `↗` và menu." | A press on the card path unfolds or folds the card, like the rest of the header. The background preview tab (DOCK-6) is no longer opened by that press. `↗` and menu Open stay the only routes to the file. | Press the path on a folded card: the diff shows and no tab is added. `↗` still opens the file. |

## Out of scope
- The Changes list tree rows (`showCard` on press) stay as they are.
- File-tree "collapse all folders" (reading (b) of Q3) is not requested.

## Open for the spec
- DOCK-6 and its tests (`dock-changes-stack.test.tsx`) describe the preview-tab press; L6 changes that contract, so the spec must amend DOCK-6.
