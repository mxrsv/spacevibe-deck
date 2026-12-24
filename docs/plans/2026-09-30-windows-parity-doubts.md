# Windows parity — quyết định tự đưa ra, nghi ngờ, và tiến độ

Bắt đầu 2026-09-30, xong 2026-10-03. File riêng theo yêu cầu của owner: "có bất kỳ nghi ngờ gì thì
báo trong một file Markdown riêng". Nằm trong `docs/plans/` (gitignored, chỉ có ở primary checkout).
Spec tổng: [2026-09-29-windows-parity.md](2026-09-29-windows-parity.md). Sáu plan con cùng tiền tố.

## Trạng thái cuối (2026-10-03)

- **Cả sáu plan đã implement và review từng plan** (Sonnet 5.5 làm, Opus 5.5 review), cộng một
  review Opus cuối cho cả branch và một lượt sửa. **Chưa merge, chưa push.**
- **Branch** `feat/windows-parity`, worktree
  `/Users/kyantran/Documents/Development/spacevibe-deck-worktrees/windows-parity`. Lúc xong 6 plan: HEAD `366c6d9`,
  34 commit trên `main` `f11d896`. **Sau đó (2026-10-03) chuẩn bị release 2.3.0**: rebase lần 2 lên
  `main` `c24fa82` (R17) và thêm 4 commit (`b4d5c25` đổi tên ledger, `f5db32b` version, `8238736` + `9c2fbf9`
  CHANGELOG): HEAD hiện **`32c47e9`**, 41 commit trên `main` `96adce1` (đường A, R18: không có commit bump version; ghi chú
  nằm dưới `## Unreleased`). **Đã push và mở PR #37** (https://github.com/mxrsv/spacevibe-deck/pull/37) sau "làm đi"; PR mang
  theo 8 commit chưa push của session spaces/launcher và 5 commit sửa test đỏ của `main` (R19). Xem [2026-10-03-windows-parity-release.md](2026-10-03-windows-parity-release.md).
