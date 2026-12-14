import { BlockStack, Button, Card, Checkbox, InlineStack, Select, Text, TextField } from "@shopify/polaris";
import { ArrowDownIcon, ArrowUpIcon, DeleteIcon, PlusIcon } from "@shopify/polaris-icons";
import type { Block, FaqItem, FieldDef, TableData } from "../lib/catalog";
import { BLOCK_MAP, localizeBlock, TABLE_LIMITS } from "../lib/catalog";
import { useT } from "../i18n/react";

interface Props {
  block: Block;
  onChange: (settings: Record<string, any>) => void;
}

/** Renders the settings form for one block, driven by the block's field definitions. */
export function BlockFields({ block, onChange }: Props) {
  const { t, lang } = useT();
  const base = BLOCK_MAP[block.type];
  if (!base) return null;
  const def = localizeBlock(base, lang);
  if (!def.fields.length) {
    return (
      <Text as="p" tone="subdued">
        {t("builder.fields.nothingToSetUp")}
      </Text>
    );
  }

  const set = (key: string, value: unknown) => onChange({ ...block.settings, [key]: value });

  return (
    <BlockStack gap="300">
      {def.fields.map((f) => (
        <Field key={f.key} field={f} value={block.settings[f.key]} onChange={(v) => set(f.key, v)} />
      ))}
    </BlockStack>
  );
}

function Field({ field: f, value, onChange }: { field: FieldDef; value: any; onChange: (v: any) => void }) {
  switch (f.type) {
    case "textarea":
      return (
        <TextField label={f.label} value={value ?? ""} onChange={onChange} multiline={3} autoComplete="off" helpText={f.help} />
      );
    case "number":
      return (
        <TextField
          label={f.label}
          type="number"
          value={String(value ?? "")}
          min={f.min}
          max={f.max}
          onChange={(v) => onChange(Math.max(f.min ?? 0, Math.min(f.max ?? 999, Number(v) || 0)))}
          autoComplete="off"
          helpText={f.help}
        />
      );
    case "select":
      return <Select label={f.label} options={f.options ?? []} value={value ?? ""} onChange={onChange} helpText={f.help} />;
    case "checkbox":
      return <Checkbox label={f.label} checked={Boolean(value)} onChange={onChange} helpText={f.help} />;
    case "faq":
      return <FaqEditor items={Array.isArray(value) ? value : []} onChange={onChange} />;
    case "table":
      return <TableEditor value={value} onChange={onChange} />;
    case "url":
    case "text":
    default:
      return (
        <TextField
          label={f.label}
          value={value ?? ""}
          onChange={onChange}
          placeholder={f.placeholder}
          helpText={f.help}
          autoComplete="off"
          type={f.type === "url" ? "url" : "text"}
        />
      );
  }
}

function FaqEditor({ items, onChange }: { items: FaqItem[]; onChange: (v: FaqItem[]) => void }) {
  const { t } = useT();
  const update = (i: number, patch: Partial<FaqItem>) =>
    onChange(items.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));
  return (
    <BlockStack gap="200">
      <Text as="span" variant="bodyMd">
        {t("builder.fields.faqTitle")}
      </Text>
      {items.map((it, i) => (
        <Card key={i} background="bg-surface-secondary" padding="300">
          <BlockStack gap="200">
            <InlineStack align="space-between" blockAlign="center">
              <Text as="span" variant="bodySm" tone="subdued">
                {t("builder.fields.questionNumber", { n: i + 1 })}
              </Text>
              <Button
                icon={DeleteIcon}
                variant="tertiary"
                tone="critical"
                accessibilityLabel={t("builder.fields.removeQuestion", { n: i + 1 })}
                onClick={() => onChange(items.filter((_, idx) => idx !== i))}
              />
            </InlineStack>
            <TextField
              label={t("builder.fields.question")}
              labelHidden
              placeholder={t("builder.fields.question")}
              value={it.q}
              onChange={(q) => update(i, { q })}
              autoComplete="off"
            />
            <TextField
              label={t("builder.fields.answer")}
              labelHidden
              placeholder={t("builder.fields.answer")}
              value={it.a}
              onChange={(a) => update(i, { a })}
              multiline={2}
              autoComplete="off"
            />
          </BlockStack>
        </Card>
      ))}
      <InlineStack>
        <Button icon={PlusIcon} onClick={() => onChange([...items, { q: "", a: "" }])}>
          {t("builder.fields.addQuestion")}
        </Button>
      </InlineStack>
    </BlockStack>
  );
}

