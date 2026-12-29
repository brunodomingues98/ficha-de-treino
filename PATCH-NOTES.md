# Ponto Fit — pacote de alterações de segurança

Este ZIP contém somente arquivos novos ou substituídos. Extraia seu conteúdo sobre a pasta raiz do repositório `ficha-de-treino`, preservando os demais arquivos e assets.

Arquivos incluídos:
- `.gitignore` (novo)
- `firebase.json` (novo)
- `firestore.rules` (novo)
- `package.json` (novo)
- `SECURITY_SETUP.md` (novo)
- `scripts/provision-admin.mjs` (novo)
- `api/gerar-dieta.js` (substituído)
- `assets/js/app.js` (substituído; envia o ID token na chamada da dieta)

Não publique as regras nem faça deploy da API antes de configurar as credenciais e executar os testes descritos em `SECURITY_SETUP.md`.