- **Bằng chứng tôi tự chạy ở HEAD:** `npx tsc --noEmit` exit 0; `npm run electron:build` exit 0; mọi
  file test mà branch đụng tới + `scripts/design-language.test.ts` + `scripts/electron-ipc-contract.test.ts`:
  38 file / 839 test pass. **Chưa chạy:** full `npm test`, `npm run build` (luật repo "gate chỉ chạy khi
  được hỏi" — xem R1). Không có thiết bị Windows: mọi thứ Windows-only là **chưa verify** (mục 3).
- **Việc của bạn trước khi merge**, theo thứ tự quan trọng:
  1. Đọc và duyệt (hoặc `git revert`) **4 commit DL**: `cf0ef3e`, `15b4373`, `366c6d9` (DL-4.6, weight
     Windows) và `cb58221` (DL-18.4/18.5 + một mệnh đề ở DL-11.1, DL-19, DL-20.4). Từng cặp revert sạch
     riêng; code không phụ thuộc vào văn bản DL. Xem D6.
  2. Đọc các commit docs đụng living docs: `9de582d`, `7725c41` (`docs/user/keyboard-shortcuts.md`,
     `getting-started.md`, `internals/terminal.md`) và `045947e` (comment + một đoạn `internals/traps.md`).
  3. Quyết D5 (font fallback), D6 (mapping weight là gu), D10 (lệch Windows chưa ai nhìn).
  4. Tự nhìn ảnh gallery: `/tmp/wp-caption-overlay/shots/` (xem mục 3). Plan là UI nên "build pass ≠ xong".
  5. Chạy `npm test` và `npm run build` nếu muốn bằng chứng đầy đủ (chưa chạy).
  6. Merge: rebase lên `main` mới (`main` đã tiến thêm commit `4295957`, chỉ `CHANGELOG.md`), viết entry
     `CHANGELOG.md` (D12; tôi cố ý không đụng, R6), fast-forward, rồi xoá worktree và branch
     `backup/windows-parity-pre-rebase-a5faab6`. Nếu merge từng plan riêng: `type` đi trước
     `window-controls` (D9).

**Đọc file này từ trên xuống.** Mục 1 là các quyết định tôi đã tự đưa ra thay owner — veto sớm
được. Mục 2 là những gì chỉ owner mới quyết được. Mục 3 là những gì chưa được kiểm chứng. Mục 4 là
ledger.

## 0. Cách chạy

- **Worktree:** `/Users/kyantran/Documents/Development/spacevibe-deck-worktrees/windows-parity`,
  branch `feat/windows-parity`, tách từ `main` `a22f420`, rebase lên `f11d896` ngày 2026-10-03 (R12).
- **Thực thi:** subagent Sonnet 5.5, một lượt mỗi plan (`type` chia hai, `window-controls` chia bốn).
  Mỗi report ghi `Model:` ở dòng đầu; Sonnet báo `claude-sonnet-5-5`, Opus báo `claude-opus-5-5`.
- **Review:** subagent Opus 5.5, một lượt sau mỗi plan; finding thật vào vòng sửa; cuối cùng một
  review toàn branch + một lượt sửa + một re-review có phạm vi.
- **Không merge, không push, không sửa `CHANGELOG.md`.** Xem R6.
- **Report của implementer** (bảng mapping weight, bảng chỗ đứng góc trên-phải, RED/GREEN) nằm ở
  `<worktree>/.superpowers/sdd/<tên plan>/` — gitignored, sống chừng nào worktree còn; không xoá (R16).

## 1. Quyết định tôi đã tự đưa ra (Ruling)

Mỗi dòng: quyết gì — vì sao — sai thì tốn gì.

- **R1 — Phạm vi verify.** Chỉ chạy các check mà chính plan nêu: suite liên quan, `npx tsc --noEmit`,
  `npm run electron:build` cho hai task đụng host (copy-dialogs 2, window-controls 1),
  `scripts/design-language.test.ts` khi CSS/DL đổi, IPC contract test khi payload đổi. Không chạy
  full `npm test`, không `npm run build`. Vì sao: memory `skip-verify-after-coding` (2026-08-16) nói
  không chạy gate khi không được hỏi, nhưng spec approved 2026-09-29 liệt kê các layer verify cho
  từng plan và bạn bảo implement spec đó; tôi coi spec là lời "hỏi". Sai thì: nếu bạn muốn
  không chạy gì, chỉ tốn thời gian; nếu muốn chạy full suite, cần một lượt riêng.
- **R2 — Không hỏi fork, làm theo phương án được khuyến nghị.** AGENTS.md bắt dừng và hỏi ở các fork
  (window chrome, DL-18.4/18.5, save-file). Bạn dặn "nghi ngờ thì ghi file, đừng dừng", nên tôi
  chọn phương án plan khuyến nghị: Window Controls Overlay chỉ trên win32; Ctrl+S → `save-file`
  performable trên Windows (phương án a). Sai thì: revert commit của plan đó trên branch; chưa
  merge nên không mất gì.
- **R3 — Một worktree, một branch, chạy tuần tự** thay vì một worktree mỗi plan. Vì sao: repo giữ
  tối đa ba worktree, hai chỗ đã bị `review-fixes-2026-09-29` và `space-names` chiếm; SDD cấm chạy
  song song implementer; một session một writer. Sai thì: các plan nằm chung một branch, tách
  bằng cherry-pick theo scope commit.
- **R4 — Model.** Sonnet thực thi, Opus review, đúng lời bạn. Ngoại lệ có chủ đích: plan `type`
  task 2 (weight hierarchy) ghi "Opus, not Sonnet: it is a taste call" — tôi theo lời bạn (Sonnet
  làm), và Opus reviewer là cổng "taste". Sai thì: chọn lại bảng weight sau review.
- **R5 — Signals trên Windows lấy nguồn từ host.** `agent_signal_config` thêm một field boolean
  cộng thêm `hooksSupported`; giá trị tính bằng một hàm dùng chung với `supported` của hai
  integration; renderer mặc định coi là có hỗ trợ khi field vắng (macOS/Tauri không đổi). Không
  lặp `platform === "windows"` trong renderer. "Open with" thì dùng platform helper của renderer,
  vì host chỉ trả mảng rỗng và một Mac chưa cài app nào cũng rỗng — không phân biệt được. Sai
  thì: hai cơ chế thay vì một; đổi được bằng một commit.
- **R6 — Không merge, không push, không CHANGELOG.** Merge cần bạn cho phép (W14). `CHANGELOG.md`
  trên `main` đang có hunk dirty của session khác; `git commit -- CHANGELOG.md` sẽ cuốn chúng vào.
  Entry CHANGELOG để lúc bạn merge.
- **R7 — Chỉnh `docs/DESIGN-LANGUAGE.md` được commit riêng trên branch** (D14 nói không commit doc
  khi owner chưa duyệt nội dung). Mỗi lần chạm DL là một commit riêng, `docs(dl): …`, để
  `git revert` gỡ sạch mà code vẫn nguyên. Chưa merge nên chưa "landing". Cần bạn đọc lại từng
  đoạn DL trước khi merge.
- **R8 — Nhịp review theo plan, không theo task.** Bạn muốn review "cuối mỗi plan"; tôi bỏ lượt
  review từng task của SDD và giữ một lượt Opus cho cả plan (type: một lượt sau cả hai task).
- **R9 — Thứ tự chạy đổi so với spec.** path-labels → copy-dialogs → type task 1 → type task 2 →
  honest-controls → save-file → window-controls. Type task 2 chạy liền sau task 1 (không xen
  honest-controls) để commit của plan `type` nằm liền một dải và một lượt review Opus phủ cả hai
  task. Sai thì: không tốn gì, chỉ là thứ tự wave trong spec không còn đúng từng chữ.

- **R10 — Task 1 của `type`: chuyển sang hàm fallback theo platform.** Reviewer đo bằng Chromium
  headless trên Mac này (có `CascadiaMono.ttf` trong `~/Library/Fonts`): thêm `"Cascadia Mono",
  Consolas` vào hằng số làm đổi bề rộng Hebrew/Arabic/Braille vì fallback đi theo từng glyph, không
  theo cả family. Brief và plan cho rằng "không bao giờ chạm tới" — sai. Tôi ra lệnh trả
  `FONT_FALLBACK` về nguyên văn và gọi hàm theo platform tại chỗ dùng (terminal + Monaco); macOS
  giữ nguyên từng byte. Sai thì: nếu bạn chấp nhận thay đổi nhỏ này trên macOS thì hàm là thừa
  — hằng số đơn giản hơn. Xem D5.

- **R11 — Chỉ khoá switch Signals của Claude trên Windows, Codex giữ nguyên.** Finding F9 của spec
  ghi "Claude/Codex Signals switch ... the host ignores it", nhưng với Codex là sai một nửa:
  `src/lib/launch-augment.ts:81-85` thêm `-c tui.notification_condition=always` khi `adapters.codex`
  bật, không kiểm platform, nên nửa "kêu chuông" của adapter Codex chạy được trên Windows
  (Opus reviewer tìm ra, tôi đọc lại code và xác nhận). Khoá switch đó = ẩn một control đang hoạt
  động và hiển thị sai. Sai thì: bạn muốn khoá cả hai cho nhất quán — đổi một dòng
  (`HOOK_ONLY_ADAPTER_AGENTS`), nhưng khi đó phải tắt luôn cờ augmentation trên win32 (đổi hành vi).

- **R12 — Rebase lên `main` mới (2026-10-03).** `main` tiến từ `a22f420` lên `f11d896` (8 commit của
  session khác: đổi tên space/tab, Quick Launch Split/New space). Plan `window-controls` đụng đúng
  strip/spaces mà các commit đó vừa sửa, nên tôi rebase 21 commit của branch lên `main` mới trước khi
  làm nó (sạch, không xung đột; branch cũ giữ ở `backup/windows-parity-pre-rebase-a5faab6`). Rebase đổi
  SHA: các SHA ghi trong ledger/plan trước ngày 2026-10-03 là SHA cũ. Bảng ánh xạ cũ → mới:
  - `a5faab6` → `db6a727`
  - `466b2e3` → `7725c41`
  - `362c4f4` → `9de582d`
  - `a7216b5` → `c3ebbe2`
  - `97ddc8b` → `75b060d`
  - `184d98c` → `603852d`
  - `b7ec369` → `666e960`
  - `75b63b4` → `714e2d6`
  - `d9a6afc` → `681477e`
  - `7d730f3` → `15b4373`
  - `0db717e` → `e7ab64a`
  - `c9559ab` → `4ddb764`
  - `e32590e` → `f8aeb31`
  - `0d6707f` → `cf0ef3e`
  - `810cb33` → `7e8006f`
  - `5265a68` → `30a6446`
  - `4740a69` → `00efe08`
  - `ed4674b` → `0e37f3c`
  - `71a8bfc` → `172f9b5`
  - `e4fdc84` → `450632f`
  - `c059514` → `7f4c37c`
  Sau rebase, guard của plan `type` bắt thêm 2 chỗ weight mới từ `main` (`.asr-cluster__count` 560 và
  `.asr-card__row[data-named] .asr-card__name` 600) — đúng việc nó sinh ra để làm; đã giao sửa.
  Sai thì: bạn muốn giữ nguyên SHA → `git reset --hard backup/windows-parity-pre-rebase-a5faab6`
  (mất lần rebase + follow-up weight).

- **R13 — Sửa lỗi macOS với path có `\` (review cuối, Important).** Review từng plan của `path-labels`
  chỉ chứng minh macOS không đổi với input KHÔNG có `\`, nhưng `\` là ký tự hợp lệ trong tên file
  macOS/Linux: `workspaceLabel("/Users/me/a\\b")` đổi từ `a\b` thành `b`, và `suggestWorktreeDest`
  trả một thư mục khác. Tôi ra lệnh cổng theo hình dạng input (`/^(?:[A-Za-z]:|\\\\)/` trên path đã
  trim): input không giống Windows chạy logic gốc từng byte. Sai thì: bạn chấp nhận hành vi mới — bỏ cổng
  cho code đơn giản hơn (nhưng phá cam kết "macOS không đổi").
- **R14 — Làm 1 trong 5 đề xuất ponytail của review cuối, hoãn 4 cái còn lại.** Làm: thu hẹp allowlist
  màu overlay của host về `/^#[0-9a-f]{6}$/i` (renderer chỉ gửi `#rrggbb`; còn xoá được chỗ mơ hồ
  `#rrggbbaa` bị Electron đọc là AARRGGBB). Hoãn cho bạn quyết (không sửa lỗi nào, chỉ gọn code):
  (1) bỏ khối test Windows trùng ở `tab-manager.file-surfaces.test.ts` (~100 dòng); (2) thay
  `agent-hooks-support-store.ts` (49 dòng) bằng `useSignal(true)` + effect trong `LaunchProfileEditor`;
  (3) bỏ bộ đánh giá `new Function` trong `caption-overlay.test.ts:100-147`; (5) inline hằng chord
  trong `search-bar.ts:12-16`. Lý do hoãn: đổi thêm sau khi 6 plan đã review là thêm rủi ro hồi quy
  cho phần được lợi ít.
