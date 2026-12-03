async function start() {
  if (
    location.pathname === "/admin" ||
    location.pathname.startsWith("/admin/")
  ) {
    await import("./admin/entry");
    return;
  }
  if (new URLSearchParams(location.search).get("preview") === "draft")
    sessionStorage.setItem("abc-draft-preview", "1");
  if (new URLSearchParams(location.search).get("preview") === "off")
    sessionStorage.removeItem("abc-draft-preview");
  if (sessionStorage.getItem("abc-draft-preview") === "1") {
    try {
      const [{ readDraft }, { applyDraft }] = await Promise.all([
        import("./admin/storage"),
        import("./content"),
      ]);
      const d = await readDraft();
      if (d) applyDraft(d);
    } catch {
      sessionStorage.removeItem("abc-draft-preview");
    }
  }
  await import("./main");
}
void start();
