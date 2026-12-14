import { useEffect, useRef, useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { useFetcher, useLoaderData, useNavigate } from "@remix-run/react";
import {
  Badge,
  Banner,
  BlockStack,
  Box,
  Button,
  ButtonGroup,
  Card,
  Checkbox,
  InlineStack,
  Layout,
  List,
  Page,
  Select,
  Text,
  TextField,
} from "@shopify/polaris";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  DeleteIcon,
  PlusIcon,
} from "@shopify/polaris-icons";
import { SaveBar, useAppBridge } from "@shopify/app-bridge-react";
import { authenticate } from "../shopify.server";
import { getShop } from "../models/shop.server";
import { hasPlan, type PlanId } from "../lib/plans";
import {
  PROFILE_FIELD_TYPES,
  PROFILE_LIMITS,
  PROFILE_PRESETS,
  cleanProfileFields,
  profileKeyFromLabel,
  type ProfileField,
  type ProfileFieldType,
} from "../lib/profile-fields";
import {
  getProfileFields,
  saveProfileFields,
} from "../lib/profile-fields.server";
import { useT } from "../i18n/react";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const s = await getShop(session.shop);
  const fields = await getProfileFields(session.shop);
  return json({
    plan: s.plan as PlanId,
    fields,
    // Saving values on customers needs this permission; Shopify asks the merchant to approve it
    canWrite: (session.scope ?? "").split(",").includes("write_customers"),
  });
};

type ActionData =
  | {
      ok: true;
      fields: ProfileField[];
      problems: { key: string; message: string }[];
    }
  | { ok: false; error: string };

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session, admin } = await authenticate.admin(request);
  const s = await getShop(session.shop);
  if (!hasPlan(s.plan as PlanId, "advanced"))
    return json<ActionData>({ ok: false, error: "locked" });
  const b = await request.json().catch(() => ({}));
  const result = await saveProfileFields(admin, session.shop, b.fields);
  return json<ActionData>({ ok: true, ...result });
};

/** A field in the editor; `isNew` = not saved yet (its key and type can still change) */
type Draft = ProfileField & { isNew?: boolean; optionsText?: string };

const toDraft = (f: ProfileField): Draft => ({
  ...f,
  optionsText: f.options.join("\n"),
});