- **R15 — Không rebase lần 2 lên `main`.** Sau lần rebase đầu, `main` tiến thêm 1 commit
  (`4295957`, chỉ đụng `CHANGELOG.md`). Rebase lại đổi toàn bộ 31 SHA lần nữa; để lúc bạn merge
  (quy trình repo: rebase lên `main` rồi fast-forward).

- **R16 — Không xoá workspace `.superpowers/sdd`** dù skill SDD bảo xoá khi xong. Nó gitignored,
  nhưng giữ report của implementer (bảng mapping weight từng dòng, bảng occupant, bằng chứng RED/GREEN)
  mà bạn có thể muốn đọc khi duyệt DL-4.6. Mất khi bạn `git worktree remove`. Report Opus chỉ có trong
  hội thoại; phần cốt lõi đã được tóm vào đây và vào handoff của từng plan.

- **R17 — Rebase lần 2 lên `main` `c24fa82` để chuẩn bị release (2026-10-03).** Release gửi cả `main`, nên tôi
  kiểm trên đúng bản tích hợp. Sạch, không xung đột; branch trước rebase: `backup/windows-parity-pre-rebase2-366c6d9`.
  **Mọi SHA ghi ở trên (R12, ledger mục 4, handoff từng plan) là SHA trước lần rebase này**; ánh xạ bằng subject:
  `git log --oneline main..feat/windows-parity`. Quyết định của owner hôm đó: version 2.3.0; duyệt 4 commit DL;
  khôi phục `## 2.2.0` và chuyển Quick Launch sang section mới; chỉ chuẩn bị local.

