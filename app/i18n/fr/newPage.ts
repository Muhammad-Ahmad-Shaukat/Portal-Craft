// "Add a page" screen (app/routes/app.pages.new.tsx)
export const newPage = {
  title: "Ajouter une page",
  subtitleSlot: "Cette page utilisera le lien de menu “{link}”. Choisissez un modèle pour commencer : vous pourrez tout modifier ensuite.",
  subtitle: "Choisissez un modèle pour commencer. Vous pourrez modifier chaque mot et chaque bloc ensuite.",
  back: "Pages de compte",
  limitBanner: {
    title: "Vous avez utilisé toutes les pages de votre forfait",
    body: "Le forfait {plan} comprend {max} pages. Passez à un forfait supérieur pour en ajouter, ou supprimez une page dont vous n'avez plus besoin.",
  },
  planBadge: "Forfait {plan}",
  includes: "Comprend : {blocks}",
  upgradeToUse: "Forfait supérieur requis",
  useTemplate: "Utiliser ce modèle",
  blank: {
    title: "Page vierge",
    body: "Partez de zéro et ajoutez vos propres blocs.",
    action: "Commencer avec une page vierge",
  },
};
