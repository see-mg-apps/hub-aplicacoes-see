import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import App from "./App";
import { initialApplications } from "./data/applications";
import { loadCatalog } from "./services/catalog";
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
it("apresenta os seis links reais em novas abas seguras e identifica a fonte local", async () => {
  render(<App />);
  const links = await screen.findAllByRole("link", { name: /Acessar/ });
  expect(links).toHaveLength(6);
  initialApplications.forEach((app) => {
    const link = screen.getByRole("link", {
      name: `Acessar ${app.name} (abre em nova aba)`,
    });
    expect(link).toHaveAttribute("href", app.url);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });
  expect(screen.getByText(/Catálogo inicial local/)).toBeVisible();
});
it("filtra Repasses SGD por Gestão Financeira", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(
    await screen.findByRole("button", { name: "Gestão Financeira" }),
  );
  const card = screen.getByRole("article");
  expect(card).toHaveTextContent("Repasses SGD");
  expect(card).toHaveTextContent("Produção");
  expect(card.querySelector(".artwork-banknote svg")).toBeInTheDocument();
});
it("filtra o painel de produção por Gestão e Indicadores", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(
    await screen.findByRole("button", { name: "Gestão e Indicadores" }),
  );
  const card = screen.getByRole("article");
  expect(card).toHaveTextContent("Painel Gerencial — Caixa Escolar");
  expect(card).toHaveTextContent("Produção");
  expect(card.querySelector(".artwork-dashboard svg")).toBeInTheDocument();
});
it("combina busca sem acentos, categoria e estado vazio", async () => {
  const user = userEvent.setup();
  render(<App />);
  await screen.findAllByRole("article");
  await user.type(screen.getByRole("searchbox"), "correcao");
  expect(screen.getAllByRole("article")).toHaveLength(1);
  await user.click(screen.getByRole("button", { name: "Gestão e Cadastros" }));
  expect(screen.getByText("Nenhuma aplicação encontrada")).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Limpar filtros" }));
  expect(screen.getAllByRole("article")).toHaveLength(6);
});
it("não oferece gravações simuladas sem administração configurada", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(screen.getByRole("button", { name: /Área administrativa/ }));
  expect(screen.getByText(/Administração ainda não configurada/)).toBeVisible();
  expect(
    screen.queryByRole("button", { name: "Adicionar aplicação" }),
  ).not.toBeInTheDocument();
});
it("encaminha à administração Google sem simular login", async () => {
  vi.stubEnv("VITE_ADMIN_URL", "https://script.google.com/macros/s/admin/exec");
  const user = userEvent.setup();
  render(<App />);
  await user.click(screen.getByRole("button", { name: /Área administrativa/ }));
  expect(
    screen.getByRole("link", { name: /Entrar na administração/ }),
  ).toHaveAttribute("href", "https://script.google.com/macros/s/admin/exec");
});
it("não substitui falha remota silenciosamente por catálogo local e permite tentar novamente", async () => {
  vi.stubEnv(
    "VITE_CATALOG_URL",
    "https://script.google.com/macros/s/catalog/exec",
  );
  const fetcher = vi
    .fn()
    .mockRejectedValueOnce(new Error("CORS"))
    .mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        applications: [initialApplications[0]],
        categories: ["Suporte e Tecnologia"],
      }),
    });
  vi.stubGlobal("fetch", fetcher);
  const user = userEvent.setup();
  render(<App />);
  await screen.findByRole("alert");
  expect(screen.queryByRole("article")).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Tentar novamente" }));
  await screen.findByRole("heading", { name: "Painel de Bugs" });
  expect(screen.getAllByRole("article")).toHaveLength(1);
  await waitFor(() =>
    expect(screen.queryByRole("alert")).not.toBeInTheDocument(),
  );
});
it("rejeita dados remotos inválidos e remove inativos", async () => {
  vi.stubEnv(
    "VITE_CATALOG_URL",
    "https://script.google.com/macros/s/catalog/exec",
  );
  const fetcher = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({
      applications: [{ ...initialApplications[0], url: "javascript:alert(1)" }],
      categories: ["Suporte e Tecnologia"],
    }),
  });
  vi.stubGlobal("fetch", fetcher);
  await expect(loadCatalog(new AbortController().signal)).rejects.toThrow(
    "Dados inválidos",
  );
  fetcher.mockResolvedValue({
    ok: true,
    json: async () => ({
      applications: [{ ...initialApplications[0], active: false }],
      categories: ["Suporte e Tecnologia"],
    }),
  });
  expect((await loadCatalog(new AbortController().signal)).apps).toEqual([]);
});