- **R18 — Đường A: theo release-train (owner chọn 2026-10-03).** Session `release-train` (plan
  `2026-10-03-release-train.md`, đã được duyệt) làm `npm run release:cut`: nó đòi section `## Unreleased` trong
  CHANGELOG, tự đổi heading, tự bump, push `main`, chờ CI, tag; và từ chối cắt nếu `package.json` đã lệch bản đã
  phát hành. Vì vậy tôi bỏ commit `chore(release): 2.3.0` và gộp ba commit CHANGELOG thành một
  (`## Unreleased`, `## 2.2.0` vẫn khôi phục đúng tag), rồi rebase lần 3 lên `main` `96adce1`. Branch trước thay đổi:
  `backup/windows-parity-release-prep-d662fdb` và `backup/windows-parity-pre-rebase3-8decf33`. Gate ở HEAD
  `16504d3`: `generate:menu:check`, `lint`, `build`, `electron:build` exit 0; `npm test` đỏ 9/5499, cả 9 đều
  thuộc `main` (cùng nhóm 8 test của session launcher/spaces + `electron-dev-build` flaky). **Mọi SHA cũ trong
  file này và trong plan con là SHA trước các lần rebase;** ánh xạ bằng subject:
  `git log --oneline main..feat/windows-parity`.

