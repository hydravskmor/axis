#!/usr/bin/env python3
"""Conferência do site aXis — roda sem dependências: python3 check.py

Verifica o que quebra silenciosamente numa página estática:
desenho referenciado que não existe, âncora morta, asset faltando,
tag desbalanceada, filtro sem categoria e classe usada sem CSS.
"""
import json, pathlib, re, sys
from html.parser import HTMLParser

ROOT = pathlib.Path(__file__).parent
html = (ROOT / "index.html").read_text(encoding="utf-8")
css = (ROOT / "styles.css").read_text(encoding="utf-8")
js = (ROOT / "script.js").read_text(encoding="utf-8")
catalog = json.loads(re.search(r"window\.AXIS_CATALOG\s*=\s*(\[.*\]);", (ROOT / "catalog.js").read_text(encoding="utf-8"), re.S).group(1))

errors, warnings = [], []

# ---- 1. ids de <defs> vs <use href> ----
defs = set(re.findall(r'<g id="([^"]+)"', html))
for ref in set(re.findall(r'<use href="#([^"]+)"', html)):
    if ref not in defs:
        errors.append(f"<use href=\"#{ref}\"> sem <g id> correspondente")

# ---- 2. glifo de cada produto ----
codes, slugs = [], []
for cat in catalog:
    slugs.append(cat["slug"])
    for p in cat["products"]:
        codes.append(p["code"])
        if f"gl-{p['art']}" not in defs:
            errors.append(f"{p['code']}: art \"{p['art']}\" não tem desenho gl-{p['art']}")
        for field in ("name", "summary", "application", "tag"):
            if not p.get(field):
                errors.append(f"{p['code']}: campo {field} vazio")
        if not p.get("specs"):
            errors.append(f"{p['code']}: sem especificações")
dup = {c for c in codes if codes.count(c) > 1}
if dup:
    errors.append(f"códigos duplicados: {sorted(dup)}")

# ---- 3. filtros da vitrine vs categorias do catálogo ----
filters = set(re.findall(r'data-filter="([^"]+)"', html)) - {"todos"}
if filters != set(slugs):
    errors.append(f"filtros {sorted(filters)} != categorias {sorted(slugs)}")
for goto in set(re.findall(r'data-goto="([^"]+)"', html)):
    if goto not in slugs:
        errors.append(f'data-goto="{goto}" não é categoria do catálogo')

# ---- 4. tags e ids ----
class Check(HTMLParser):
    VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link",
            "meta", "param", "source", "track", "wbr", "path", "circle", "rect",
            "use", "stop", "animate", "polygon", "line", "ellipse", "polyline"}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack, self.ids, self.bad = [], set(), []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if a.get("id"):
            if a["id"] in self.ids:
                self.bad.append(f'id duplicado: "{a["id"]}"')
            self.ids.add(a["id"])
        if tag not in self.VOID:
            self.stack.append((tag, self.getpos()[0]))

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in self.VOID and self.stack:
            self.stack.pop()

    def handle_endtag(self, tag):
        if tag in self.VOID:
            return
        if not self.stack:
            self.bad.append(f"</{tag}> sem abertura")
        elif self.stack[-1][0] != tag:
            self.bad.append(f"</{tag}> fecha <{self.stack[-1][0]}> da linha {self.stack[-1][1]}")
            self.stack.pop()
        else:
            self.stack.pop()

c = Check()
c.feed(html)
errors += c.bad
errors += [f"<{t}> da linha {ln} não foi fechada" for t, ln in c.stack]

for href in set(re.findall(r'href="#([^"]+)"', html)):
    if href and href not in c.ids and href not in defs:
        errors.append(f'href="#{href}" não existe na página')

# ---- 5. assets ----
for src in set(re.findall(r'(?:src|href)="((?!https?:|#|mailto:)[^"]+)"', html)):
    if not (ROOT / src).exists():
        errors.append(f"asset faltando: {src}")

# ---- 6. classes usadas sem regra no CSS (aviso) ----
used = set()
for attr in re.findall(r'class="([^"]+)"', html) + re.findall(r'class=\\"([^"\\]+)', js):
    used.update(attr.split())
