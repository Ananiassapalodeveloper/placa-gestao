#!/bin/bash
B=http://localhost:3100
j() { python3 -c "import sys,json; d=json.load(sys.stdin); print(eval(sys.argv[1]))" "$1"; }
chk() { if [ "$2" = "$3" ]; then echo "OK   $1"; else echo "FAIL $1 (esperado '$3', obtido '$2')"; fi; }
code() { curl -s -o /dev/null -w "%{http_code}" "$@"; }

chk "painel sem sessão redirecciona" "$(code $B/)" "307"
OT=$(curl -s -XPOST $B/api/app/auth/login -H 'content-type: application/json' -d '{"email":"dono@placa.ao","password":"123456"}' | j "d['token']")
CT=$(curl -s -XPOST $B/api/app/auth/login -H 'content-type: application/json' -d '{"email":"demo@placa.ao","password":"123456"}' | j "d['token']")
chk "admin não entra pela app" "$(code -XPOST $B/api/app/auth/login -H 'content-type: application/json' -d '{"email":"admin@placa.ao","password":"admin123"}')" "403"
chk "proprietário não se regista" "$(curl -s -XPOST $B/api/app/auth/register -H 'content-type: application/json' -d '{"name":"X","email":"x@x.ao","password":"123456","acceptedTerms":false}' | j "d['error'][:10]")" "É preciso "

PNG="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="
R=$(curl -s -XPOST $B/api/app/owner/properties -H "authorization: Bearer $OT" -H 'content-type: application/json' -d "{\"name\":\"Hospedaria Teste\",\"category\":\"hospedaria\",\"zone\":\"Viana\",\"address\":\"Rua 1\",\"lat\":-8.9,\"lng\":13.3,\"phone\":\"923111222\",\"images\":[\"$PNG\"],\"rooms\":[{\"name\":\"Simples\",\"price\":7000,\"total\":3}]}")
PID=$(echo "$R" | j "d['property']['id']")
chk "alojamento novo fica em revisão" "$(echo "$R" | j "d['property']['status']")" "pending_review"
chk "cliente sem token → 401" "$(code -XPOST $B/api/app/searches)" "401"
chk "cliente não usa API de proprietário" "$(code $B/api/app/owner/properties -H "authorization: Bearer $CT")" "401"

S=$(curl -s -XPOST $B/api/app/searches -H "authorization: Bearer $CT" -H 'content-type: application/json' -d '{"category":"hospedaria","zone":"Viana"}')
chk "alojamento em revisão NÃO aparece na pesquisa" "$(echo "$S" | j "any(r['id']=='$PID' for r in d['results'])")" "False"
chk "resultados grátis sem nome/telefone" "$(echo "$S" | j "any(('name' in r) or ('phone' in r) or ('lat' in r) for r in d['results'])")" "False"
SID=$(echo "$S" | j "d['searchId']")
FIRST=$(echo "$S" | j "d['results'][0]['id'] if d['results'] else ''")
echo "     (resultados: $(echo "$S" | j "len(d['results'])"), preço: $(echo "$S" | j "d['price']") Kz, primeiro: $FIRST)"

python3 scripts/publish.py "$PID" && echo "     (admin publicou $PID pela interface)"

