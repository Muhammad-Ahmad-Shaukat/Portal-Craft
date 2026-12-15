// English is the source language. Every other language file must have exactly this shape
// (TypeScript checks it), so nothing can be left untranslated.
import { common } from "./en/common";
import { nav } from "./en/nav";
import { home } from "./en/home";
import { setup } from "./en/setup";
import { menu } from "./en/menu";
import { pages } from "./en/pages";
import { newPage } from "./en/newPage";
import { editor } from "./en/editor";
import { builder } from "./en/builder";
import { deals } from "./en/deals";
import { requests } from "./en/requests";
import { settings } from "./en/settings";
import { plans } from "./en/plans";
import { help } from "./en/help";
import { webhooks } from "./en/webhooks";
import { invoiceModule } from "./en/invoiceModule";
import { profileFields } from "./en/profileFields";
import { accountDeletion } from "./en/accountDeletion";

export const en = {
  common,
  nav,
  home,
  setup,
  menu,
  pages,
  newPage,
  editor,
  builder,
  deals,
  requests,
  settings,
  plans,
  help,
  webhooks,
  invoiceModule,
  profileFields,
  accountDeletion,
} as const;
