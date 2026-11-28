// Registers translated block / template text (see CatalogText in app/lib/catalog.ts).
import { registerCatalogText } from "../../lib/catalog";
import { es } from "./es";
import { fr } from "./fr";
import { nl } from "./nl";

registerCatalogText("es", es);
registerCatalogText("fr", fr);
registerCatalogText("nl", nl);
