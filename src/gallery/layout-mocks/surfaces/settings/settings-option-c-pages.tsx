import { Button } from "../../../../ui/controls/button";
import { AREAS, areaById, type AreaId } from "./settings-data";
import { matchSettings } from "./settings-match";
import { AreaBody, AreaReset } from "./settings-option-c-area";
import { Areas } from "./settings-option-c-overview";
import { ChangedDot, ICONS, Icon, ResetDialog, SectionTitle } from "./settings-option-c-parts";
import { changedItems, go, query, route, type ChangedItem } from "./settings-option-c-state";

/** Areas whose rows (or shortcuts) can be changed and so reset. */
const RESETTABLE = new Set<AreaId>([
  "appearance",
  "terminal",
  "shortcuts",
  "notifications",
  "browser",
  "links-editor",
]);

const KIND_LABEL = {
  setting: "Setting",
  agent: "Agent",
  shortcut: "Shortcut",
  area: "Area",
} as const;

/** A drilled-in area: breadcrumb in the header, the full page here, the area list beside it. */
export function AreaPage({ area }: { readonly area: AreaId }) {
  const current = route.value;
  const inDetail = current.page === "area" && current.agent !== undefined;
  return (
    <div className="mx-auto grid w-full max-w-[1120px] grid-cols-[minmax(0,1fr)_360px] items-start gap-x-8 px-6 py-6">
      <div className="flex min-w-0 max-w-[720px] flex-col gap-4">
        <div className="flex h-8 items-center justify-between gap-3">
          {inDetail ? null : (
            <h1 className="m-0 font-heading text-2xl/none font-medium tracking-tight">
              {areaById(area).label}
            </h1>
          )}
          {RESETTABLE.has(area) ? <AreaReset area={area} /> : null}
        </div>
        <AreaBody area={area} />
      </div>
      <div className="pt-1">
        <Areas current={area} />
      </div>
    </div>
  );
}

function ChangedRow({ item }: { readonly item: ChangedItem }) {
  return (
    <div className="flex min-h-11 items-center gap-3 border-b px-3 text-xs last:border-b-0">
      <ChangedDot />
      <span className="flex-1 truncate">{item.label}</span>
      <span className="text-muted-foreground tabular-nums">{item.from}</span>
      <Icon icon={ICONS.next} size={11} />
      <span className="tabular-nums">{item.to}</span>
      <ResetDialog
        title={`Reset ${item.label}?`}
        items={[item]}
        confirm="Reset"
        trigger={
          <Button size="sm" variant="ghost" aria-label={`Reset ${item.label}`}>
            Reset
          </Button>
        }
      />
    </div>
  );
}

/** Every changed row across the ten areas, with reset per row and for all. */
export function ChangedPage() {
  const items = changedItems.value;
  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-4 px-6 py-6">
      <div className="flex h-8 items-center justify-between gap-3">
        <h1 className="m-0 font-heading text-2xl/none font-medium tracking-tight">
          {items.length} changed
        </h1>
        <ResetDialog
          title="Reset all changed settings?"
          items={items}
          confirm="Reset all"
          trigger={
            <Button size="sm" variant="outline" disabled={items.length === 0}>
              Reset all
            </Button>
          }
        />
      </div>
      {items.length === 0 ? (
        <p className="m-0 flex items-center gap-2 rounded-lg border px-3 py-3 text-xs">
          <Icon icon={ICONS.ok} size={16} />
          Every setting is at its default.
        </p>
      ) : (
        AREAS.filter((area) => items.some((item) => item.area === area.id)).map((area) => (
          <section key={area.id} aria-label={area.label}>
            <SectionTitle
              aside={
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={() => go({ page: "area", area: area.id })}
                >
                  Open {area.label}
                  <Icon icon={ICONS.next} size={10} />
                </Button>
              }
            >
              {area.label}
            </SectionTitle>
            <div className="overflow-hidden rounded-lg border">
              {items
                .filter((item) => item.area === area.id)
                .map((item) => (
                  <ChangedRow key={`${item.kind}-${item.id}`} item={item} />
                ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}

/** Search hits across areas, rows, agents and shortcuts; a hit opens its area at that row. */
export function SearchPage() {
  const hits = matchSettings(query.value);
  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-3 px-6 py-6" aria-live="polite">
      {hits.length === 0 ? (
        <div className="flex flex-col items-start gap-3 rounded-lg border px-4 py-6 text-xs">
          <span className="text-sm font-medium">No setting matches “{query.value}”</span>
          <Button size="sm" variant="outline" onClick={() => (query.value = "")}>
            Clear search
          </Button>
        </div>
      ) : (
        <>
          <div className="text-xs text-muted-foreground tabular-nums">
            {hits.length} result{hits.length === 1 ? "" : "s"}
          </div>
          <ul className="m-0 list-none overflow-hidden rounded-lg border p-0">
            {hits.map((hit) => (
              <li key={`${hit.kind}-${hit.id}`} className="border-b last:border-b-0">
                <button
                  type="button"
                  onClick={() =>
                    go({
                      page: "area",
                      area: hit.area,
                      agent: hit.kind === "agent" ? hit.id : undefined,
                      highlight:
                        hit.kind === "setting" || hit.kind === "shortcut" ? hit.id : undefined,
                    })
                  }
                  className="flex h-10 w-full items-center gap-3 px-3 text-left text-xs outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
                >
                  <span className="flex-1 truncate">{hit.label}</span>
                  <span className="text-muted-foreground">{KIND_LABEL[hit.kind]}</span>
                  <span className="w-28 text-muted-foreground">{areaById(hit.area).label}</span>
                  <Icon icon={ICONS.next} size={11} />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