# ---- depois de o admin publicar "Hospedaria Teste" pela interface ----
S=$(curl -s -XPOST $B/api/app/searches -H "authorization: Bearer $CT" -H 'content-type: application/json' -d '{"category":"hospedaria","zone":"Viana"}')
chk "após publicação aparece na pesquisa" "$(echo "$S" | j "any(r['id']=='$PID' for r in d['results'])")" "True"
ROOM=$(echo "$S" | j "[r for r in d['results'] if r['id']=='$PID'][0]['rooms'][0]['id']")
chk "reservar sem pagar é recusado" "$(code -XPOST $B/api/app/reservations -H "authorization: Bearer $CT" -H 'content-type: application/json' -d "{\"propertyId\":\"$PID\",\"roomId\":\"$ROOM\"}")" "409"
# cliente novo, sem nenhum pagamento
NT=$(curl -s -XPOST $B/api/app/auth/register -H 'content-type: application/json' -d '{"name":"Cliente Novo","phone":"930000000","email":"novo@mail.ao","password":"abcdef","acceptedTerms":true}' | j "d['token']")
chk "dados privados bloqueados sem pagamento (402)" "$(code $B/api/app/properties/$PID -H "authorization: Bearer $NT")" "402"
S2=$(curl -s -XPOST $B/api/app/searches -H "authorization: Bearer $NT" -H 'content-type: application/json' -d '{"category":"hospedaria","zone":"Viana"}'); SID2=$(echo "$S2" | j "d['searchId']")
P=$(curl -s -XPOST $B/api/app/payments -H "authorization: Bearer $NT" -H 'content-type: application/json' -d "{\"searchId\":\"$SID2\",\"method\":\"reference\"}")
REF=$(echo "$P" | j "d['payment']['reference']")
chk "pagamento nasce pendente" "$(echo "$P" | j "d['payment']['status']")" "pending"
chk "ainda bloqueado com pagamento pendente" "$(code $B/api/app/properties/$PID -H "authorization: Bearer $NT")" "402"
chk "webhook sem segredo é recusado" "$(code -XPOST $B/api/webhooks/payments -H 'content-type: application/json' -d "{\"reference\":\"$REF\"}")" "401"
chk "webhook confirma pagamento" "$(code -XPOST $B/api/webhooks/payments -H 'x-webhook-secret: placa-webhook-dev' -H 'content-type: application/json' -d "{\"reference\":\"$REF\"}")" "200"
D=$(curl -s $B/api/app/properties/$PID -H "authorization: Bearer $NT")
chk "desbloqueio revela o nome após confirmação" "$(echo "$D" | j "d['name']")" "Hospedaria Teste"
R=$(curl -s -XPOST $B/api/app/reservations -H "authorization: Bearer $NT" -H 'content-type: application/json' -d "{\"propertyId\":\"$PID\",\"roomId\":\"$ROOM\"}")
RID=$(echo "$R" | j "d['reservation']['id']")
chk "reserva criada como solicitada" "$(echo "$R" | j "d['reservation']['status']")" "requested"
chk "limite de 60 min" "$(echo "$R" | j "round((__import__('datetime').datetime.fromisoformat(d['reservation']['expiresAt'].replace('Z','+00:00'))-__import__('datetime').datetime.fromisoformat(d['reservation']['createdAt'].replace('Z','+00:00'))).total_seconds()/60)")" "60"
chk "reserva duplicada recusada" "$(code -XPOST $B/api/app/reservations -H "authorization: Bearer $NT" -H 'content-type: application/json' -d "{\"propertyId\":\"$PID\",\"roomId\":\"$ROOM\"}")" "409"
chk "quarto livre desceu para 2" "$(curl -s $B/api/app/owner/properties -H "authorization: Bearer $OT" | j "[p for p in d['properties'] if p['id']=='$PID'][0]['rooms'][0]['available']")" "2"
OR=$(curl -s $B/api/app/owner/reservations -H "authorization: Bearer $OT")
chk "proprietário vê cliente e telefone" "$(echo "$OR" | j "[r for r in d['reservations'] if r['id']=='$RID'][0]['client']['phone']")" "930000000"
OT2=$(curl -s -XPOST $B/api/app/auth/login -H 'content-type: application/json' -d '{"email":"beatriz@placa.ao","password":"123456"}' | j "d['token']")
chk "outro proprietário não mexe na reserva" "$(code -XPATCH $B/api/app/owner/reservations/$RID -H "authorization: Bearer $OT2" -H 'content-type: application/json' -d '{"status":"checked_in"}')" "409"
chk "proprietário passa a Hospedado" "$(curl -s -XPATCH $B/api/app/owner/reservations/$RID -H "authorization: Bearer $OT" -H 'content-type: application/json' -d '{"status":"checked_in"}' | j "d['reservation']['status']")" "checked_in"
chk "cliente já não cancela após hospedagem" "$(code -XDELETE $B/api/app/reservations/$RID -H "authorization: Bearer $NT")" "409"
chk "proprietário termina estadia" "$(curl -s -XPATCH $B/api/app/owner/reservations/$RID -H "authorization: Bearer $OT" -H 'content-type: application/json' -d '{"status":"completed"}' | j "d['reservation']['status']")" "completed"
chk "quarto libertado (3)" "$(curl -s $B/api/app/owner/properties -H "authorization: Bearer $OT" | j "[p for p in d['properties'] if p['id']=='$PID'][0]['rooms'][0]['available']")" "3"
# trocar imagens de um público → volta a revisão
chk "alterar imagens volta a Em revisão" "$(curl -s -XPATCH $B/api/app/owner/properties/$PID -H "authorization: Bearer $OT" -H 'content-type: application/json' -d "{\"images\":[\"$PNG\"]}" | j "d['property']['status']")" "pending_review"
chk "e desaparece da pesquisa" "$(curl -s -XPOST $B/api/app/searches -H "authorization: Bearer $CT" -H 'content-type: application/json' -d '{"category":"hospedaria","zone":"Viana"}' | j "any(r['id']=='$PID' for r in d['results'])")" "False"
# primeiro acesso da Maria (criada no painel)
PW=$(cat /tmp/maria-pw)
L=$(curl -s -XPOST $B/api/app/auth/login -H 'content-type: application/json' -d "{\"email\":\"maria.pedro@placa.ao\",\"password\":\"$PW\"}")
chk "proprietário criado no painel entra com a temporária" "$(echo "$L" | j "d['role']+':'+str(d['mustChangePassword'])")" "owner:True"
MT=$(echo "$L" | j "d['token']")
chk "troca a palavra-passe" "$(code -XPOST $B/api/app/auth/change-password -H "authorization: Bearer $MT" -H 'content-type: application/json' -d "{\"current\":\"$PW\",\"next\":\"nova1234\"}")" "200"
chk "entra com a nova" "$(curl -s -XPOST $B/api/app/auth/login -H 'content-type: application/json' -d '{"email":"maria.pedro@placa.ao","password":"nova1234"}' | j "d['mustChangePassword']")" "False"