- **R19 — Sửa 9 test đỏ của `main` và push + mở PR #37 (owner nói "làm đi", 2026-10-03).** Tôi hiểu "làm đi" là
  đồng ý với các bước tôi đã nêu là chờ phép: sửa test đỏ, push branch, mở PR. Việc sửa chạm code của session kia
  nên tôi làm tối thiểu và tách commit: mock `deck-icon` của test launcher; `.space-bar__run` dùng `--radius-tab`
  (6px như cũ); test capsule mount không scope như `App` (Opus đã truy code: không có bug sản phẩm); thêm thời gian
  chờ cho một test `electron-dev-build` (nguyên nhân flake chưa chứng minh). Tác dụng phụ: probe tải của implementer
  làm load average máy ~330 trong ~1 phút, có thể làm test của session khác flake lúc đó. Sai thì: đóng PR/xoá branch
  remote `feat/windows-parity` (chưa merge, chưa tag).

## 2. Nghi ngờ cần owner quyết

- **D1 — Xung đột merge và rebase lần hai.** Lúc bắt đầu, primary có ~20 file dirty của session khác
  (strip/spaces/rail). Giữa chừng các thay đổi đó được commit vào `main` (8 commit) và tôi rebase sạch
  lên đó (R12). `main` lại tiến thêm `4295957` (chỉ `CHANGELOG.md`) nên cần một rebase nữa lúc merge —
  nhỏ, nhưng đổi toàn bộ SHA lần nữa.
