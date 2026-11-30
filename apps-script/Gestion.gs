/**
 * Espace de gestion DJ Louise (privé).
 * Même projet Apps Script que les réservations, pour partager les demandes.
 *
 * Accès : uniquement le compte Google de Louise.
 *  - Le déploiement « Gestion » est réglé sur « Qui peut accéder : Seulement moi ».
 *  - En plus, chaque fonction vérifie que la personne connectée est bien Louise.
 */

const SITE = 'https://djlouise-official.github.io/';

/* Liens du Linktree par défaut (les mêmes que sur le site). */
const LIENS_DEFAUT = [
  { k: 'ig', n: 'Instagram', s: '@louise__official_', h: 'https://www.instagram.com/louise__official_/', v: true },
  { k: 'tt', n: 'TikTok', s: '@djlouise_official', h: 'https://www.tiktok.com/@djlouise_official', v: true },
  { k: 'yt', n: 'YouTube', s: '@djlouise1914', h: 'https://www.youtube.com/@djlouise1914', v: true },
  { k: 'sc', n: 'SoundCloud', s: 'Mixes à écouter', h: 'https://on.soundcloud.com/7czRdTiLeoIwWsBEVV', v: true },
  { k: 'fb', n: 'Facebook', s: 'Actus et événements', h: 'https://www.facebook.com/share/1AKiNxeRNi/', v: true },
  { k: 'pf', n: 'Portfolio', s: 'Presskit 2025 : bio et références', h: 'portfolio/', v: true },
  { k: 'cal', n: 'Réserver DJ Louise', s: 'Mariages, soirées, événements', h: 'booking/', v: true, book: true },
];
const ICONES = ['ig', 'tt', 'yt', 'sc', 'fb', 'pf', 'cal', 'web'];

/* ---------- Accès ---------- */

function estLouise_() {
  return String(Session.getActiveUser().getEmail() || '').toLowerCase() === LOUISE_EMAIL;
}

function verifier_() {
  if (!API_OK_ && !estLouise_()) throw new Error('Accès réservé à DJ Louise.');
}

/* ---------- Connexion depuis le site (bouton « Se connecter avec Google ») ---------- */

/* Adresses autorisées à ouvrir l'espace (en minuscules). */
const ADRESSES_AUTORISEES = [
  'louisebooking975@gmail.com',
  'louiseaimee764@gmail.com',
  'mimilamarseillaise@gmail.com',
  'mireille_landucci@yahoo.fr',
  'louise.amat@outlook.fr',
];
/* Identifiant client Google (console Google Cloud > Identifiants). */
const CLIENT_ID_GOOGLE = '129452522155-l5n39rlpstc72ftapqtqeairqivl19c5.apps.googleusercontent.com';
let API_OK_ = false;
const API_FONCTIONS = {
  gestionDonnees, gestionDecider, gestionNote, gestionAjouter, gestionAnnuler, gestionSupprimer,
  gestionAgenda, gestionMails, gestionMailMasquer, gestionMailCorbeille, gestionLiens,
};

/** Vérifie auprès de Google le jeton de connexion, puis l'adresse. */
function verifierJeton_(jeton) {
  if (!CLIENT_ID_GOOGLE || !jeton) return null;
  const cache = CacheService.getScriptCache();
  const cle = 'jt_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, jeton));
  const deja = cache.get(cle);
  if (deja) return deja;
  const r = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(jeton), { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return null;
  const i = JSON.parse(r.getContentText());
  const email = String(i.email || '').toLowerCase();
  if (i.aud !== CLIENT_ID_GOOGLE) return null;
  if (String(i.email_verified) !== 'true') return null;
  if (['accounts.google.com', 'https://accounts.google.com'].indexOf(i.iss) < 0) return null;
  if (Number(i.exp) * 1000 < Date.now()) return null;
  if (ADRESSES_AUTORISEES.indexOf(email) < 0) return null;
  const reste = Math.min(600, Math.floor(Number(i.exp) - Date.now() / 1000));
  if (reste > 30) cache.put(cle, email, reste);
  return email;
}

/* Après une connexion Google réussie, l'appareil reçoit une clé de session
   aléatoire valable 30 jours : elle n'a plus à se reconnecter à chaque fois.
   Seule l'empreinte de la clé est gardée ici ; « Se déconnecter » l'efface. */
const SESSION_JOURS = 30;
function empreinte_(x) {
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, x));
}
function creerSession_(email) {
  const cle = 's.' + Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  const fin = Date.now() + SESSION_JOURS * 864e5;
  PropertiesService.getScriptProperties().setProperty('session_' + empreinte_(cle), JSON.stringify({ e: email, x: fin }));
  nettoyerSessions_();
  return { t: cle, x: fin };
}
function lireSession_(cle) {
  const props = PropertiesService.getScriptProperties();
  const nom = 'session_' + empreinte_(cle);
  const v = props.getProperty(nom);
  if (!v) return null;
  const o = JSON.parse(v);
  if (o.x < Date.now() || ADRESSES_AUTORISEES.indexOf(o.e) < 0) { props.deleteProperty(nom); return null; }
  return o.e;
}
function nettoyerSessions_() {
  const props = PropertiesService.getScriptProperties();
  const tout = props.getProperties();
  Object.keys(tout).forEach(function (k) {
    if (k.indexOf('session_') !== 0) return;
    try { if (JSON.parse(tout[k]).x < Date.now()) props.deleteProperty(k); } catch (e) { props.deleteProperty(k); }
  });
}

