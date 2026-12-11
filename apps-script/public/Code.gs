// Projeto separado de LEITURA. Nunca copie funções administrativas para este projeto.
function doGet() {
  try {
    const id =
      PropertiesService.getScriptProperties().getProperty("SPREADSHEET_ID");
    if (!id) throw new Error("Not configured");
    // Sheets REST permite limitar o token ao escopo readonly. SpreadsheetApp exigiria
    // escopo de edição para openById. O token nunca é retornado ao navegador.
    const response = UrlFetchApp.fetch(
      "https://sheets.googleapis.com/v4/spreadsheets/" +
        encodeURIComponent(id) +
        "/values:batchGet?ranges=APLICACOES!A%3AK&ranges=CATEGORIAS!A%3AB&valueRenderOption=UNFORMATTED_VALUE",
      {
        headers: { Authorization: "Bearer " + ScriptApp.getOAuthToken() },
        muteHttpExceptions: true,
      },
    );
    if (response.getResponseCode() !== 200) throw new Error("Read failed");
    const ranges = JSON.parse(response.getContentText()).valueRanges;
    const categories = read_(ranges[1].values, ["name", "active"])
      .filter((c) => c.active === true)
      .map((c) => c.name);
    const applications = read_(ranges[0].values, [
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
    ])
      .filter((app) => app.active === true && categories.includes(app.category))
      .map((app) => ({
        id: app.id,
        name: app.name,
        description: app.description,
        url: app.url,
        category: app.category,
        icon: app.icon,
        environment: app.environment,
        active: true,
        order: app.order,
      }));
    return json_({ applications, categories });
  } catch (_) {
    return json_({ error: "Catálogo indisponível." });
  }
}
function read_(values, headers) {
  if (
    !Array.isArray(values) ||
    JSON.stringify(values[0]) !== JSON.stringify(headers)
  )
    throw new Error("Invalid schema");
  return values.slice(1).map((row) => {
    const item = {};
    headers.forEach((key, i) => (item[key] = row[i]));
    return item;
  });
}
function json_(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(
    ContentService.MimeType.JSON,
  );
}
function doPost() {
  return json_({ error: "Somente leitura." });
}
