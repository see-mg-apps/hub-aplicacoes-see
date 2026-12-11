import type { Application } from "../types";
import { initialApplications } from "../data/applications";

// Fronteira para um futuro adaptador remoto. Esta versão opera apenas em memória.
export const localCatalog = {
  load(): Application[] {
    return initialApplications.map((app) => ({ ...app }));
  },
};
export function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR")
    .trim();
}
export function selectApplications(
  apps: Application[],
  query: string,
  category: string,
) {
  const term = normalize(query);
  return apps
    .filter(
      (app) =>
        app.active &&
        (category === "Todas" || app.category === category) &&
        normalize(`${app.name} ${app.description}`).includes(term),
    )
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, "pt-BR"));
}
export function isSafeUrl(value: string) {
  if (!value) return true;
  try {
    const url = new URL(value);
    return (
      ["https:", "http:"].includes(url.protocol) &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

export function configuration() {
  function endpoint(value: unknown) {
    if (typeof value !== "string" || !value) return "";
    const url = new URL(value);
    if (
      url.protocol !== "https:" ||
      url.hostname !== "script.google.com" ||
      !url.pathname.endsWith("/exec") ||
      url.username ||
      url.password ||
      url.hash ||
      url.search
    )
      throw new Error(
        "Configuração inválida: use a URL HTTPS /exec do Apps Script, sem parâmetros.",
      );
    return url.href;
  }
  return {
    catalogUrl: endpoint(import.meta.env.VITE_CATALOG_URL),
    adminUrl: endpoint(import.meta.env.VITE_ADMIN_URL),
  };
}
export async function loadCatalog(
  signal: AbortSignal,
): Promise<{ apps: Application[]; categories: string[] }> {
  const { catalogUrl } = configuration();
  if (!catalogUrl)
    return {
      apps: localCatalog.load(),
      categories: [...new Set(initialApplications.map((app) => app.category))],
    };
  const response = await fetch(catalogUrl, {
    signal,
    credentials: "omit",
    redirect: "follow",
  });
  if (!response.ok)
    throw new Error("Não foi possível consultar o catálogo remoto.");
  const data: unknown = await response.json();
  if (
    !data ||
    typeof data !== "object" ||
    !("applications" in data) ||
    !("categories" in data)
  )
    throw new Error("Resposta inválida do catálogo.");
  const { applications, categories: groups } = data;
  if (
    !Array.isArray(groups) ||
    groups.some((c) => typeof c !== "string" || !c.trim()) ||
    !Array.isArray(applications)
  )
    throw new Error("Resposta inválida do catálogo.");
  const ids = new Set<string>();
  for (const app of applications) {
    if (
      !app ||
      typeof app !== "object" ||
      typeof app.id !== "string" ||
      !app.id ||
      ids.has(app.id) ||
      typeof app.name !== "string" ||
      !app.name.trim() ||
      typeof app.description !== "string" ||
      !app.description.trim() ||
      typeof app.url !== "string" ||
      !app.url ||
      !isSafeUrl(app.url) ||
      !app.url.startsWith("https://") ||
      !groups.includes(app.category) ||
      !["school", "boxes", "bug", "users"].includes(app.icon) ||
      !["Produção", "Homologação", "Demonstração"].includes(app.environment) ||
      typeof app.active !== "boolean" ||
      !Number.isInteger(app.order) ||
      app.order < 1
    )
      throw new Error("Dados inválidos recebidos do catálogo.");
    ids.add(app.id);
  }
  return { apps: applications.filter((app) => app.active), categories: groups };
}