/** Premium Table block: columns as a list, then one small card per row (fits the narrow side panel). */
function TableEditor({ value, onChange }: { value: TableData | undefined; onChange: (v: TableData) => void }) {
  const { t } = useT();
  const columns = Array.isArray(value?.columns) ? value!.columns : [];
  const rows = Array.isArray(value?.rows) ? value!.rows : [];
  const emit = (c: string[], r: string[][]) => onChange({ columns: c, rows: r.map((row) => c.map((_, i) => row[i] ?? "")) });
  const setCol = (i: number, v: string) => emit(columns.map((c, idx) => (idx === i ? v : c)), rows);
  const removeCol = (i: number) => emit(columns.filter((_, idx) => idx !== i), rows.map((r) => r.filter((_, idx) => idx !== i)));
  const setCell = (ri: number, ci: number, v: string) =>
    emit(columns, rows.map((r, idx) => (idx === ri ? columns.map((_, c) => (c === ci ? v : (r[c] ?? ""))) : r)));
  const moveRow = (ri: number, dir: -1 | 1) => {
    const next = [...rows];
    const j = ri + dir;
    if (j < 0 || j >= next.length) return;
    [next[ri], next[j]] = [next[j], next[ri]];
    emit(columns, next);
  };

  return (
    <BlockStack gap="300">
      <Text as="span" variant="headingSm">
        {t("builder.table.columns")}
      </Text>
      {columns.map((c, i) => (
        <InlineStack key={i} gap="200" blockAlign="center" wrap={false}>
          <div style={{ flex: 1 }}>
            <TextField
              label={t("builder.table.columnN", { n: i + 1 })}
              labelHidden
              placeholder={t("builder.table.columnN", { n: i + 1 })}
              value={c}
              maxLength={TABLE_LIMITS.cell}
              onChange={(v) => setCol(i, v)}
              autoComplete="off"
            />
          </div>
          <Button
            icon={DeleteIcon}
            variant="tertiary"
            tone="critical"
            accessibilityLabel={t("builder.table.removeColumn", { n: i + 1 })}
            onClick={() => removeCol(i)}
          />
        </InlineStack>
      ))}
      <InlineStack>
        <Button
          icon={PlusIcon}
          disabled={columns.length >= TABLE_LIMITS.columns}
          onClick={() => emit([...columns, ""], rows.map((r) => [...r, ""]))}
        >
          {t("builder.table.addColumn")}
        </Button>
      </InlineStack>

      <Text as="span" variant="headingSm">
        {t("builder.table.rows")}
      </Text>
      {!columns.length ? (
        <Text as="p" tone="subdued">
          {t("builder.table.addColumnFirst")}
        </Text>
      ) : null}
      {columns.length
        ? rows.map((r, ri) => (
            <Card key={ri} background="bg-surface-secondary" padding="300">
              <BlockStack gap="200">
                <InlineStack align="space-between" blockAlign="center">
                  <Text as="span" variant="bodySm" tone="subdued">
                    {t("builder.table.rowN", { n: ri + 1 })}
                  </Text>
                  <InlineStack gap="100">
                    <Button icon={ArrowUpIcon} variant="tertiary" disabled={ri === 0} accessibilityLabel={t("builder.table.moveUp")} onClick={() => moveRow(ri, -1)} />
                    <Button
                      icon={ArrowDownIcon}
                      variant="tertiary"
                      disabled={ri === rows.length - 1}
                      accessibilityLabel={t("builder.table.moveDown")}
                      onClick={() => moveRow(ri, 1)}
                    />
                    <Button
                      icon={DeleteIcon}
                      variant="tertiary"
                      tone="critical"
                      accessibilityLabel={t("builder.table.removeRow", { n: ri + 1 })}
                      onClick={() => emit(columns, rows.filter((_, idx) => idx !== ri))}
                    />
                  </InlineStack>
                </InlineStack>
                {columns.map((c, ci) => (
                  <TextField
                    key={ci}
                    label={c || t("builder.table.columnN", { n: ci + 1 })}
                    value={r[ci] ?? ""}
                    maxLength={TABLE_LIMITS.cell}
                    onChange={(v) => setCell(ri, ci, v)}
                    autoComplete="off"
                  />
                ))}
              </BlockStack>
            </Card>
          ))
        : null}
      {columns.length ? (
        <InlineStack>
          <Button icon={PlusIcon} disabled={rows.length >= TABLE_LIMITS.rows} onClick={() => emit(columns, [...rows, columns.map(() => "")])}>
            {t("builder.table.addRow")}
          </Button>
        </InlineStack>
      ) : null}
      <Text as="p" variant="bodySm" tone="subdued">
        {t("builder.table.limits", { columns: TABLE_LIMITS.columns, rows: TABLE_LIMITS.rows })}
      </Text>
    </BlockStack>
  );
}
