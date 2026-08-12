// Paleta validada (dataviz skill) — modo claro, único tema usado no app.
export const CHART_COLORS = {
  surface: "#fcfcfb",
  textPrimary: "#0b0b0b",
  textSecondary: "#52514e",
  muted: "#898781",
  gridline: "#e1e0d9",
  baseline: "#c3c2b7",
  good: "#0ca30c",
  critical: "#d03b3b",
  categorical: {
    blue: "#2a78d6",
    orange: "#eb6834",
    aqua: "#1baf7a",
    yellow: "#eda100",
    magenta: "#e87ba4",
    green: "#008300",
    violet: "#4a3aa7",
    red: "#e34948",
  },
  sequentialBlue: {
    150: "#b7d3f6",
    300: "#6da7ec",
    450: "#2a78d6",
    600: "#184f95",
  },
} as const;

// Cor fixa por forma de pagamento (ordem categórica fixa em todo o app).
export const PAYMENT_COLORS: Record<string, string> = {
  PIX: CHART_COLORS.categorical.blue,
  DINHEIRO: CHART_COLORS.categorical.orange,
  CARTAO: CHART_COLORS.categorical.aqua,
  FIADO: CHART_COLORS.categorical.yellow,
};

export const PAYMENT_LABELS: Record<string, string> = {
  PIX: "PIX",
  DINHEIRO: "Dinheiro",
  CARTAO: "Cartão",
  FIADO: "Fiado",
};
