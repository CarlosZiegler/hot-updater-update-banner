/** The banner's copy. Pass your own (from i18n) or start from one of `updateBannerTranslations`. */
export type UpdateBannerTranslations = {
  title: string;
  message: string;
  restart: string;
  /** Spoken label of the close button. */
  dismiss: string;
};

export const updateBannerTranslations = {
  en: { title: "Update ready", message: "Restart to apply changes", restart: "Restart", dismiss: "Dismiss" },
  de: {
    title: "Update bereit",
    message: "Zum Anwenden neu starten",
    restart: "Neu starten",
    dismiss: "Schließen",
  },
  es: {
    title: "Actualización lista",
    message: "Reinicia para aplicar los cambios",
    restart: "Reiniciar",
    dismiss: "Cerrar",
  },
  fr: {
    title: "Mise à jour prête",
    message: "Redémarre pour appliquer les modifications",
    restart: "Redémarrer",
    dismiss: "Fermer",
  },
  "pt-BR": {
    title: "Atualização pronta",
    message: "Reinicie para aplicar as alterações",
    restart: "Reiniciar",
    dismiss: "Dispensar",
  },
} as const satisfies Record<string, UpdateBannerTranslations>;

export type UpdateBannerLocale = keyof typeof updateBannerTranslations;
