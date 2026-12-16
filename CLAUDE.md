# Forja — diário de treino (PWA)

App web instalável (Android + iPhone), JS puro, sem build, sem servidor. Dono: Luis (personal trainer, CREF). Idioma: português do Brasil, resposta curta e direta. Online: https://luismodena.github.io/Forja/ (GitHub Pages, branch `main`, raiz).

## Decisões do Luis (não rediscutir)
- **Simples acima de tudo, sem firulas.** 3 telas: **Hoje** (registrar), **Evolução** (gráficos, fotos antes/depois, constância), **Avaliação** (ficha/PAR-Q, peso, medidas, dobras J&P escondidas).
- Também é vitrine para os alunos: marca (nome + CREF do personal) na Hoje; "mandar treino por link" (treino A/B/C dentro do `#t=` do link, sem servidor); resumo de evolução em imagem via Web Share.
- Descanso: o aluno digita o tempo; o app lembra o último por exercício. Timer visual + som; tela acesa (Wake Lock). **Nunca depender de vibração** (iPhone não tem).
- Foto só anexa (sem OCR); reduzida a ~1000px JPEG (armazenamento do iOS).
- Dados só no aparelho: `localStorage['forja.v2']`; fotos em IndexedDB (`forja`/`ph`). Backup = exportar/compartilhar JSON (inclui fotos) e restaurar.
- Compartilhar com o personal = **nível 1** (aluno envia resumo+arquivo por Web Share). Nível completo (sincronização/painel) fica para depois: registros têm `id` estável + `u` (updatedAt), `fmt:2`, exclusões em `S.del`, e **todo dado que sai passa por `buildShare()`** em app.js (único ponto). Não construir servidor sem o Luis pedir.
- LGPD: tela de consentimento (`CONSENT_VER`, grava data+versão aceita; desligável no Menu). **Texto-base: a redação final deve ser revisada por quem entenda de LGPD.** Mudou o texto → mudar `CONSENT_VER`.
- Estilo "Sobra": escuro com laranja/rosa, sem enfeite.

## Arquivos
- `index.html`, `style.css`, `app.js` (tudo da lógica/telas), `exercises.js` (biblioteca interna, usada só no seletor), `sw.js` (offline), `manifest.webmanifest`, ícones.
- **A cada versão: trocar `CACHE` em `sw.js` (ex.: `forja-v2.1`) e `APP_VER` em app.js.** Senão o celular não atualiza.
- Migração: `migrate()` converte `forja.v1` → v2 sozinho no 1º uso (o v1 fica intacto no aparelho). Backups v1 antigos também são aceitos na restauração.

## Enviar mudanças
`git add -A && git commit -m "..." && git push` (gh logado como LuisModena). Pages publica em ~1 min. Sem Java/Node nesta máquina: testar abrindo `python3 -m http.server` e o navegador do app.
**Testar em iPhone E Android a cada versão** (não há iPhone aqui; pedir ao Luis ou a um aluno).

## Instalar / atualizar (para o aluno)
- Android: abrir o endereço no Chrome → ⋮ → "Instalar app".
- iPhone: abrir no **Safari** → Compartilhar → "Adicionar à Tela de Início".
- Atualizar: abrir o app com internet; se aparecer "Atualizado ✓", tocar para recarregar (às vezes abrir 2x).
- Trocar de celular: Menu → Salvar backup → no novo, instalar e Menu → Restaurar.