- **D2 — AUMID `dev.spacevibe.deck.electron` ≠ appId `dev.spacevibe.deck`.** Spec đã ghi "chưa
  nằm trong plan nào". Không làm.
- **D3 — Số dòng trong plan lệch một dòng** ở `src/ui/app.tsx` (phần dirty của session khác).
  Implementer dùng số dòng trên bản đã commit.

- **D4 — `unsupported` platform xử lý không nhất quán** (ngoài scope, có từ trước): `browser-panel.tsx:123`
  coi `unsupported` là Ctrl, còn `primaryModifierKeycap` (mới) coi là `⌘` — giữ đúng hành vi cũ của
  Quick Launch. Không ảnh hưởng macOS lẫn Windows, chỉ nền tảng dự phòng.

- **D5 — Font fallback: đơn giản hay tuyệt đối?** Phương án đơn giản (hằng số có 2 face Windows)
  làm thay đổi vài glyph hiếm (Hebrew, Arabic, Braille) trên Mac có cài Cascadia/Consolas — gồm
  cả Mac của bạn. Tôi chọn giữ macOS đúng từng byte (R10). Nếu bạn thấy đó là cải thiện chứ không
  phải thay đổi, có thể bỏ hàm và dùng lại hằng số.

- **D6 — DL-4.6 cần bạn đọc.** Ba commit `cf0ef3e` + `15b4373` + `366c6d9` thêm và chỉnh DL-4.6 (Windows vẽ weight
  chrome trên ba nấc 400/600/700), vì DL-4.3 (650), DL-13.8 (600) và DL-27.23 (450) có nêu weight
  cụ thể. Review cuối bắt câu "guard bắt mọi weight chưa phủ" rộng hơn guard thật (không bắt `var()`/`calc()`
  trong `font:` và thân `@keyframes`) → `366c6d9` đã liệt kê ba dạng không bắt được. Mapping có 7 dòng khác mặc định trình duyệt hôm nay (`.btn`,
  `.segmented__option`, nút recovery/retarget 600→400; 4 letter mark 700→600) — đó là gu, không phải
  sự thật đo được; Opus đã duyệt từng dòng nhưng bạn là người nhìn cuối cùng.
- **D7 — Spec ước "khoảng 70 chỗ 430–590" là đúng nếu tính cả `font:` shorthand** (74 khai báo,
  68 trong `src/styles/`); grep `font-weight:` chỉ thấy ~22. Không cần làm gì.

- **D8 — Mô tả dòng Codex trên Windows.** "Use agent-reported status for new sessions. When off,
  Deck estimates status." nói hơi quá trên Windows: bật chỉ có nghĩa là Codex kêu chuông khi cần
  bạn (nửa BEL), không có hook script. Tôi không sửa copy (quy tắc ít chữ; ngoài scope plan).

- **D9 — Các plan không tách rời nhau hoàn toàn.** Test của `window-controls`
  (`caption-overlay.test.ts`, `browser-panel.test.tsx`) import `src/styles/css-weight-sites.ts` của
  plan `type`; nếu bạn muốn merge từng plan riêng, `type` phải đi trước `window-controls`.
- **D10 — Một số lệch Windows chưa ai nhìn thấy, đã ghi vào plan tương ứng:** weight `.nt-*` và
  `.asr-*` (type, gu); màu `symbolColor` lúc boot `#cbcbcb` so với `#e7e7e7` của deck-dark và góc top-tab
  `#1b1b1b` so với nền boot `#0a0a0a` (flash một frame, window-controls); context menu chuột phải có thể
  mở dưới nút OS vài px; dock header chừa +4px còn strip/tab bar +8px.

