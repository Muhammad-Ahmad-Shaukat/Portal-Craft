import { Icon } from "@shopify/polaris";
import { iconFor } from "./icons";

type Color = "violet" | "blue" | "amber" | "pink" | "green" | "grey";

/** Colour per icon key, so a template or block looks the same on every screen. Others are violet. */
const COLORS: Record<string, Color> = {
  tracking: "blue",
  invoice: "blue",
  faq: "blue",
  contact: "blue",
  deals: "amber",
  wishlist: "pink",
  request: "green",
};

interface Props {
  /** Key from the icon map in icons.ts */
  icon: string;
  /** Use another icon but keep the tile (e.g. a lock or a plus) */
  source?: React.ComponentProps<typeof Icon>["source"];
  color?: Color;
  size?: "small" | "base" | "large";
}

/** Icon on a soft coloured square. Decorative: the name is always next to it. */
export function IconTile({ icon, source, color, size = "base" }: Props) {
  return (
    <span className="ac-icon" data-color={color ?? COLORS[icon] ?? "violet"} data-size={size} aria-hidden="true">
      <Icon source={source ?? iconFor(icon)} />
    </span>
  );
}
