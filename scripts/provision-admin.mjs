/**
 * Provisiona o primeiro administrador do Ponto Fit.
 * Executar localmente com credenciais administrativas do Firebase.
 * Nunca publicar credenciais de service account no repositório ou no navegador.
 */
import { applicationDefault, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { createInterface } from 'node:readline/promises';
import { randomBytes } from 'node:crypto';
import { stdin as input, stdout as output } from 'node:process';

const projectId = process.env.FIREBASE_PROJECT_ID || 'ficha-de-treino-ba542';
const rl = createInterface({ input, output });

function ask(question) {
  return rl.question(question);
}

async function main() {
  const app = getApps()[0] || initializeApp({
    credential: applicationDefault(),
    projectId
  });
  const auth = getAuth(app);
  const db = getFirestore(app);

  console.log(`\nPonto Fit — provisionamento do administrador inicial`);
  console.log(`Projeto Firebase: ${projectId}\n`);

  const email = (await ask('E-mail que será administrador: ')).trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('E-mail inválido.');

  let user;
  let existing = true;
  try {
    user = await auth.getUserByEmail(email);
    console.log(`Conta existente encontrada: ${user.uid}`);
  } catch (error) {
    if (error.code !== 'auth/user-not-found') throw error;
    existing = false;
  }

  if (!existing) {
    const displayName = (await ask('Nome do administrador: ')).trim();
    if (!displayName) throw new Error('O nome é obrigatório.');
    const temporaryPassword = randomBytes(36).toString('base64url');
    user = await auth.createUser({ email, password: temporaryPassword, displayName, emailVerified: false });
    console.log(`Conta criada no Firebase Authentication: ${user.uid}`);
  }

  const confirmation = await ask(`\nConfirme digitando PROMOVER para conceder acesso ADMIN a ${email}: `);
  if (confirmation !== 'PROMOVER') {
    if (!existing) {
      await auth.deleteUser(user.uid);
      console.log('Confirmação cancelada. A conta recém-criada foi removida.');
    } else {
      console.log('Operação cancelada. Nenhuma permissão foi alterada.');
    }
    return;
  }

  const customClaims = { ...(user.customClaims || {}), admin: true };
  await auth.setCustomUserClaims(user.uid, customClaims);

  await db.collection('users').doc(user.uid).set({
    uid: user.uid,
    name: user.displayName || email.split('@')[0],
    email,
    role: 'admin',
    adminProvisionedAt: new Date().toISOString()
  }, { merge: true });

  console.log('\nAdministrador provisionado com sucesso.');
  console.log(`UID: ${user.uid}`);
  if (!existing) {
    const resetLink = await auth.generatePasswordResetLink(email);
    console.log('\nLink seguro para definir a senha da nova conta (compartilhe apenas com o administrador):');
    console.log(resetLink);
  }
  console.log('O administrador deve entrar novamente no Ponto Fit para receber um ID token atualizado.');
}

main()
  .catch(error => {
    console.error('\nFalha ao provisionar administrador:', error.message);
    process.exitCode = 1;
  })
  .finally(() => rl.close());