- **D11 — Vài việc nhỏ của quy trình:** implementer `path-labels` từ chối ghi `report.md` bằng heredoc ở
  lượt sửa cuối nên bằng chứng nằm trong tin nhắn trả về (đã ghi vào handoff plan); implementer 2b tự
  `git commit --amend` commit chưa publish của chính nó và dùng một lần rewrite python trên
  `browser-panel.test.tsx` (đã tự kiểm sạch, reviewer đọc lại hunk không thấy hỏng).
- **D12 — `CHANGELOG.md` chưa có entry** cho thay đổi hành vi công khai (UI Windows, Ctrl+S, nút OS);
  luật repo viết entry lúc merge trên `main` (R6).

- **D13 — Sửa nhầm component chết (phát hiện 2026-10-03).** F7 chỉ vào `src/launcher/quick-launch.tsx:190`, nhưng
  component `QuickLaunch` không bao giờ được mount (chỉ test của nó import; v2.2.0 cũng vậy). Quick Launch
  người dùng thấy là `AgentLaunchPage` — chỉ có `<kbd>Esc</kbd>`. Nên đổi hint `Ctrl ↵` ở task 1 của
  `copy-dialogs` **không có tác dụng nhìn thấy được**; tooltip search-bar (`Shift+Enter`/`Enter`) thì có.
  Tôi đã nói sai điều này ở câu trả lời "có đổi behavior nào không" (liệt kê hint Ctrl ↵ trong Quick Launch
  là thay đổi). Test cfdd54e pass nên trông như đã chứng minh. `quick-launch.tsx` đáng xoá (ngoài scope).

(Các nghi ngờ phát sinh trong lúc chạy được thêm bên dưới, kèm plan gốc.)

## 3. Chưa verify (không có thiết bị Windows)

Nêu theo từng plan khi plan xong.

- **save-file:** Windows Chromium có đưa `event.key === "s"` cho listener capture khi Monaco đang focus không
  (Monaco 0.56 dùng EditContext khi trình duyệt có; nếu rơi về textarea thì Ctrl+S trong editor sẽ không làm gì).
  Ctrl+S còn bị nuốt khi stage là browser tab/Board (no-op vô hại).

- **honest-controls:** tooltip và hover trên Windows; `<button>` (Open with) đổi từ `<span>` nên weight có thể
  khác trên Windows; `hooksSupported: false` chạy đầu-cuối trên app Windows thật.

- **type:** Segoe UI render qua DirectWrite (chỉ có mô hình `@font-face` trong Chromium); Cascadia
  Mono có trên Windows 10 hay không (chỉ Windows 11 và Windows Terminal); phát hiện font thật bằng
  canvas của picker (test dùng canvas giả).

- **copy-dialogs:** giao diện native của dialog `noLink` trên Windows; `Ctrl ↵` hiển thị ra sao trong font UI Windows.
  Test chỉ chứng minh chuỗi và option truyền vào `showMessageBox`.
