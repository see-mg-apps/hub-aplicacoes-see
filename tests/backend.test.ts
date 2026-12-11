import { readFileSync } from "node:fs";
import vm from "node:vm";
import { expect, it } from "vitest";
function backend() {
  const sheets: Record<string, any> = {};
  let email = "";
  let available = true;
  let released = 0;
  let uid = 0;
  const db = {
    getSheetByName: (name: string) => sheets[name],
    insertSheet: (name: string) => {
      const data: any[][] = [];
      const sheet = {
        data,
        appendRow: (row: any[]) => data.push([...row]),
        setFrozenRows: () => {},
        getLastRow: () => data.length,
        getRange: (r: number, c: number, n: number, m: number) => ({
          getValues: () =>
            Array.from({ length: n }, (_, i) =>
              Array.from(
                { length: m },
                (_, j) => data[r - 1 + i]?.[c - 1 + j] ?? "",
              ),
            ),
          setValues: (values: any[][]) => {
            values.forEach((row, i) => (data[r - 1 + i] = [...row]));
          },
        }),
        deleteRow: (row: number) => data.splice(row - 1, 1),
      };
      sheets[name] = sheet;
      return sheet;
    },
  };
  const context = vm.createContext({
    ScriptApp: { getOAuthToken: () => "test-token-not-real" },
    UrlFetchApp: {
      fetch: () => ({
        getResponseCode: () => 200,
        getContentText: () =>
          JSON.stringify({
            valueRanges: [
              { values: sheets.APLICACOES.data },
              { values: sheets.CATEGORIAS.data },
            ],
          }),
      }),
    },
    PropertiesService: {
      getScriptProperties: () => ({ getProperty: () => "private-test-id" }),
    },
    SpreadsheetApp: { openById: () => db, flush: () => {} },
    Session: { getActiveUser: () => ({ getEmail: () => email }) },
    LockService: {
      getScriptLock: () => ({
        tryLock: () => available,
        releaseLock: () => released++,
      }),
    },
    Utilities: { getUuid: () => "uuid-" + ++uid },
    HtmlService: {
      createHtmlOutputFromFile: () => ({ setTitle: () => "ADMIN" }),
      createHtmlOutput: (s: string) => s,
    },
    ContentService: {
      createTextOutput: (text: string) => ({
        text,
        setMimeType() {
          return this;
        },
      }),
      MimeType: { JSON: "json" },
    },
  });
  vm.runInContext(
    readFileSync("apps-script/admin/Seed.gs", "utf8") +
      readFileSync("apps-script/admin/Code.gs", "utf8"),
    context,
  );
  return {
    api: context,
    sheets,
    setEmail: (value: string) => (email = value),
    setLock: (value: boolean) => (available = value),
    released: () => released,
    public() {
      vm.runInContext(
        readFileSync("apps-script/public/Code.gs", "utf8"),
        context,
      );
      return JSON.parse(context.doGet().text);
    },
  };
}
it("inicialização idempotente preserva edições e não cria administradores", () => {
  const b = backend();
  b.api.initialize_();
  b.sheets.APLICACOES.data[1][1] = "Editado";
  b.api.initialize_();
  expect(b.sheets.APLICACOES.data).toHaveLength(5);
  expect(b.sheets.APLICACOES.data[1][1]).toBe("Editado");
  expect(b.sheets.ADMINISTRADORES.data).toHaveLength(1);
  expect(b.sheets.HISTORICO.data).toHaveLength(9);
});
it("nega anônimos, externos, institucionais não listados e administradores inativos", () => {
  const b = backend();
  b.api.initialize_();
  for (const email of ["", "user@example.com", "user@educacao.mg.gov.br"]) {
    b.setEmail(email);
    expect(() => b.api.listApplications()).toThrow("Acesso negado");
    expect(() => b.api.createApplication({})).toThrow("Acesso negado");
  }
  b.sheets.ADMINISTRADORES.appendRow(["user@educacao.mg.gov.br", false]);
  expect(() => b.api.listApplications()).toThrow();
});
it("CRUD autorizado audita antes e depois, rejeita conflito e libera lock", () => {
  const b = backend();
  b.api.initialize_();
  b.setEmail("admin@educacao.mg.gov.br");
  b.sheets.ADMINISTRADORES.appendRow(["admin@educacao.mg.gov.br", true]);
  const initial = b.api.listApplications().applications[0];
  const created = b.api.createApplication({ ...initial, name: "Nova" });
  expect(created.createdAt).toBeTruthy();
  const edited = b.api.updateApplication(
    created.id,
    { ...created, name: "Editada" },
    created.updatedAt,
  );
  expect(edited.name).toBe("Editada");
  expect(() =>
    b.api.updateApplication(created.id, created, created.updatedAt),
  ).toThrow("Conflito");
  const inactive = b.api.setApplicationActive(
    edited.id,
    false,
    edited.updatedAt,
  );
  expect(inactive.active).toBe(false);
  b.api.deleteApplication(inactive.id, inactive.updatedAt);
  expect(b.api.listApplications().applications).toHaveLength(4);
  expect(b.sheets.HISTORICO.data.slice(-1)[0][5]).toBe("COMMITTED");
  expect(b.released()).toBeGreaterThan(4);
});
it("valida entrada e recusa operações concorrentes", () => {
  const b = backend();
  b.api.initialize_();
  b.setEmail("admin@educacao.mg.gov.br");
  b.sheets.ADMINISTRADORES.appendRow(["admin@educacao.mg.gov.br", true]);
  const app = b.api.listApplications().applications[0];
  for (const override of [
    { name: "=IMPORTXML()" },
    { url: "javascript:alert(1)" },
    { category: "Inexistente" },
    { order: 0 },
    { active: "true" },
    { icon: "invalid" },
  ])
    expect(() => b.api.createApplication({ ...app, ...override })).toThrow();
  b.setLock(false);
  expect(() => b.api.createApplication(app)).toThrow("Outra operação");
});
it("publicação contém somente ativos e não expõe administradores ou auditoria", () => {
  const b = backend();
  b.api.initialize_();
  b.sheets.APLICACOES.data[1][7] = false;
  const data = b.public();
  expect(data.applications).toHaveLength(3);
  expect(Object.keys(data).sort()).toEqual(["applications", "categories"]);
  expect(data.applications[0]).not.toHaveProperty("createdAt");
});
it("revalida a autorização em cada escrita após revogação", () => {
  const b = backend();
  b.api.initialize_();
  b.setEmail("admin@educacao.mg.gov.br");
  b.sheets.ADMINISTRADORES.appendRow(["admin@educacao.mg.gov.br", true]);
  const app = b.api.listApplications().applications[0];
  b.sheets.ADMINISTRADORES.data[1][1] = false;
  expect(() => b.api.updateApplication(app.id, app, app.updatedAt)).toThrow(
    "Acesso negado",
  );
  expect(() =>
    b.api.setApplicationActive(app.id, false, app.updatedAt),
  ).toThrow("Acesso negado");
  expect(() => b.api.deleteApplication(app.id, app.updatedAt)).toThrow(
    "Acesso negado",
  );
});
it("preserva a intenção de auditoria quando a gravação falha e libera o lock", () => {
  const b = backend();
  b.api.initialize_();
  b.setEmail("admin@educacao.mg.gov.br");
  b.sheets.ADMINISTRADORES.appendRow(["admin@educacao.mg.gov.br", true]);
  const app = b.api.listApplications().applications[0];
  b.sheets.APLICACOES.appendRow = () => {
    throw new Error("Quota");
  };
  const count = b.released();
  expect(() => b.api.createApplication(app)).toThrow("Quota");
  expect(b.sheets.HISTORICO.data.slice(-1)[0][5]).toBe("PENDING");
  expect(b.released()).toBe(count + 1);
});
