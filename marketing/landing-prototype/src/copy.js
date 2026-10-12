export const messages = {
  en: {
    navProduct: "Deck",
    navChangelog: "Changelog",
    navDiscord: "Discord",
    navGithub: "GitHub",
    releaseLabel: "Deck 2.6.0",
    agentStripTail: "or any binary on your $PATH",
    headlineLead: "Run the grid.",
    headlineTail: "Keep every agent in sight.",
    subhead:
      "SpaceVibe Deck is a desktop terminal built to launch, watch, and steer AI coding agents in parallel.",
    seeFeatures: "See how it works",
    installMac: "Install for macOS",
    installWin: "Install for Windows",
    secondaryCta: "View on GitHub",
    downloadCountUnit: "downloads",
    changelogBack: "Back to Deck",
    changelogTitle: "Changelog",
    changelogIntro:
      "Every published Deck build, newest first — stable releases and engineering previews in one record.",
    changelogLoading: "Loading published releases…",
    changelogEmpty: "No published releases yet.",
    changelogError: "Could not load releases.",
    changelogRetry: "Try again",
    changelogPreview: "Preview",
    changelogNoNotes: "No release notes were published.",
    changelogViewRelease: "View release",
    localeLabel: "Language",
    navFeedback: "Feedback",
    heroFeedbackBoard: "Feedback board",
    feedbackTitle: "Feedback",
    feedbackIntro:
      "Hit a bug, or wish Deck did something new? Tell us. Your feedback appears on the board and move along as we work on them.",
    feedbackTitleHint: "At least 3 characters",
    feedbackSentBody:
      "Your feedback and screenshots are now public on the board. Thank you for helping improve Deck.",
    feedbackSendAnother: "Send another",
    feedbackEmptyPending: "Nothing waiting right now.",
    feedbackEmptyReview: "Nothing in progress yet.",
    feedbackEmptyDone: "Finished requests land here.",
    feedbackFormTitle: "Send feedback",
    feedbackCategoryLabel: "Type",
    feedbackCategoryBug: "Bug",
    feedbackCategoryIdea: "Idea",
    feedbackCategoryOther: "Other",
    feedbackTitleLabel: "Title",
    feedbackTitlePlaceholder: "One line that sums it up",
    feedbackBodyLabel: "Details",
    feedbackBodyPlaceholder: "What happened, what you expected, your OS and Deck version…",
    feedbackSubmit: "Send feedback",
    feedbackSending: "Sending…",
    feedbackSent: "Thank you — it is in!",
    feedbackErrorInvalid:
      "Check the title (3–120 characters), details (up to 2,000), and images (up to 3, 5 MB each).",
    feedbackErrorAuth: "Sign in with Google again. Your draft has been kept.",
    feedbackErrorConflict:
      "This draft was already received with different details. Copy your edits before starting another report.",
    feedbackErrorRate: "Too many submissions right now. Try again in a minute.",
    feedbackErrorServer: "Could not send your feedback. Try again later.",
    feedbackNotice:
      "No sign-in needed. Your title, details and screenshots become public when you send. Keep personal information out of your report.",
    feedbackBoardTitle: "Board",
    feedbackColumnPending: "Pending",
    feedbackColumnReview: "In progress",
    feedbackColumnDone: "Done",
    feedbackLoading: "Loading the board…",
    feedbackError: "Could not load the board.",
    feedbackClosedNotice:
      "Sending opens soon. Whatever you write here is kept on this device, so it will be waiting for you.",
    feedbackSubmitClosed: "Sending opens soon",
    feedbackDraftSaved: "Draft saved on this device",
    feedbackDraftRefused: "This browser will not keep a draft. Copy your text before you leave.",
    feedbackBoardSoon: "The board appears once sending opens.",
    demoLoopTitle: "See it in ten seconds.",
    demoLoopAlt:
      "Silent looping demo of Deck: the rail marks one of three agents as needing you, ⌘⇧A jumps to its pane, and ⌘E expands it.",
    panelRestoreTitle: "Close it. Reopen it. Nothing lost the thread.",
    panelRestoreBody:
      "Deck brings back every tab and pane, then types each agent's own resume command — claude --resume, codex resume, opencode -s. The conversation carries on from where it stopped.",
    panelRailTitle: "Read the room without opening a single pane.",
    panelRailBody:
      "Every checkout is a card. Open one and each agent's row carries the last thing it actually said, read straight from its own session log; close it and the agents fold into one strip. The marks say the rest — red failed, yellow waiting on you, three moving bars while it works, quiet gray once it is done, a square once it has ended. Claude Code, Codex and OpenCode today.",
    panelBoardTitle: "Every agent on one board.",
    panelBoardBody:
      "⌘⇧O opens the Agent Board: one card per running agent, across every project and worktree in the window — its state, the last thing it said, how long it has been up. The loudest cards come first, and pressing one takes you straight to that agent's pane.",
    panelWorktreeTitle: "Open an agent straight into a branch.",
    panelWorktreeBody:
      "⌘T opens New Agent for the checkout you are working in. The worktree and its branch are named at the top, your agents are listed with the command each will type, and Open another project… closes the list. Every card in the rail keeps the same list behind its +.",
    panelSurfacesTitle: "The terminal is not the only thing on the stage.",
    panelSurfacesBody:
      "A file tree, an editor, a browser and a token-usage dashboard share the tab strip with your panes. ⌘⇧B opens the explorer, its first row naming the folder it is rooted at; Markdown opens rendered and ⌘⇧V flips it to source; ⌘S saves, ⌘W closes whatever is in front.",
    panelUsageTitle: "What the agents cost, read off your own disk.",
    panelUsageBody:
      "⌘⇧U opens Token usage. It reads the session files Claude Code and Codex already write in ~/.claude and ~/.codex — today, 7 days, 30 days, or all of it, estimated at API prices. No account, no upload.",
    panelCatalogTitle: "Every agent Deck knows, and the command it will type.",
    panelCatalogBody:
      "Settings → Agents splits the list in two: Installed, counted off your $PATH, and Available to install. Every row prints the command it ships with — claude --dangerously-skip-permissions, opencode bare — and Enabled/Disabled is what takes one out of the ⌘T list.",
    downloadMac: "Download for macOS",
    downloadWin: "Download for Windows",
    comingSoon: "coming soon",
    newBadge: "New",
    winPreviewTag: "preview",
    winUnsignedNote:
      "Unsigned build — Windows will show a SmartScreen warning. Choose More info → Run anyway.",
    finaleTitle: "Your shell, intact.",
    proofPtyTitle: "Real PTY, real shell",
    proofPtyBody:
      "Every pane runs your own shell and loads your login files — PATH, aliases, and dotfiles just work.",
    proofOpenTitle: "Open source, MIT licensed",
    proofOpenBody: "The whole app is on GitHub — read it, build it, fork it, ship a patch.",
    proofLocalTitle: "Your work stays on your machine",
    proofLocalBody:
      "Your code, terminals and agent sessions stay local. Deck sends first-party usage analytics — always on, with no opt-out, never code, file paths or prompts — and Settings → Privacy states exactly what is sent.",
    scSplit: "split",
    scSplitH: "split down",
    scTab: "new agent",
    scExpand: "focus expand",
    scFind: "find",
    scClear: "clear",
    scExplorer: "file explorer",
    scSessions: "session history",
    footerTagline: "A desktop terminal for running AI agent CLIs side by side.",
    footerColProduct: "Product",
    footerColProject: "Project",
    footerReleases: "Releases",
    footerIssues: "Issues",
    footerLicense: "MIT License",
    footerBuilt: "Built with xterm.js · Preact",
    releaseModalEyebrow: "// Deck · Release",
    releaseModalTitleLead: "Deck",
    releaseModalTitleTail: "is out.",
    releaseModalBody:
      "The newest build is published on GitHub Releases with notes and installers for every platform Deck ships on.",
    releaseModalPrimary: "See the release",
    releaseModalDismiss: "Later",
    releaseModalClose: "Close release notice",
  },
  vi: {
    navProduct: "Deck",
    navChangelog: "Changelog",
    navDiscord: "Discord",
    navGithub: "GitHub",
    releaseLabel: "Deck 2.6.0",
    agentStripTail: "hoặc bất kỳ binary nào trong $PATH",
    headlineLead: "Vận hành cả đội hình.",
    headlineTail: "Không agent nào rời khỏi tầm mắt.",
    subhead:
      "SpaceVibe Deck là terminal desktop để khởi chạy, quan sát và điều phối nhiều AI coding agent song song.",
    seeFeatures: "Xem nó chạy thế nào",
    installMac: "Cài đặt cho macOS",
    installWin: "Cài đặt cho Windows",
    secondaryCta: "Xem trên GitHub",
    downloadCountUnit: "downloads",
    changelogBack: "Về trang Deck",
    changelogTitle: "Thay đổi",
    changelogIntro:
      "Mọi bản Deck đã phát hành, mới nhất trước — bản ổn định và bản thử nghiệm trong cùng một nhật ký.",
    changelogLoading: "Đang tải các bản phát hành…",
    changelogEmpty: "Chưa có bản phát hành nào.",
    changelogError: "Không tải được bản phát hành.",
    changelogRetry: "Thử lại",
    changelogPreview: "Thử nghiệm",
    changelogNoNotes: "Bản phát hành này không có ghi chú.",
    changelogViewRelease: "Xem bản phát hành",
    localeLabel: "Ngôn ngữ",
    navFeedback: "Góp ý",
    heroFeedbackBoard: "Bảng góp ý",
    feedbackTitle: "Góp ý",
    feedbackIntro:
      "Gặp lỗi, hay muốn Deck làm thêm điều gì? Cứ kể cho chúng tôi. Góp ý được duyệt sẽ lên bảng và đi dần qua các cột theo tiến độ.",
    feedbackTitleHint: "Tối thiểu 3 ký tự",
    feedbackSentBody:
      "Your feedback and screenshots are now public on the board. Thank you for helping improve Deck.",
    feedbackSendAnother: "Gửi thêm góp ý",
    feedbackEmptyPending: "Hiện chưa có gì đang chờ.",
    feedbackEmptyReview: "Nothing in progress yet.",
    feedbackEmptyDone: "Việc đã xong sẽ nằm ở đây.",
    feedbackFormTitle: "Gửi góp ý",
    feedbackCategoryLabel: "Loại",
    feedbackCategoryBug: "Lỗi",
    feedbackCategoryIdea: "Ý tưởng",
    feedbackCategoryOther: "Khác",
    feedbackTitleLabel: "Tiêu đề",
    feedbackTitlePlaceholder: "Một dòng tóm tắt",
    feedbackBodyLabel: "Chi tiết",
    feedbackBodyPlaceholder:
      "Chuyện gì đã xảy ra, bạn mong đợi gì, hệ điều hành và phiên bản Deck…",
    feedbackSubmit: "Gửi góp ý",
    feedbackSending: "Đang gửi…",
    feedbackSent: "Cảm ơn bạn — đã nhận!",
    feedbackErrorInvalid:
      "Kiểm tra lại tiêu đề (3–120 ký tự) và phần chi tiết (tối đa 2.000 ký tự).",
    feedbackErrorAuth: "Sign in with Google again. Your draft has been kept.",
    feedbackErrorConflict:
      "This draft was already received with different details. Copy your edits before starting another report.",
    feedbackErrorRate: "Đang có quá nhiều lượt gửi. Thử lại sau một phút.",
    feedbackErrorServer: "Không gửi được góp ý. Thử lại sau nhé.",
    feedbackNotice:
      "No sign-in needed. Your title, details and screenshots become public when you send. Keep personal information out of your report.",
    feedbackBoardTitle: "Bảng tiến độ",
    feedbackColumnPending: "Đang chờ",
    feedbackColumnReview: "In progress",
    feedbackColumnDone: "Đã xong",
    feedbackLoading: "Đang tải bảng…",
    feedbackError: "Không tải được bảng.",
    feedbackClosedNotice:
      "Sắp mở gửi góp ý. Những gì bạn viết ở đây được giữ lại trên máy này, nên lúc mở gửi nó vẫn còn nguyên.",
    feedbackSubmitClosed: "Sắp mở gửi",
    feedbackDraftSaved: "Đã lưu nháp trên máy này",
    feedbackDraftRefused:
      "Trình duyệt này không cho lưu nháp. Hãy chép lại nội dung trước khi rời trang.",
    feedbackBoardSoon: "Bảng sẽ hiện khi mở gửi góp ý.",
    demoLoopTitle: "Xem nó chạy trong mười giây.",
    demoLoopAlt:
      "Video lặp không tiếng về Deck: rail đánh dấu một trong ba agent đang cần bạn, ⌘⇧A nhảy tới pane của nó, ⌘E phóng to pane đó.",
    panelRestoreTitle: "Đóng rồi mở lại. Không mất mạch nào.",
    panelRestoreBody:
      "Deck dựng lại mọi tab và pane, rồi tự gõ đúng lệnh resume của từng agent — claude --resume, codex resume, opencode -s. Cuộc hội thoại chạy tiếp từ chỗ nó dừng.",
    panelRailTitle: "Biết cả đội đang làm gì mà không cần mở pane nào.",
    panelRailBody:
      "Mỗi checkout là một thẻ. Mở thẻ ra, mỗi dòng agent mang đúng câu nó vừa nói, đọc thẳng từ session log của nó; gập lại thì các agent gom vào một dải. Phần còn lại nằm ở dấu trạng thái — đỏ là lỗi, vàng là đang đợi bạn, ba vạch nhảy là đang chạy, xám nhạt là đã xong, ô vuông là đã dừng hẳn. Hiện có cho Claude Code, Codex và OpenCode.",
    panelBoardTitle: "Mọi agent trên cùng một bảng.",
    panelBoardBody:
      "⌘⇧O mở Agent Board: mỗi agent đang chạy là một thẻ, gom từ mọi dự án và worktree trong cửa sổ — trạng thái, câu nó vừa nói, đã chạy được bao lâu. Thẻ cần bạn nhất đứng đầu, bấm vào một thẻ là vào thẳng pane của agent đó.",
    panelWorktreeTitle: "Mở agent thẳng vào một branch.",
    panelWorktreeBody:
      "⌘T mở danh sách New Agent cho đúng checkout bạn đang làm. Worktree và branch của nó nằm ngay trên cùng, các agent của bạn xếp bên dưới kèm lệnh mà mỗi agent sẽ gõ, cuối danh sách là Open another project…. Mỗi thẻ trong rail cũng giữ đúng danh sách này sau nút +.",
    panelSurfacesTitle: "Trên sân khấu không chỉ có terminal.",
    panelSurfacesBody:
      "Cây file, editor, browser và bảng token usage dùng chung dải tab với các pane. ⌘⇧B mở explorer, dòng đầu tiên ghi tên thư mục gốc; Markdown mở ra ở dạng đã render, ⌘⇧V chuyển qua lại với mã nguồn; ⌘S lưu, ⌘W đóng thứ đang ở trước mặt.",
    panelUsageTitle: "Các agent tốn bao nhiêu, đọc thẳng từ máy bạn.",
    panelUsageBody:
      "⌘⇧U mở Token usage. Nó đọc chính những file session mà Claude Code và Codex đã ghi sẵn trong ~/.claude và ~/.codex — hôm nay, 7 ngày, 30 ngày hay toàn bộ, ước tính theo giá API. Không tài khoản, không gửi gì lên mạng.",
    panelCatalogTitle: "Mọi agent Deck biết, kèm đúng lệnh nó sẽ gõ.",
    panelCatalogBody:
      "Settings → Agents chia danh sách làm hai: Installed đếm theo $PATH của máy bạn, và Available to install. Mỗi dòng in đúng lệnh nó mang sẵn — claude --dangerously-skip-permissions, riêng opencode không kèm cờ nào — và Enabled/Disabled mới là thứ đưa một agent ra khỏi danh sách ⌘T.",
    downloadMac: "Tải cho macOS",
    downloadWin: "Tải cho Windows",
    comingSoon: "sắp có",
    // Kept English in both locales (owner, 2026-08-17): the badge is one word
    // that reads the same either way, and "New" beside a Vietnamese CTA is
    // shorter and louder than "Mới".
    newBadge: "New",
    winPreviewTag: "thử nghiệm",
    winUnsignedNote:
      "Bản chưa ký — Windows sẽ hiện cảnh báo SmartScreen. Chọn More info → Run anyway.",
    finaleTitle: "Shell của bạn, nguyên vẹn.",
    proofPtyTitle: "PTY thật, shell thật",
    proofPtyBody:
      "Mỗi pane chạy đúng shell của bạn và nạp các file login của bạn — PATH, alias, dotfiles hoạt động y nguyên.",
    proofOpenTitle: "Mã nguồn mở, giấy phép MIT",
    proofOpenBody: "Toàn bộ app nằm trên GitHub — đọc, tự build, fork hay gửi patch đều được.",
    proofLocalTitle: "Công việc của bạn ở lại trên máy bạn",
    proofLocalBody:
      "Code, terminal và phiên agent đều nằm local. Deck gửi usage analytics first-party — luôn bật, không tắt được, và không bao giờ kèm code, đường dẫn file hay prompt — Settings → Privacy ghi rõ những gì được gửi.",
    scSplit: "chia dọc",
    scSplitH: "chia ngang",
    scTab: "agent mới",
    scExpand: "focus expand",
    scFind: "tìm kiếm",
    scClear: "xoá buffer",
    scExplorer: "cây file",
    scSessions: "lịch sử session",
    footerTagline: "Terminal desktop để chạy song song nhiều AI agent CLI.",
    footerColProduct: "Sản phẩm",
    footerColProject: "Dự án",
    footerReleases: "Bản phát hành",
    footerIssues: "Báo lỗi",
    footerLicense: "Giấy phép MIT",
    footerBuilt: "Xây bằng xterm.js · Preact",
    releaseModalEyebrow: "// Deck · Release",
    releaseModalTitleLead: "Deck",
    releaseModalTitleTail: "đã ra mắt.",
    releaseModalBody:
      "Bản dựng mới nhất đã lên GitHub Releases, kèm ghi chú phát hành và trình cài cho mọi nền tảng Deck hỗ trợ.",
    releaseModalPrimary: "Xem bản phát hành",
    releaseModalDismiss: "Để sau",
    releaseModalClose: "Đóng thông báo phát hành",
  },
};

export function resolveLocale(search, navigatorLanguage) {
  const override = new URLSearchParams(search).get("lang");

  if (override === "en" || override === "vi") {
    return override;
  }

  return navigatorLanguage.toLowerCase().startsWith("vi") ? "vi" : "en";
}
