export const categories = [
  "Suporte e Tecnologia",
  "Gestão e Cadastros",
  "Gestão Financeira",
  "Gestão e Indicadores",
] as const;
export const environments = [
  "Produção",
  "Homologação",
  "Demonstração",
] as const;
export const iconNames = [
  "school",
  "boxes",
  "bug",
  "users",
  "banknote",
  "dashboard",
] as const;
export type Application = {
  id: string;
  name: string;
  description: string;
  url: string;
  category: string;
  environment: (typeof environments)[number];
  icon: (typeof iconNames)[number];
  active: boolean;
  order: number;
};