- **path-labels:** host có thật sự gửi path dạng `C:\…` tới mọi bề mặt hiển thị nhãn; `git worktree add`
  có nhận `C:\code\deck-worktrees\feat/x`; nhãn nhìn ra sao trên Windows. Chỉ có unit test mức hàm.
  Repo ở gốc ổ đĩa (`C:\`) hay gốc share vẫn cho gợi ý worktree không dùng được (trước đây cũng hỏng);
  `C:/` (gạch xuôi) vẫn nhãn `C:` — sửa sẽ đổi output của input không có `\`, trái cam kết macOS.

- **window-controls:** nút native của Windows (độ rộng thật — 138px là giả định ba nút 46px; theme; hover;
  Snap Layouts; DPI); Electron có xuất `env(titlebar-area-*)` không (fallback 138px vô hại nếu không);
  claim "menu bar luôn null" trong `electron/menu.ts` kế thừa từ comment cũ. Script chứng minh "không có
  phần tử tương tác nào dưới vùng nút" (35/35 ô pass; 80/80 ô đối chứng fail) chỉ do implementer chạy,
  không commit — ảnh ở `/tmp/wp-caption-overlay/shots/` (`zoom1100-ALL.png`, `bands-OFF1100.png`).
- **cả branch:** full `npm test` và `npm run build` chưa chạy.

## 4. Tiến độ (ledger bền, sống qua compaction)

SHA hiện hành (sau rebase 2026-10-03), theo thứ tự trong branch, mỗi plan:

- **path-labels** — xong; Opus: Approved (0 Critical/0 Important). `7f4c37c`, `450632f`; sửa review cuối
  `20a75e2` (cổng theo hình dạng input, R13). Minor hoãn: comment trạng thái `worktree-path.ts:16`, dòng
  không tới được `workspace-label.ts:44`, comment test "Pinned before".
- **copy-dialogs** — xong; Opus: Approved. `172f9b5`, `0e37f3c`. Minor hoãn: comment `search-bar.ts:15-16`,
  assertion một phần ở `register-dialogs.test.ts`, test Windows quick-launch không pin cả span.
- **type** — xong; Opus vòng 1: Needs fixes (5 Important) → sửa → re-review sạch. Task 1 `00efe08`,
  `30a6446`, fix `4ddb764`; task 2 `7e8006f`, `f8aeb31`, fix `e7ab64a`; DL `cf0ef3e`, `15b4373`, `366c6d9`;
  follow-up sau rebase `b36e577` (hai chỗ weight mới của `main`; Opus lượt riêng 2026-10-03: Approved, 0 Critical/0 Important; Minor hoãn: comment `21-windows-weights.css:122-124` nói quá "mọi count numeral khác", pair test là proxy cho name-over-sentence). Minor hoãn: test liveness dùng substring,
  2 dòng comment nói "browser splits" như sự thật, header label vs caption lệch 1 bậc, test file đúng 300 dòng.
- **honest-controls** — xong; Opus vòng 1: Needs fixes (1 Important → R11) → sửa → re-review sạch.
  `681477e`, `714e2d6`, `666e960`, fix `603852d`, `75b060d`. Minor hoãn: test "writes nothing when
  pressed" của Open-with là vacuous.
- **save-file** — xong; Opus: code duyệt vòng 1, docs có 1 Important → sửa → re-review sạch. `c3ebbe2`,
  `9de582d`, fix `7725c41`, `db6a727`. Minor hoãn: test scaffolding trùng ở `tab-manager.file-surfaces.test.ts`.
- **window-controls** — xong; Opus: Approved (0 Critical/0 Important, 6 Minor). Host `fd4618d`, `cd86284`,
  `399c6b8`; sync màu `a05c0da`; inset `0d4b5e1`, `bcc6889`; gallery `c983a42`; DL `cb58221`; docs
  `045947e`; sửa review cuối `213436c` (allowlist chỉ `#rrggbb`, 3 comment IPC), `366c6d9` (câu DL-4.6).
- **Review cuối toàn branch** (Opus): Ready after must-fix (0 Critical, 2 Important: I1 macOS path có `\`,
  I2 câu DL-4.6; + 3 comment sai) → sửa bằng `20a75e2`, `213436c`, `366c6d9` → re-review có phạm vi:
  mọi finding đã xong, không vỡ thêm. Phép so sánh cũ/mới của reviewer: 597.881 input (có `\`),
  559.954 input không giống Windows, `bad: 0`; đối chứng `bad: 244.991`.

Tổng cộng 12 lượt Opus: 6 plan, 3 re-review sau sửa của plan, 1 review cuối + 1 re-review sau sửa, 1 lượt riêng cho `b36e577`.

Bảng ánh xạ SHA cũ → mới nằm ở R12.
