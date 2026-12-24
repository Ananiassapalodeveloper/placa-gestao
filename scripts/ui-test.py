import re, sys
from playwright.sync_api import sync_playwright
B="http://localhost:3100"; OUT="/home/claude/placa-shots"
def ok(n, c): print(("OK   " if c else "FAIL ")+n)
with sync_playwright() as p:
    br=p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx=br.new_context(viewport={"width":1440,"height":900}, color_scheme="light"); pg=ctx.new_page()
    errs=[]; pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: errs.append(m.text) if m.type=="error" else None)
    pg.goto(B+"/login"); pg.get_by_role("button", name="Entrar").click(); pg.wait_for_url(B+"/")
    pg.wait_for_selector("text=Receita diária"); pg.wait_for_timeout(1200)
    pg.screenshot(path=f"{OUT}/dashboard-light.png", full_page=True)
    ok("dashboard mostra aviso de revisão pendente", pg.locator("text=à espera de revisão").count()==1)
    # tema escuro
    pg.get_by_label("Alterar tema").click(); pg.get_by_role("menuitem", name="Escuro").click(); pg.wait_for_timeout(800)
    ok("tema escuro aplicado", pg.evaluate("document.documentElement.classList.contains('dark')"))
    pg.screenshot(path=f"{OUT}/dashboard-dark.png", full_page=True)
    # revisão
    pg.goto(B+"/alojamentos?estado=pending_review"); 
    ok("lista de pendentes tem 'Hospedaria Teste'", pg.locator("text=Hospedaria Teste").count()==1)
    pg.locator("tr", has_text="Hospedaria Teste").get_by_role("link", name="Rever").click()
    pg.wait_for_selector("text=Revisão de imagens")
    pub=pg.get_by_role("button", name="Publicar")
    ok("Publicar bloqueado sem checklist", pub.is_disabled())
    pg.screenshot(path=f"{OUT}/revisao-dark.png", full_page=True)
    for i in range(3): pg.locator(f"#chk{i}").click()
    ok("Publicar liberta com 3 pontos confirmados", pub.is_enabled())
    pub.click(); pg.wait_for_selector("text=Estado de publicação"); 
    ok("estado passou a Público", pg.locator("text=Visível aos clientes").count()==1)
    # rejeição no alojamento 'Hotel Baía Azul' (imagem com morada)
    pg.goto(B+"/alojamentos?estado=pending_review"); pg.locator("tr", has_text="Hotel Baía Azul").get_by_role("link", name="Rever").click()
    pg.wait_for_selector("text=Revisão de imagens"); pg.get_by_role("button", name="Rejeitar…").click()
    ok("rejeição exige motivo", pg.get_by_role("button", name="Confirmar rejeição").is_disabled())
    pg.get_by_role("button", name="Imagem mostra a localização ou morada").click(); pg.get_by_role("button", name="Confirmar rejeição").click()
    pg.wait_for_selector("text=Motivo enviado"); ok("rejeitado com motivo guardado", True)
    # novo proprietário
    pg.goto(B+"/proprietarios"); pg.get_by_role("button", name="Novo proprietário").click()
    pg.fill("#name","Maria Pedro"); pg.fill("#email","maria.pedro@placa.ao"); pg.fill("#phone","923 555 111")
    pg.get_by_role("button", name="Criar conta").click(); pg.wait_for_selector("text=Credenciais para enviar")
    txt=pg.locator("pre").inner_text(); m=re.search(r"temporária: (\S+)", txt)
    ok("credenciais geradas", bool(m) and "maria.pedro@placa.ao" in txt); open("/tmp/maria-pw","w").write(m.group(1))
    pg.screenshot(path=f"{OUT}/proprietario-credenciais.png")
    # outras páginas renderizam
    for path in ["/utilizadores","/reservas","/pagamentos","/definicoes","/alojamentos"]:
        r=pg.goto(B+path); ok(f"{path} responde 200", r.status==200)
    pg.goto(B+"/pagamentos"); pg.screenshot(path=f"{OUT}/pagamentos-dark.png", full_page=True)
    ok("sem erros na consola", not errs); 
    if errs: print(errs[:3])
    br.close()
