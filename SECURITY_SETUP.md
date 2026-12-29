# Pacote 1 — Acesso e Segurança (Ponto Fit)

## O que foi preparado

- `firestore.rules`: separa permissões de administrador, professor aprovado, aluno e usuário autônomo.
- `scripts/provision-admin.mjs`: cria a primeira conta de administrador (ou promove uma conta existente) sem editar documentos manualmente no Console.
- `api/gerar-dieta.js`: exige token Firebase, lê o perfil diretamente do Firestore, valida preferências e limita a três gerações por usuário/dia UTC.
- `assets/js/app.js`: envia o ID token Firebase no cabeçalho `Authorization`.
- `package.json`: adiciona Firebase Admin SDK para as funções serverless e o script administrativo.

## 1. Instalar dependências

Na raiz do projeto:

```bash
npm install
```

## 2. Preparar credenciais administrativas para provisionar o admin

Use uma máquina confiável. Uma opção é autenticar o Google Cloud CLI:

```bash
gcloud auth application-default login
```

A conta Google usada precisa de permissões administrativas no projeto Firebase `ficha-de-treino-ba542` (Firebase Authentication e Firestore). Se preferir uma service account, configure `GOOGLE_APPLICATION_CREDENTIALS` apontando para o JSON privado baixado pelo administrador do projeto. Nunca coloque esse JSON no repositório.

Execute:

```bash
FIREBASE_PROJECT_ID=ficha-de-treino-ba542 node scripts/provision-admin.mjs
```

O script pergunta o e-mail. Se a conta não existir, pergunta o nome, cria a conta com uma senha temporária aleatória e gera um link seguro para definir a senha. Se já existir, preserva as credenciais atuais. Antes de conceder o papel, exige digitar `PROMOVER`. O script atribui a custom claim `admin: true` e grava `role: admin` no documento do usuário.

Depois, o administrador deve entrar novamente no Ponto Fit para receber um ID token atualizado.

## 3. Configurar variáveis na Vercel

Em Project Settings → Environment Variables, configure:

- `ANTHROPIC_API_KEY`: chave da API Anthropic já usada pelo projeto.
- `FIREBASE_PROJECT_ID`: `ficha-de-treino-ba542`.
- `FIREBASE_SERVICE_ACCOUNT_JSON`: conteúdo JSON completo de uma service account com acesso ao Firebase Authentication (verificação de ID token) e Firestore (leitura do usuário e transação de limite). Armazene como variável privada, nunca em `assets/` ou no Git.

A mesma service account pode ser usada em ambiente Preview e Production, mas configure os ambientes necessários explicitamente.

## 4. Publicar regras do Firestore

Revise `firestore.rules` e publique pelo Firebase CLI:

```bash
firebase deploy --only firestore:rules --project ficha-de-treino-ba542
```

Se ainda não usa Firebase CLI, instale-o e faça login com uma conta que tenha permissão de publicar regras. Não substitua as regras de produção antes de executar os testes descritos abaixo.

## 5. Testes obrigatórios antes de produção

- Usuário sem login não consegue ler/escrever `users`.
- Autônomo consegue criar e atualizar apenas seu perfil permitido; não consegue mudar `role` para `admin` ou `professor`.
- Professor recém-cadastrado (`status: pendente`) não consegue listar, criar, editar ou excluir alunos.
- Professor aprovado consegue listar e alterar treino/nutrição apenas dos próprios alunos.
- Aluno consegue ler seu documento, registrar histórico/cargas e consultar somente o professor ao qual está vinculado.
- Aluno não consegue alterar `role`, `professorId`, treinos ou nutrição.
- Usuário comum não consegue ler nem alterar `_apiUsage`.
- API de dieta rejeita chamadas sem token, token inválido, perfil que não seja autônomo e quarta chamada no mesmo dia UTC.

## Observações

- A API agora usa o perfil salvo no Firestore; não confia em `perfil` enviado pelo navegador.
- A chave pública `apiKey` do Firebase no frontend identifica o projeto e não é uma credencial administrativa. A chave privada da Anthropic e a service account nunca devem estar no frontend.
- O limite diário usa transação Firestore e é aplicado no servidor. Documentos `_apiUsage` são inacessíveis aos clientes.
- O provisionamento do primeiro admin deve ser executado apenas por alguém autorizado a administrar o projeto Firebase.
