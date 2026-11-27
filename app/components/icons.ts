import {
  TextIcon,
  TextBlockIcon,
  ImageIcon,
  ButtonIcon,
  AlertCircleIcon,
  MinusIcon,
  QuestionCircleIcon,
  PhoneIcon,
  DeliveryIcon,
  ReceiptIcon,
  DiscountIcon,
  HeartIcon,
  ReturnIcon,
  EditIcon,
  LinkIcon,
  PageIcon,
} from "@shopify/polaris-icons";

export const ICONS: Record<string, any> = {
  heading: TextIcon,
  text: TextBlockIcon,
  image: ImageIcon,
  button: ButtonIcon,
  banner: AlertCircleIcon,
  divider: MinusIcon,
  faq: QuestionCircleIcon,
  contact: PhoneIcon,
  tracking: DeliveryIcon,
  invoice: ReceiptIcon,
  deals: DiscountIcon,
  wishlist: HeartIcon,
  request: ReturnIcon,
  edit: EditIcon,
  links: LinkIcon,
  page: PageIcon,
};

export const iconFor = (key: string) => ICONS[key] ?? PageIcon;
