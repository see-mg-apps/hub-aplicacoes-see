// Projeto ADMINISTRATIVO: executar como usuário que acessa; acesso restrito ao domínio.
const SCHEMA = {
  APLICACOES: [
    "id",
    "name",
    "description",
    "url",
    "category",
    "icon",
    "environment",
    "active",
    "order",
    "createdAt",
    "updatedAt",
  ],
  CATEGORIAS: ["name", "active"],
  ADMINISTRADORES: ["email", "active"],
  HISTORICO: [
    "operationId",
    "at",
    "actor",
    "action",
    "applicationId",
    "phase",
    "before",
    "after",
  ],
};
function db_() {
  const id =
    PropertiesService.getScriptProperties().getProperty("SPREADSHEET_ID");
  if (!id) throw new Error("Planilha não configurada.");
  return SpreadsheetApp.openById(id);
}
function sheet_(name) {
  const sheet = db_().getSheetByName(name);
  if (
    !sheet ||
    JSON.stringify(
      sheet.getRange(1, 1, 1, SCHEMA[name].length).getValues()[0],
    ) !== JSON.stringify(SCHEMA[name])
  )
    throw new Error("Estrutura da planilha inválida: " + name);
  return sheet;
}
function rows_(name) {
  const sheet = sheet_(name);
  if (sheet.getLastRow() < 2) return [];
  return sheet
    .getRange(2, 1, sheet.getLastRow() - 1, SCHEMA[name].length)
    .getValues()
    .map((row, index) => {
      const item = { _row: index + 2 };
      SCHEMA[name].forEach(
        (key, i) =>
          (item[key] = row[i] instanceof Date ? row[i].toISOString() : row[i]),
      );
      return item;
    });
}
function authorized_() {
  const email = String(Session.getActiveUser().getEmail() || "")
    .toLowerCase()
    .trim();
  if (
    !/^[^@\s]+@educacao\.mg\.gov\.br$/.test(email) ||
    !rows_("ADMINISTRADORES").some(
      (row) =>
        String(row.email).toLowerCase().trim() === email && row.active === true,
    )
  )
    throw new Error(
      "Acesso negado. Conta institucional não autorizada ou identidade indisponível.",
    );
  return email;
}
function locked_(callback) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000))
    throw new Error("Outra operação está em andamento. Tente novamente.");
  try {
    return callback();
  } finally {
    lock.releaseLock();
  }
}
function text_(value, max) {
  if (
    typeof value !== "string" ||
    !value.trim() ||
    value.trim().length > max ||
    /^[=+@-]/.test(value.trim()) ||
    /[\u0000-\u001f]/.test(value)
  )
    throw new Error("Texto inválido ou excede o limite.");
  return value.trim();
}
function validate_(input) {
  if (!input || typeof input !== "object")
    throw new Error("Registro inválido.");
  const value = {
    name: text_(input.name, 100),
    description: text_(input.description, 300),
    url: text_(input.url, 2048),
    category: text_(input.category, 100),
    icon: input.icon,
    environment: input.environment,
    active: input.active,
    order: input.order,
  };
  // Apps Script V8 não fornece URL global: validação conservadora de HTTPS absoluto.
  if (
    !/^https:\/\/[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?(?::[0-9]{1,5})?(?:[/?#][^\s\\]*)?$/i.test(
      value.url,
    )
  )
    throw new Error("Use URL HTTPS absoluta sem credenciais.");
  if (
    !rows_("CATEGORIAS").some(
      (c) => c.name === value.category && c.active === true,
    )
  )
    throw new Error("Categoria inválida ou inativa.");
  if (
    !["school", "boxes", "bug", "users"].includes(value.icon) ||
    !["Produção", "Homologação", "Demonstração"].includes(value.environment) ||
    typeof value.active !== "boolean" ||
    !Number.isSafeInteger(value.order) ||
    value.order < 1
  )
    throw new Error("Ícone, ambiente, status ou ordem inválidos.");
  return value;
}
function record_(value) {
  return SCHEMA.APLICACOES.map((key) => value[key]);
}
function clean_(row) {
  const { _row, ...value } = row;
  return value;
}
function audit_(actor, action, before, after, operationId, phase) {
  sheet_("HISTORICO").appendRow([
    operationId,
    new Date().toISOString(),
    actor,
    action,
    (after || before).id,
    phase,
    JSON.stringify(before || null),
    JSON.stringify(after || null),
  ]);
  SpreadsheetApp.flush();
}
function mutate_(action, input, id, expectedUpdatedAt) {
  return locked_(() => {
    const actor = authorized_();
    const row =
      action === "create"
        ? null
        : rows_("APLICACOES").find((item) => item.id === id);
    if (action !== "create" && !row)
      throw new Error("Aplicação não encontrada.");
    if (row && row.updatedAt !== expectedUpdatedAt)
      throw new Error(
        "Conflito: registro alterado. Recarregue antes de salvar.",
      );
    const before = row ? clean_(row) : null;
    const now = new Date().toISOString();
    const after =
      action === "delete"
        ? null
        : {
            ...validate_(
              action === "status" ? { ...before, active: input } : input,
            ),
            id: row ? row.id : Utilities.getUuid(),
            createdAt: row ? row.createdAt : now,
            updatedAt:
              row && now <= row.updatedAt
                ? new Date(new Date(row.updatedAt).getTime() + 1).toISOString()
                : now,
          };
    const op = Utilities.getUuid();
    // Registro de intenção antes da escrita: falhas parciais ficam detectáveis.
    audit_(actor, action, before, after, op, "PENDING");
    if (action === "delete") sheet_("APLICACOES").deleteRow(row._row);
    else if (row)
      sheet_("APLICACOES")
        .getRange(row._row, 1, 1, SCHEMA.APLICACOES.length)
        .setValues([record_(after)]);
    else sheet_("APLICACOES").appendRow(record_(after));
    SpreadsheetApp.flush();
    audit_(actor, action, before, after, op, "COMMITTED");
    return after;
  });
}
function listApplications() {
  authorized_();
  return {
    applications: rows_("APLICACOES").map(clean_),
    categories: rows_("CATEGORIAS")
      .filter((c) => c.active === true)
      .map((c) => c.name),
  };
}
function createApplication(input) {
  return mutate_("create", input);
}
function updateApplication(id, input, expectedUpdatedAt) {
  return mutate_("update", input, id, expectedUpdatedAt);
}
function setApplicationActive(id, active, expectedUpdatedAt) {
  return mutate_("status", active, id, expectedUpdatedAt);
}
function deleteApplication(id, expectedUpdatedAt) {
  return mutate_("delete", null, id, expectedUpdatedAt);
}
function doGet() {
  try {
    authorized_();
    return HtmlService.createHtmlOutputFromFile("Admin").setTitle(
      "Administração do Hub",
    );
  } catch (_) {
    return HtmlService.createHtmlOutput(
      "Acesso negado. Utilize uma conta institucional individualmente autorizada.",
    );
  }
}
function doPost() {
  throw new Error("Operação HTTP não disponível.");
}
// Função privada, executada apenas pelo responsável no editor. Não cria administradores.
function initialize_() {
  return locked_(() => {
    const db = db_();
    Object.keys(SCHEMA).forEach((name) => {
      let sheet = db.getSheetByName(name);
      if (!sheet) {
        sheet = db.insertSheet(name);
        sheet.appendRow(SCHEMA[name]);
        sheet.setFrozenRows(1);
      }
      sheet_(name);
    });
    ["Suporte e Tecnologia", "Gestão e Cadastros"].forEach((name) => {
      if (!rows_("CATEGORIAS").some((c) => c.name === name))
        sheet_("CATEGORIAS").appendRow([name, true]);
    });
    SEED_APPLICATIONS.forEach((input) => {
      if (rows_("APLICACOES").some((app) => app.id === input.id)) return;
      const now = new Date().toISOString();
      const value = {
        ...validate_(input),
        id: input.id,
        createdAt: now,
        updatedAt: now,
      };
      const op = Utilities.getUuid();
      audit_("SETUP", "seed", null, value, op, "PENDING");
      sheet_("APLICACOES").appendRow(record_(value));
      SpreadsheetApp.flush();
      audit_("SETUP", "seed", null, value, op, "COMMITTED");
    });
  });
}
