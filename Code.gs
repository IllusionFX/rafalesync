/**
 * RafaleSync : reçoit les photos envoyées par les téléphones et les range dans Google Drive,
 * et sert de relais entre le téléphone maître et les participants.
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
    if (p.action === 'poll') return reply(poll(p));
    if (p.action === 'command') return reply(command(p));
    if (p.action === 'initUpload') return reply(initUpload(p));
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

/**
 * Gros fichiers (vidéos) : ouvre une session d'envoi Drive. Le téléphone envoie ensuite
 * directement à Google par morceaux, sans passer par le script (limité à ~50 Mo par requête).
 */
function initUpload(p) {
  const folder = sessionFolder(String(p.session || 'sans-seance'));
  const name = String(p.name).replace(/[\\/]/g, '_');
  if (folder.getFilesByName(name).hasNext()) return { ok: true, duplicate: true };
  const res = UrlFetchApp.fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true', {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify({ name: name, parents: [folder.getId()], mimeType: p.mime }),
      headers: {
        Authorization: 'Bearer ' + ScriptApp.getOAuthToken(),
        'X-Upload-Content-Type': p.mime,
        'X-Upload-Content-Length': String(p.size),
        Origin: p.origin  // autorise l'envoi depuis la page web (CORS)
      },
      muteHttpExceptions: true
    });
  if (res.getResponseCode() !== 200) {
    return { ok: false, error: 'Drive ' + res.getResponseCode() + ' ' + res.getContentText().slice(0, 200) };
  }
  const h = res.getAllHeaders();
  return { ok: true, uploadUrl: h['Location'] || h['location'] };
}

/** Un téléphone signale son état et récupère le dernier ordre du maître. */
function poll(p) {
  const cache = CacheService.getScriptCache();
  const now = Date.now();
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  let devices;
  try {
    devices = JSON.parse(cache.get('devices') || '{}');
    devices[String(p.device || 'Tel').slice(0, 20)] = { t: now, role: p.role, state: p.state || {} };
    for (const k in devices) if (now - devices[k].t > 60000) delete devices[k];
    cache.put('devices', JSON.stringify(devices), 3600);
  } finally {
    lock.releaseLock();
  }
  const cmd = JSON.parse(cache.get('cmd') || 'null');
  return { ok: true, now: now, cmd: cmd, devices: p.role === 'master' ? devices : undefined };
}

/** Le maître dépose un ordre (déclenchement ou annulation), valable 6 h. */
function command(p) {
  if (!p.cmd || !p.cmd.id) return { ok: false, error: 'ordre invalide' };
  CacheService.getScriptCache().put('cmd', JSON.stringify(p.cmd), 21600);
  return { ok: true };
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
