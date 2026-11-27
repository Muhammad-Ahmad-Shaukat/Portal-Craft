import { BlockStack, Button, Card, Checkbox, InlineStack, Select, Text, TextField } from "@shopify/polaris";
import { DeleteIcon, PlusIcon } from "@shopify/polaris-icons";
import type { Block, FaqItem, FieldDef } from "../lib/catalog";
import { BLOCK_MAP } from "../lib/catalog";

interface Props {
  block: Block;
  onChange: (settings: Record<string, any>) => void;
}

/** Renders the settings form for one block, driven by the block's field definitions. */
export function BlockFields({ block, onChange }: Props) {
  const def = BLOCK_MAP[block.type];
  if (!def) return null;
  if (!def.fields.length) {
    return (
      <Text as="p" tone="subdued">
        Nothing to set up — this block just works.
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
  const update = (i: number, patch: Partial<FaqItem>) =>
    onChange(items.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));
  return (
    <BlockStack gap="200">
      <Text as="span" variant="bodyMd">
        Questions & answers
      </Text>
      {items.map((it, i) => (
        <Card key={i} background="bg-surface-secondary" padding="300">
          <BlockStack gap="200">
            <InlineStack align="space-between" blockAlign="center">
              <Text as="span" variant="bodySm" tone="subdued">
                Question {i + 1}
              </Text>
              <Button
                icon={DeleteIcon}
                variant="tertiary"
                tone="critical"
                accessibilityLabel={`Remove question ${i + 1}`}
                onClick={() => onChange(items.filter((_, idx) => idx !== i))}
              />
            </InlineStack>
            <TextField label="Question" labelHidden placeholder="Question" value={it.q} onChange={(q) => update(i, { q })} autoComplete="off" />
            <TextField
              label="Answer"
              labelHidden
              placeholder="Answer"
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
          Add a question
        </Button>
      </InlineStack>
    </BlockStack>
  );
}
