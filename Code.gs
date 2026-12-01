/**
 * RafaleSync : reçoit les photos envoyées par les téléphones et les range dans Google Drive.
 * Un sous-dossier est créé par séance (ex. 20261201_143000).
 *
 * 1. Remplace FOLDER_ID par l'ID du dossier Drive de destination
 *    (la partie après /folders/ dans l'adresse du dossier).
 * 2. Choisis un SECRET (mot de passe) : il faudra le saisir dans la page web.
 * 3. Déployer > Nouveau déploiement > Application Web
 *    - Exécuter en tant que : Moi
 *    - Qui a accès : Tout le monde
 *    puis copie l'URL qui se termine par /exec dans la page web.
 */
const FOLDER_ID = 'COLLE_ICI_L_ID_DU_DOSSIER';
const SECRET = 'change-moi';

function doPost(e) {
  try {
    const p = JSON.parse(e.postData.contents);
    if (p.secret !== SECRET) return reply({ ok: false, error: 'mot de passe incorrect' });
    if (!p.name || !p.data) return reply({ ok: false, error: 'requête incomplète' });

    const folder = sessionFolder(String(p.session || 'sans-seance'));
    const name = String(p.name).replace(/[\\/]/g, '_');

    // Pas de doublon si un envoi est relancé
    if (folder.getFilesByName(name).hasNext()) return reply({ ok: true, duplicate: true });

    const blob = Utilities.newBlob(Utilities.base64Decode(p.data), p.mime || 'image/jpeg', name);
    const file = folder.createFile(blob);
    return reply({ ok: true, id: file.getId() });
  } catch (err) {
    return reply({ ok: false, error: String(err) });
  }
}

function doGet() {
  return reply({ ok: true, message: 'RafaleSync est prêt' });
}

/** Sous-dossier de séance, créé une seule fois même si plusieurs téléphones envoient en même temps. */
function sessionFolder(session) {
  const root = DriveApp.getFolderById(FOLDER_ID);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const it = root.getFoldersByName(session);
    return it.hasNext() ? it.next() : root.createFolder(session);
  } finally {
    lock.releaseLock();
  }
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
