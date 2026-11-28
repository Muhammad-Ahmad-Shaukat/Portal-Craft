import { Badge, Button, ButtonGroup, Text, Tooltip } from "@shopify/polaris";
import { ArrowDownIcon, ArrowUpIcon, DeleteIcon, DuplicateIcon, PlusIcon } from "@shopify/polaris-icons";
import type { Block } from "../lib/catalog";
import { localizedBlockMap } from "../lib/catalog";
import { hasPlan, PLANS, type PlanId } from "../lib/plans";
import { PreviewBlock } from "./PagePreview";
import { useT } from "../i18n/react";

interface Props {
  title: string;
  blocks: Block[];
  selectedId: string | null;
  plan: PlanId;
  otherPages: string[];
  onSelect: (id: string | null) => void;
  onMove: (index: number, dir: -1 | 1) => void;
  onDuplicate: (index: number) => void;
  onRemove: (id: string) => void;
  onInsert: (index: number) => void;
}

const css = `
.acc-canvas{background:#f4f4f5;border:1px solid var(--p-color-border);border-radius:16px;overflow:hidden}
.acc-canvas__bar{background:#fff;border-bottom:1px solid var(--p-color-border);padding:10px 16px;display:flex;gap:16px;align-items:center;font-size:12px;color:#707070}
.acc-canvas__body{padding:20px 20px 28px;max-width:680px;margin:0 auto;display:flex;flex-direction:column}
.acc-block{position:relative;border-radius:12px;outline:2px solid transparent;outline-offset:6px;transition:outline-color .12s ease;cursor:pointer;margin:6px 0}
.acc-block:hover{outline-color:var(--p-color-border-hover,#c9c9c9)}
.acc-block[data-selected="true"]{outline-color:var(--p-color-border-emphasis,#005bd3)}
.acc-block__label{position:absolute;top:-30px;left:-6px;display:none;z-index:2}
.acc-block__tools{position:absolute;top:-34px;right:-6px;display:none;z-index:2;background:#fff;border-radius:10px;box-shadow:0 2px 8px rgba(0,0,0,.12)}
.acc-block:hover .acc-block__label,.acc-block[data-selected="true"] .acc-block__label,
.acc-block:hover .acc-block__tools,.acc-block[data-selected="true"] .acc-block__tools{display:block}
.acc-insert{height:28px;display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity .12s ease}
.acc-insert:hover,.acc-insert:focus-within{opacity:1}
.acc-insert::before{content:"";flex:1;border-top:2px dashed var(--p-color-border-emphasis,#005bd3);margin-right:8px;opacity:.5}
.acc-insert::after{content:"";flex:1;border-top:2px dashed var(--p-color-border-emphasis,#005bd3);margin-left:8px;opacity:.5}
.acc-locked{opacity:.55}
@media (hover:none){.acc-insert{opacity:1}}
`;

/**
 * The page exactly as it's being built: every block is shown as it will look,
 * click one to edit it, hover between blocks to insert a new one.
 */
export function PageCanvas(p: Props) {
  const { t, lang } = useT();
  const blockMap = localizedBlockMap(lang);
  return (
    <div className="acc-canvas">
      <style>{css}</style>
      <div className="acc-canvas__bar">
        <strong style={{ color: "#1a1a1a", fontSize: 13 }}>{t("builder.canvas.yourStore")}</strong>
        <span>{t("builder.canvas.orders")}</span>
        <span>{t("builder.canvas.profile")}</span>
        <span style={{ color: "#1a1a1a", fontWeight: 600, borderBottom: "2px solid #1a1a1a", paddingBottom: 2 }}>
          {p.title || t("builder.canvas.untitled")}
        </span>
      </div>
      <div
        className="acc-canvas__body"
        onClick={(e) => {
          if (e.target === e.currentTarget) p.onSelect(null);
        }}
      >
        <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: "-0.01em", marginBottom: 8 }}>{p.title || t("builder.canvas.untitled")}</div>

        {p.blocks.length === 0 ? (
          <div style={{ border: "2px dashed var(--p-color-border)", borderRadius: 12, padding: 40, textAlign: "center" }}>
            <Text as="p" tone="subdued">
              {t("builder.canvas.empty")}
            </Text>
            <div style={{ marginTop: 12 }}>
              <Button variant="primary" icon={PlusIcon} onClick={() => p.onInsert(0)}>
                {t("builder.canvas.addFirst")}
              </Button>
            </div>
          </div>
        ) : null}

        {p.blocks.map((b, i) => {
          const def = blockMap[b.type];
          const locked = def && !hasPlan(p.plan, def.minPlan);
          const selected = p.selectedId === b.id;
          return (
            <div key={b.id}>
              <InsertLine onClick={() => p.onInsert(i)} />
              <div
                className={`acc-block${locked ? " acc-locked" : ""}`}
                data-selected={selected}
                role="button"
                tabIndex={0}
                aria-label={t("builder.canvas.editBlock", { block: def?.name ?? t("builder.canvas.block") })}
                onClick={(e) => {
                  e.stopPropagation();
                  p.onSelect(b.id);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") p.onSelect(b.id);
                }}
              >
                <div className="acc-block__label">
                  <Badge tone={selected ? "info" : undefined}>{def?.name ?? b.type}</Badge>
                  {locked ? (
                    <span style={{ marginLeft: 6 }}>
                      <Badge tone="warning">{t("builder.canvas.needsPlan", { plan: PLANS[def.minPlan].name })}</Badge>
                    </span>
                  ) : null}
                </div>
                <div className="acc-block__tools" onClick={(e) => e.stopPropagation()}>
                  <ButtonGroup variant="segmented">
                    <Tooltip content={t("builder.canvas.moveUp")}>
                      <Button
                        size="slim"
                        icon={ArrowUpIcon}
                        disabled={i === 0}
                        accessibilityLabel={t("builder.canvas.moveUp")}
                        onClick={() => p.onMove(i, -1)}
                      />
                    </Tooltip>
                    <Tooltip content={t("builder.canvas.moveDown")}>
                      <Button
                        size="slim"
                        icon={ArrowDownIcon}
                        disabled={i === p.blocks.length - 1}
                        accessibilityLabel={t("builder.canvas.moveDown")}
                        onClick={() => p.onMove(i, 1)}
                      />
                    </Tooltip>
                    <Tooltip content={t("builder.canvas.duplicate")}>
                      <Button
                        size="slim"
                        icon={DuplicateIcon}
                        accessibilityLabel={t("builder.canvas.duplicate")}
                        onClick={() => p.onDuplicate(i)}
                      />
                    </Tooltip>
                    <Tooltip content={t("builder.canvas.remove")}>
                      <Button
                        size="slim"
                        icon={DeleteIcon}
                        tone="critical"
                        accessibilityLabel={t("builder.canvas.remove")}
                        onClick={() => p.onRemove(b.id)}
                      />
                    </Tooltip>
                  </ButtonGroup>
                </div>
                <PreviewBlock block={b} otherPages={p.otherPages} />
              </div>
            </div>
          );
        })}

        {p.blocks.length > 0 ? (
          <div style={{ marginTop: 16, textAlign: "center" }}>
            <Button icon={PlusIcon} onClick={() => p.onInsert(p.blocks.length)}>
              {t("builder.canvas.addBlock")}
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function InsertLine({ onClick }: { onClick: () => void }) {
  const { t } = useT();
  return (
    <div className="acc-insert">
      <Button size="micro" icon={PlusIcon} accessibilityLabel={t("builder.canvas.insertHere")} onClick={onClick}>
        {t("builder.canvas.insert")}
      </Button>
    </div>
  );
}