export default function ProfileFieldsPage() {
  const data = useLoaderData<typeof loader>();
  const { t } = useT();
  const shopify = useAppBridge();
  const navigate = useNavigate();
  const locked = !hasPlan(data.plan, "advanced");
  const save = useFetcher<ActionData>({ key: "profile-save" });
  const [saved, setSaved] = useState<ProfileField[]>(data.fields);
  const [fields, setFields] = useState<Draft[]>(data.fields.map(toDraft));
  const [problems, setProblems] = useState<{ key: string; message: string }[]>(
    [],
  );
  const handled = useRef(new Set<unknown>());

  // What would actually be saved (same cleaning as the server)
  const finalFields = (list: Draft[]) => {
    const used = new Set(list.filter((f) => !f.isNew).map((f) => f.key));
    return cleanProfileFields(
      list.map((f) => {
        let key = f.key;
        if (f.isNew) {
          // Ready-made fields keep their own key (e.g. "birthday") in every language
          const base = f.key || profileKeyFromLabel(f.label || "field");
          key = base;
          for (let i = 2; used.has(key); i++) key = `${base.slice(0, 27)}_${i}`;
          used.add(key);
        }
        return {
          ...f,
          key,
          options: (f.optionsText ?? "").split(/\n|,/).map((o) => o.trim()),
        };
      }),
    );
  };
  const dirty = JSON.stringify(finalFields(fields)) !== JSON.stringify(saved);

  useEffect(() => {
    const d = save.data;
    if (save.state !== "idle" || !d || handled.current.has(d)) return;
    handled.current.add(d);
    if (d.ok) {
      setSaved(d.fields);
      setFields(d.fields.map(toDraft));
      setProblems(d.problems);
      shopify.toast.show(
        d.problems.length
          ? t("profileFields.savedWithProblems")
          : t("profileFields.saved"),
        { isError: d.problems.length > 0 },
      );
    } else {
      shopify.toast.show(t("profileFields.locked"), { isError: true });
    }
  }, [save.state, save.data, shopify, t]);

  const doSave = () =>
    save.submit(JSON.stringify({ fields: finalFields(fields) }) as any, {
      method: "post",
      encType: "application/json",
    });
  const discard = () => {
    setFields(saved.map(toDraft));
    setProblems([]);
  };

  const update = (i: number, patch: Partial<Draft>) =>
    setFields((list) => list.map((f, j) => (j === i ? { ...f, ...patch } : f)));
  const move = (i: number, by: number) =>
    setFields((list) => {
      const next = [...list];
      const [f] = next.splice(i, 1);
      next.splice(i + by, 0, f);
      return next;
    });
  const remove = (i: number) =>
    setFields((list) => list.filter((_, j) => j !== i));
  const add = (f?: ProfileField) =>
    setFields((list) => [
      ...list,
      f
        ? {
            ...toDraft(f),
            label: t(`profileFields.presets.${f.key}.label`),
            help: f.help ? t(`profileFields.presets.${f.key}.help`) : "",
            key: f.key,
            isNew: !list.some((x) => x.key === f.key),
          }
        : {
            key: "",
            label: "",
            type: "text",
            required: false,
            editable: true,
            help: "",
            options: [],
            optionsText: "",
            pastOnly: false,
            isNew: true,
          },
    ]);

  const full = fields.length >= PROFILE_LIMITS.fields;
  const presetsLeft = PROFILE_PRESETS.filter(
    (p) => !fields.some((f) => f.key === p.field.key),
  );
  const typeOptions = PROFILE_FIELD_TYPES.map((v) => ({
    value: v,
    label: t(`profileFields.types.${v}`),
  }));
  const problemFor = (key: string) => problems.find((p) => p.key === key);

  return (
    <Page
      title={t("profileFields.title")}
      subtitle={t("profileFields.subtitle")}
      titleMetadata={<Badge tone="info">Advance</Badge>}
    >
      <SaveBar id="profile-save-bar" open={dirty && !locked}>
        <button
          variant="primary"
          onClick={doSave}
          disabled={save.state !== "idle"}
        ></button>
        <button onClick={discard}></button>
      </SaveBar>
      <Layout>
        {locked ? (
          <Layout.Section>
            <Banner
              tone="info"
              action={{ content: t("common.seePlans"), url: "/app/plans" }}
            >
              <p>{t("profileFields.locked")}</p>
            </Banner>
          </Layout.Section>
        ) : null}
        {!locked && !data.canWrite ? (
          <Layout.Section>
            <Banner tone="warning" title={t("profileFields.permission.title")}>
              <p>{t("profileFields.permission.body")}</p>
            </Banner>
          </Layout.Section>
        ) : null}

        {/* ---------------- How it works ---------------- */}
        <Layout.AnnotatedSection
          title={t("profileFields.how.title")}
          description={t("profileFields.how.description")}
        >
          <Card>
            <BlockStack gap="300">
              <List type="number">
                <List.Item>{t("profileFields.how.step1")}</List.Item>
                <List.Item>{t("profileFields.how.step2")}</List.Item>
                <List.Item>{t("profileFields.how.step3")}</List.Item>
              </List>
              <Banner tone="info" title={t("profileFields.how.importantTitle")}>
                <List>
                  <List.Item>
                    <Text as="span" fontWeight="semibold">
                      {t("profileFields.how.important1Title")}
                    </Text>{" "}
                    {t("profileFields.how.important1")}
                  </List.Item>
                  <List.Item>
                    <Text as="span" fontWeight="semibold">
                      {t("profileFields.how.important2Title")}
                    </Text>{" "}
                    {t("profileFields.how.important2")}
                  </List.Item>
                  <List.Item>
                    <Text as="span" fontWeight="semibold">
                      {t("profileFields.how.important3Title")}
                    </Text>{" "}
                    {t("profileFields.how.important3")}
                  </List.Item>
                </List>
              </Banner>
              <InlineStack>
                <Button onClick={() => navigate("/app/pages")}>
                  {t("profileFields.how.openPages")}
                </Button>
              </InlineStack>
            </BlockStack>
          </Card>
        </Layout.AnnotatedSection>

        {/* ---------------- Fields ---------------- */}
        <Layout.AnnotatedSection
          title={t("profileFields.list.title")}
          description={t("profileFields.list.description", {
            max: PROFILE_LIMITS.fields,
          })}
        >
          <BlockStack gap="400">
            {fields.length === 0 ? (
              <Card>
                <BlockStack gap="200">
                  <Text as="h3" variant="headingSm">
                    {t("profileFields.list.emptyTitle")}
                  </Text>
                  <Text as="p" tone="subdued">
                    {t("profileFields.list.empty")}
                  </Text>
                </BlockStack>
              </Card>
            ) : null}

            {fields.map((f, i) => {
              const problem = problemFor(f.key);
              const optionCount = (f.optionsText ?? "")
                .split(/\n|,/)
                .filter((o) => o.trim()).length;
              return (
                <Card key={f.isNew ? `new-${i}` : f.key}>
                  <BlockStack gap="300">
                    <InlineStack
                      align="space-between"
                      blockAlign="center"
                      gap="200"
                    >
                      <InlineStack gap="200" blockAlign="center">
                        <Text as="h3" variant="headingSm">
                          {f.label || t("profileFields.field.untitled")}
                        </Text>
                        {f.required ? (
                          <Badge tone="critical">
                            {t("profileFields.field.requiredBadge")}
                          </Badge>
                        ) : null}
                        {!f.editable ? (
                          <Badge>
                            {t("profileFields.field.readOnlyBadge")}
                          </Badge>
                        ) : null}
                        {f.isNew ? (
                          <Badge tone="attention">
                            {t("profileFields.field.newBadge")}
                          </Badge>
                        ) : null}
                      </InlineStack>
                      <ButtonGroup variant="segmented">
                        <Button
                          icon={ArrowUpIcon}
                          accessibilityLabel={t("profileFields.field.up")}
                          disabled={locked || i === 0}
                          onClick={() => move(i, -1)}
                        />
                        <Button
                          icon={ArrowDownIcon}
                          accessibilityLabel={t("profileFields.field.down")}
                          disabled={locked || i === fields.length - 1}
                          onClick={() => move(i, 1)}
                        />
                        <Button
                          icon={DeleteIcon}
                          tone="critical"
                          accessibilityLabel={t("profileFields.field.remove")}
                          disabled={locked}
                          onClick={() => remove(i)}
                        />
                      </ButtonGroup>
                    </InlineStack>
                    {problem ? (
                      <Banner tone="warning">
                        <p>
                          {problem.message === "type_locked"
                            ? t("profileFields.field.typeLocked")
                            : t("profileFields.field.shopifyProblem", {
                                message: problem.message,
                              })}
                        </p>
                      </Banner>
                    ) : null}
                    <InlineStack gap="300" wrap={false}>
                      <Box width="60%">
                        <TextField
                          label={t("profileFields.field.label")}
                          value={f.label}
                          maxLength={PROFILE_LIMITS.label}
                          autoComplete="off"
                          disabled={locked}
                          requiredIndicator
                          error={
                            !f.label.trim()
                              ? t("profileFields.field.labelNeeded")
                              : undefined
                          }
                          onChange={(v) => update(i, { label: v })}
                        />
                      </Box>
                      <Box width="40%">
                        <Select
                          label={t("profileFields.field.type")}
                          options={typeOptions}
                          value={f.type}
                          disabled={locked || !f.isNew}
                          helpText={
                            !f.isNew
                              ? t("profileFields.field.typeFixed")
                              : undefined
                          }
                          onChange={(v) =>
                            update(i, { type: v as ProfileFieldType })
                          }
                        />
                      </Box>
                    </InlineStack>
                    {f.type === "select" ? (
                      <TextField
                        label={t("profileFields.field.options")}
                        helpText={t("profileFields.field.optionsHelp")}
                        multiline={4}
                        autoComplete="off"
                        disabled={locked}
                        requiredIndicator
                        value={f.optionsText ?? ""}
                        error={
                          optionCount < 2
                            ? t("profileFields.field.optionsNeeded")
                            : undefined
                        }
                        onChange={(v) => update(i, { optionsText: v })}
                      />
                    ) : null}
                    <TextField
                      label={t("profileFields.field.help")}
                      helpText={t("profileFields.field.helpHelp")}
                      value={f.help}
                      maxLength={PROFILE_LIMITS.help}
                      autoComplete="off"
                      disabled={locked}
                      onChange={(v) => update(i, { help: v })}
                    />
                    <InlineStack gap="400">
                      <Checkbox
                        label={t("profileFields.field.editable")}
                        helpText={t("profileFields.field.editableHelp")}
                        checked={f.editable}
                        disabled={locked}
                        onChange={(v) =>
                          update(i, {
                            editable: v,
                            required: v ? f.required : false,
                          })
                        }
                      />
                      {f.type !== "checkbox" ? (
                        <Checkbox
                          label={t("profileFields.field.required")}
                          helpText={t("profileFields.field.requiredHelp")}
                          checked={f.required}
                          disabled={locked || !f.editable}
                          onChange={(v) => update(i, { required: v })}
                        />
                      ) : null}
                      {f.type === "date" ? (
                        <Checkbox
                          label={t("profileFields.field.pastOnly")}
                          helpText={t("profileFields.field.pastOnlyHelp")}
                          checked={f.pastOnly}
                          disabled={locked}
                          onChange={(v) => update(i, { pastOnly: v })}
                        />
                      ) : null}
                    </InlineStack>
                    {!f.isNew ? (
                      <Text as="p" variant="bodySm" tone="subdued">
                        {t("profileFields.field.savedAs", { key: f.key })}
                      </Text>
                    ) : null}
                  </BlockStack>
                </Card>
              );
            })}

            <Card>
              <BlockStack gap="300">
                <InlineStack>
                  <Button
                    icon={PlusIcon}
                    variant="primary"
                    disabled={locked || full}
                    onClick={() => add()}
                  >
                    {t("profileFields.list.add")}
                  </Button>
                </InlineStack>
                {presetsLeft.length ? (
                  <BlockStack gap="200">
                    <Text as="p" tone="subdued">
                      {t("profileFields.list.presets")}
                    </Text>
                    <InlineStack gap="200">
                      {presetsLeft.map((p) => (
                        <Button
                          key={p.id}
                          size="slim"
                          icon={PlusIcon}
                          disabled={locked || full}
                          onClick={() => add(p.field)}
                        >
                          {t(`profileFields.presets.${p.field.key}.label`)}
                        </Button>
                      ))}
                    </InlineStack>
                  </BlockStack>
                ) : null}
                {full ? (
                  <Text as="p" tone="caution">
                    {t("profileFields.list.full", {
                      max: PROFILE_LIMITS.fields,
                    })}
                  </Text>
                ) : null}
              </BlockStack>
            </Card>
          </BlockStack>
        </Layout.AnnotatedSection>
      </Layout>
    </Page>
  );
}