declared = set(re.findall(r"\.(-?[A-Za-z_][\w-]*)", css))
for cls in sorted(used - declared):
    warnings.append(f"classe sem CSS: .{cls}")

print(f"catálogo: {len(catalog)} categorias, {len(codes)} produtos, {len(defs)} desenhos/ícones")
for w in warnings:
    print("  aviso:", w)


# ---- 7. teste funcional no navegador: python3 check.py --browser ----
def browser_test():
    """Roda vitrine, filtro, lista de orçamento e envio num Chrome headless."""
    import shutil, subprocess, tempfile, urllib.parse
    chrome = next((shutil.which(b) for b in
                   ("google-chrome", "chromium", "chromium-browser", "google-chrome-stable")
                   if shutil.which(b)), None)
    if not chrome:
        print("  (--browser ignorado: nenhum Chrome/Chromium encontrado)")
        return True

    runner = """
  <script>
  (function () {
    var out = [], ok = true, q = function (s) { return document.querySelector(s); },
        qq = function (s) { return document.querySelectorAll(s); };
    function t(n, c) { out.push((c ? "PASS " : "FAIL ") + n); if (!c) ok = false; }
    var total = qq("#products .card").length;
    t("cards renderizados", total === TOTAL);
    q('[data-filter="FIRST"]').click();
    t("filtro por categoria", qq("#products .card").length === FIRSTN);
    var btn = q("#products [data-add]"), code = btn.getAttribute("data-add");
    btn.click();
    t("item entra no orçamento", qq("#basketItems .basket__item").length === 1);
    t("botão marca o item", /No orçamento/.test(q("#products [data-add]").textContent));
    q("#products [data-add]").click();
    t("clicar de novo remove", qq("#basketItems .basket__item").length === 0);
    q("#products [data-add]").click();
    q("#f-nome").value = "Teste"; q("#f-telefone").value = "41999999999";
    q("#quoteForm").dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
    var url = window.__opened || "", msg = decodeURIComponent((url.split("text=")[1] || ""));
    t("envio abre o WhatsApp", url.indexOf("https://wa.me/") === 0);
    t("mensagem leva o item", msg.indexOf(code) > -1 && msg.indexOf("Teste") > -1);
    q("#burger").click();
    t("menu mobile abre", q("#navMobile").classList.contains("open"));
    q('[data-filter="todos"]').click();
    t("orçamento sobrevive ao refiltro",
      qq("#products .card").length === TOTAL && qq("#basketItems .basket__item").length === 1);
    var pre = document.createElement("pre");
    pre.textContent = "RESULTADO:" + (ok ? "OK" : "FALHOU") + "\\n" + out.join("\\n");
    document.body.appendChild(pre);
  })();
  </script>
"""
    runner = (runner.replace("TOTAL", str(len(codes)))
                    .replace("FIRSTN", str(len(catalog[0]["products"])))
                    .replace("FIRST", catalog[0]["slug"]))
    page = (html
            .replace("<head>", '<head>\n<base href="file://%s">' % urllib.parse.quote(str(ROOT) + "/"), 1)
            .replace('<script src="script.js"></script>',
                     '<script>window.__opened=null;window.open=function(u){window.__opened=u;};</script>\n'
                     '<script src="script.js"></script>', 1)
            .replace("</body>", runner + "</body>", 1))
    with tempfile.NamedTemporaryFile("w", suffix=".html", encoding="utf-8", delete=False) as f:
        f.write(page)
        tmp = f.name
    dom = subprocess.run([chrome, "--headless=new", "--disable-gpu", "--no-sandbox",
                          "--virtual-time-budget=5000", "--dump-dom", tmp],
                         capture_output=True, text=True).stdout
    block = dom.split("RESULTADO:")[-1] if "RESULTADO:" in dom else ""
    for line in block.splitlines():
        line = line.replace("</pre>", "").strip()
        if line.startswith(("PASS", "FAIL")):
            print("  ", line)
    if not block.startswith("OK"):
        print("  ✗ teste funcional falhou")
        return False
    return True

browser_ok = browser_test() if "--browser" in sys.argv else True

if errors or not browser_ok:
    print(f"\n{len(errors)} problema(s) de estrutura:" if errors else "")
    for e in errors:
        print("  ✗", e)
    sys.exit(1)
print("OK — sem problemas.")
