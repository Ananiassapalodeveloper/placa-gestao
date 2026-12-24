import sys
from playwright.sync_api import sync_playwright
B="http://localhost:3100"; pid=sys.argv[1]
with sync_playwright() as p:
    br=p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"]); pg=br.new_page()
    pg.goto(B+"/login"); pg.get_by_role("button", name="Entrar").click(); pg.wait_for_url(B+"/")
    pg.goto(f"{B}/alojamentos/{pid}"); pg.wait_for_selector("text=Revisão de imagens")
    for i in range(3): pg.locator(f"#chk{i}").click()
    pg.get_by_role("button", name="Publicar").click(); pg.wait_for_selector("text=Visível aos clientes"); br.close()