/** Appels de l'espace depuis le site : POST texte JSON {f, a, t}. */
function apiGestion_(corps) {
  let rep;
  try {
    const q = JSON.parse(corps);
    const t = String(q.t || '');
    const parSession = t.indexOf('s.') === 0;
    if (parSession && q.f === 'deconnexion') {
      PropertiesService.getScriptProperties().deleteProperty('session_' + empreinte_(t));
      return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
    }
    const email = parSession ? lireSession_(t) : verifierJeton_(t);
    if (!email) {
      rep = { ok: false, connexion: true, err: 'Cette adresse n\'a pas accès à l\'espace DJ.' };
    } else {
      const f = API_FONCTIONS[q.f];
      if (!f) throw new Error('fonction inconnue');
      API_OK_ = true;
      rep = { ok: true, r: f.apply(null, Array.isArray(q.a) ? q.a : []) };
      if (!parSession) rep.session = creerSession_(email);
    }
  } catch (e) {
    rep = { ok: false, err: String(e && e.message || e) };
  } finally {
    API_OK_ = false;
  }
  return ContentService.createTextOutput(JSON.stringify(rep)).setMimeType(ContentService.MimeType.JSON);
}

/** Appelé par doGet quand il n'y a pas de demande dans l'adresse. */
function routeGestion_(p) {
  if (p.app === 'liens') return liensPublics_();
  if (estLouise_()) {
    return HtmlService.createHtmlOutputFromFile('GestionPage')
      .setTitle('DJ Louise · Gestion')
      .addMetaTag('viewport', 'width=device-width,initial-scale=1,viewport-fit=cover')
      .setFaviconUrl(SITE + 'assets/icone-espace-dj.png');
  }
  if (p.app === 'gestion') return page('Accès réservé', 'Cet espace est réservé à DJ Louise. Connectez-vous avec son compte Google.');
  return null; // laisse doGet afficher « Lien invalide »
}

/* ---------- Demandes et notes ---------- */

function gestionDonnees() {
  verifier_();
  const props = PropertiesService.getScriptProperties().getProperties();
  const demandes = [];
  Object.keys(props).forEach(k => {
    if (k.indexOf('demande_') !== 0) return;
    try {
      const d = JSON.parse(props[k]);
      d.id = k.slice(8);
      d.notes = props['note_' + d.id] || '';
      delete d.jeton;
      demandes.push(d);
    } catch (e) { /* demande illisible : ignorée */ }
  });
  return { demandes: demandes, liens: lireLiens_(), linktree: SITE };
}

/** Accepter / Refuser depuis l'espace : exactement comme les boutons du mail. */
function gestionDecider(id, action) {
  verifier_();
  if (action !== 'accepter' && action !== 'refuser') throw new Error('action inconnue');
  const d = lire(id);
  if (!d) throw new Error('Demande introuvable.');
  return decider(id, d.jeton, action);
}

function gestionNote(id, note) {
  verifier_();
  if (!lire(id)) throw new Error('Demande introuvable.');
  const p = PropertiesService.getScriptProperties();
  const t = String(note || '').slice(0, 8000);
  if (t) p.setProperty('note_' + id, t); else p.deleteProperty('note_' + id);
  return true;
}

/* ---------- Dates ajoutées à la main (réservées ailleurs) ---------- */

function gestionAjouter(x) {
  verifier_();
  x = x || {};
  const t = (k, n) => String(x[k] || '').trim().slice(0, n || 500);
  const d = {
    type: t('type', 60), concernes: t('concernes', 120), invites: t('invites', 20),
    date: t('date', 10), debut: t('debut', 5), heures: t('heures', 5), fin: '',
    salle: t('salle', 200), adresse: t('adresse', 300), prestation: t('prestation', 200),
    nom: t('nom', 120), email: t('email', 200), tel: t('tel', 40), message: '',
  };
  if (!d.type) throw new Error('Indiquez le type d\'événement.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.date)) throw new Error('Indiquez la date.');
  if (!/^\d{2}:\d{2}$/.test(d.debut)) throw new Error('Indiquez l\'heure de début.');
  const h = Number(String(d.heures).replace(',', '.'));
  d.heures = String(h > 0 && h <= 24 ? h : 4);

  const debut = dateHeure(d.date, d.debut);
  const fin = new Date(debut.getTime() + Number(d.heures) * 3600 * 1000);
  const ev = CalendarApp.getDefaultCalendar().createEvent(
    `🎧 ${d.type}${d.concernes ? ' : ' + d.concernes : ''}`, debut, fin, {
      location: [d.salle, d.adresse].filter(Boolean).join(', '),
      description: [d.nom && `Client : ${d.nom}`, d.tel && `Tél : ${d.tel}`, d.email && `Email : ${d.email}`,
        d.prestation && `Prestation : ${d.prestation}`, 'Ajouté depuis l\'espace DJ'].filter(Boolean).join('\n'),
    });
  ev.addPopupReminder(24 * 60);

  d.statut = 'acceptée';
  d.source = 'manuel';
  d.recuLe = d.traiteLe = new Date().toISOString();
  d.jeton = Utilities.getUuid().replace(/-/g, '');
  d.evenementId = ev.getId();
  const id = Utilities.getUuid();
  const p = PropertiesService.getScriptProperties();
  p.setProperty('demande_' + id, JSON.stringify(d));
  const note = String(x.notes || '').slice(0, 8000);
  if (note) p.setProperty('note_' + id, note);
  return id;
}

/** Annule une date acceptée : retire l'événement de l'agenda et prévient le client par mail. */
function gestionAnnuler(id, mot) {
  verifier_();
  const verrou = LockService.getScriptLock();
  verrou.waitLock(10000);
  try {
    const d = lire(id);
    if (!d) throw new Error('Date introuvable.');
    if (d.statut !== 'acceptée') return 'Cette date est déjà ' + d.statut + '.';
    if (d.evenementId) {
      try { const ev = CalendarApp.getDefaultCalendar().getEventById(d.evenementId); if (ev) ev.deleteEvent(); } catch (e) { /* déjà supprimé */ }
    }
    const message = String(mot || '').trim().slice(0, 2000);
    let mailEnvoye = false;
    if (/^\S+@\S+\.\S+$/.test(d.email || '')) {
      MailApp.sendEmail({
        to: d.email,
        replyTo: LOUISE_EMAIL,
        name: NOM_DJ,
        subject: `${NOM_DJ} : annulation de votre ${String(d.type || 'événement').toLowerCase()} du ${dateFr(d.date)}`,
        htmlBody: `
          <div style="font-family:Arial,sans-serif;max-width:560px;line-height:1.5">
            <p>Bonjour ${esc(d.nom)},</p>
            <p>Je suis vraiment désolée, mais je ne pourrai finalement pas assurer votre ${esc(String(d.type || 'événement').toLowerCase())} du <b>${esc(dateFr(d.date))}</b>.</p>
            ${message ? `<p>${esc(message).replace(/\n/g, '<br>')}</p>` : ''}
            <p>Je vous prie de m'excuser pour ce changement. N'hésitez pas à répondre à ce mail si vous avez la moindre question.</p>
            <p>Bien à vous,<br>Louise<br>${NOM_DJ}</p>
          </div>`,
      });
      mailEnvoye = true;
    }
    d.statut = 'annulée';
    d.annuleeLe = new Date().toISOString();
    if (message) d.motifAnnulation = message;
    PropertiesService.getScriptProperties().setProperty('demande_' + id, JSON.stringify(d));
    return mailEnvoye
      ? 'Date annulée. Le client a reçu un mail d\'annulation et l\'événement est retiré de votre agenda.'
      : 'Date annulée et retirée de votre agenda (pas d\'email client, aucun mail envoyé).';
  } finally {
    verrou.releaseLock();
  }
}

/** Supprime une date ajoutée à la main (et son événement dans l'agenda). */
function gestionSupprimer(id) {
  verifier_();
  const d = lire(id);
  if (!d || d.source !== 'manuel') throw new Error('Seules les dates ajoutées à la main peuvent être supprimées.');
  if (d.evenementId) {
    try { const ev = CalendarApp.getDefaultCalendar().getEventById(d.evenementId); if (ev) ev.deleteEvent(); } catch (e) { /* déjà supprimé */ }
  }
  const p = PropertiesService.getScriptProperties();
  p.deleteProperty('demande_' + id);
  p.deleteProperty('note_' + id);
  return true;
}

/* ---------- Agenda Google ---------- */

function gestionAgenda(debutIso, finIso) {
  verifier_();
  const tz = Session.getScriptTimeZone();
  const f = (dt, m) => Utilities.formatDate(dt, tz, m);
  return CalendarApp.getDefaultCalendar()
    .getEvents(new Date(debutIso), new Date(finIso))
    .slice(0, 400)
    .map(ev => {
      const jour = ev.isAllDayEvent();
      const deb = jour ? ev.getAllDayStartDate() : ev.getStartTime();
      return {
        id: ev.getId(),
        titre: ev.getTitle() || '(sans titre)',
        j: f(deb, 'yyyy-MM-dd'),
        h: jour ? '' : f(deb, 'HH:mm') + ' – ' + f(ev.getEndTime(), 'HH:mm'),
        lieu: ev.getLocation() || '',
      };
    });
}

/* ---------- Aperçu des mails ---------- */

function gestionMails() {
  verifier_();
  const masques = lireMasques_();
  return GmailApp.getInboxThreads(0, 40).filter(t => masques.indexOf(t.getId()) < 0).slice(0, 20).map(t => {
    const ms = t.getMessages();
    const m = ms[ms.length - 1];
    return {
      id: t.getId(),
      sujet: t.getFirstMessageSubject() || '(sans objet)',
      de: m.getFrom(),
      date: m.getDate().toISOString(),
      extrait: m.getPlainBody().replace(/\s+/g, ' ').trim().slice(0, 180),
      nonLu: t.isUnread(),
      nb: ms.length,
    };
  });
}

function lireMasques_() {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('mails_masques') || '[]'); } catch (e) { return []; }
}

/** Cache un mail dans l'espace seulement (il reste dans Gmail). */
function gestionMailMasquer(id) {
  verifier_();
  const ids = (Array.isArray(id) ? id : [id]).map(x => String(x || '').slice(0, 40)).filter(Boolean).slice(0, 50);
  const m = lireMasques_().filter(x => ids.indexOf(x) < 0);
  m.unshift.apply(m, ids);
  PropertiesService.getScriptProperties().setProperty('mails_masques', JSON.stringify(m.slice(0, 300)));
  return true;
}

/** Met un mail à la corbeille (récupérable 30 jours dans Gmail). */
function gestionMailCorbeille(id) {
  verifier_();
  const ids = (Array.isArray(id) ? id : [id]).map(String).slice(0, 50);
  ids.forEach(x => { const t = GmailApp.getThreadById(x); if (t) t.moveToTrash(); });
  return true;
}

/* ---------- Liens du Linktree ---------- */

function lireLiens_() {
  const s = PropertiesService.getScriptProperties().getProperty('liens');
  try { return s ? JSON.parse(s) : LIENS_DEFAUT; } catch (e) { return LIENS_DEFAUT; }
}

function gestionLiens(liens) {
  verifier_();
  if (!Array.isArray(liens) || liens.length > 20) throw new Error('Liste de liens invalide.');
  const propres = liens.map(l => {
    const h = String(l.h || '').trim();
    if (!/^https:\/\/\S+$/i.test(h) && !/^[a-z0-9][a-z0-9\-\/]*$/i.test(h)) {
      throw new Error('Adresse invalide pour « ' + (l.n || '?') + ' » : elle doit commencer par https://');
    }
    const n = String(l.n || '').trim().slice(0, 60);
    if (!n) throw new Error('Chaque lien doit avoir un nom.');
    return {
      k: ICONES.indexOf(l.k) >= 0 ? l.k : 'web',
      n: n,
      s: String(l.s || '').trim().slice(0, 80),
      h: h.slice(0, 500),
      v: l.v !== false,
      book: !!l.book,
    };
  });
  PropertiesService.getScriptProperties().setProperty('liens', JSON.stringify(propres));
  return propres;
}

/** Lu par le Linktree (public) : uniquement les liens visibles. */
function liensPublics_() {
  const visibles = lireLiens_().filter(l => l.v !== false)
    .map(l => ({ k: l.k, n: l.n, s: l.s, h: l.h, book: !!l.book }));
  return ContentService.createTextOutput(JSON.stringify(visibles))
    .setMimeType(ContentService.MimeType.JSON);
}
