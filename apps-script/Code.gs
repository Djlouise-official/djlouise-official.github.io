/**
 * Réservations DJ Louise : script Google Apps Script (gratuit).
 * À installer depuis le compte Google louisebooking975@gmail.com.
 *
 * 1. Le site envoie chaque demande ici (doPost).
 * 2. Louise reçoit un mail avec deux boutons : Accepter / Refuser.
 * 3. Accepter : l'événement est ajouté à son Google Agenda et le client
 *    reçoit un mail qui lui demande les infos pour le devis.
 *    Refuser : le client reçoit un mail poli.
 */

const LOUISE_EMAIL = 'louisebooking975@gmail.com';
const NOM_DJ = 'DJ Louise';

/* ---------- Réception d'une demande depuis le site ---------- */

function doPost(e) {
  if (e && e.postData && e.postData.type === 'text/plain') return apiGestion_(e.postData.contents); // espace DJ (Gestion.gs)
  const p = (e && e.parameter) || {};
  if (p.site) return texte('ok'); // piège à robots
  const champs = ['type', 'concernes', 'invites', 'date', 'debut', 'heures', 'adresse', 'prestation', 'nom', 'email', 'tel'];
  for (const c of champs) if (!String(p[c] || '').trim()) return texte('champ manquant : ' + c);
  if (!/^\S+@\S+\.\S+$/.test(p.email)) return texte('email invalide');

  const d = {};
  ['type', 'concernes', 'invites', 'date', 'debut', 'heures', 'fin', 'salle', 'adresse', 'prestation', 'nom', 'email', 'tel', 'message']
    .forEach(c => d[c] = String(p[c] || '').trim().slice(0, 2000));
  d.statut = 'en attente';
  d.recuLe = new Date().toISOString();

  const id = Utilities.getUuid();
  const jeton = Utilities.getUuid().replace(/-/g, '');
  d.jeton = jeton;
  PropertiesService.getScriptProperties().setProperty('demande_' + id, JSON.stringify(d));

  const base = ScriptApp.getService().getUrl();
  const lien = a => `${base}?id=${id}&t=${jeton}&a=${a}`;
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px">
      <h2 style="margin:0 0 6px">Nouvelle demande de réservation</h2>
      <p style="margin:0 0 16px;color:#555">${esc(d.type)} · ${esc(dateFr(d.date))}</p>
      ${tableau(d)}
      <p style="margin:24px 0 8px">
        <a href="${lien('accepter')}" style="background:#1f9d55;color:#fff;padding:14px 22px;border-radius:10px;text-decoration:none;font-weight:bold;display:inline-block;margin:0 8px 8px 0">✅ Accepter</a>
        <a href="${lien('refuser')}" style="background:#c0392b;color:#fff;padding:14px 22px;border-radius:10px;text-decoration:none;font-weight:bold;display:inline-block;margin:0 0 8px">❌ Refuser</a>
      </p>
      <p style="color:#777;font-size:13px">Chaque bouton ouvre une page de confirmation. Pour répondre directement au client, répondez à ce mail.</p>
    </div>`;
  MailApp.sendEmail({
    to: LOUISE_EMAIL,
    replyTo: d.email,
    subject: `🎧 Demande de réservation : ${d.type}, ${dateFr(d.date)} (${d.nom})`,
    htmlBody: html,
    name: 'Réservations ' + NOM_DJ,
  });
  return texte('ok');
}

/* ---------- Clic sur Accepter / Refuser dans le mail ---------- */

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (!p.id) {
    const g = routeGestion_(p); // espace de gestion privé (Gestion.gs)
    if (g) return g;
  }
  const d = lire(p.id);
  if (!d || d.jeton !== p.t) return page('Lien invalide', 'Cette demande est introuvable.');
  if (d.statut !== 'en attente') return page('Déjà traitée', `Cette demande a déjà été <b>${esc(d.statut)}</b>.`);
  const accepter = p.a === 'accepter';
  // Page de confirmation : évite qu'un simple aperçu du lien déclenche l'action.
  const t = HtmlService.createTemplate(`
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <div style="font-family:Arial,sans-serif;max-width:520px;margin:30px auto;padding:0 16px">
      <h2><?= titre ?></h2>
      <?!= recap ?>
      <button id="b" style="margin-top:20px;width:100%;padding:16px;font-size:18px;border:0;border-radius:12px;color:#fff;background:<?= couleur ?>"><?= bouton ?></button>
      <p id="r" style="font-size:17px"></p>
    </div>
    <script>
      document.getElementById('b').onclick = function () {
        this.disabled = true; this.textContent = 'Un instant…';
        google.script.run
          .withSuccessHandler(function (m) { document.getElementById('b').remove(); document.getElementById('r').innerHTML = m; })
          .withFailureHandler(function (err) { document.getElementById('r').textContent = 'Erreur : ' + err.message; })
          .decider(<?= id ?>, <?= jeton ?>, <?= action ?>);
      };
    </script>`);
  t.titre = accepter ? 'Accepter cette réservation ?' : 'Refuser cette réservation ?';
  t.recap = tableau(d);
  t.couleur = accepter ? '#1f9d55' : '#c0392b';
  t.bouton = accepter ? '✅ Oui, accepter' : '❌ Oui, refuser';
  t.id = p.id; t.jeton = p.t; t.action = accepter ? 'accepter' : 'refuser';
  return t.evaluate().setTitle('Réservation ' + NOM_DJ);
}

function decider(id, jeton, action) {
  const verrou = LockService.getScriptLock();
  verrou.waitLock(10000);
  try {
    const d = lire(id);
    if (!d || d.jeton !== jeton) throw new Error('demande introuvable');
    if (d.statut !== 'en attente') return 'Cette demande a déjà été ' + d.statut + '.';

    if (action === 'accepter') {
      const debut = dateHeure(d.date, d.debut);
      const fin = new Date(debut.getTime() + Number(d.heures) * 3600 * 1000);
      const ev = CalendarApp.getDefaultCalendar().createEvent(
        `🎧 ${d.type} : ${d.concernes}`,
        debut, fin,
        {
          location: [d.salle, d.adresse].filter(Boolean).join(', '),
          description: [
            `Client : ${d.nom}`, `Tél : ${d.tel}`, `Email : ${d.email}`,
            `Invités : ${d.invites}`, `Prestation : ${d.prestation}`,
            d.message ? `Message : ${d.message}` : '',
          ].filter(Boolean).join('\n'),
        });
      ev.addPopupReminder(24 * 60);
      d.evenementId = ev.getId();
      MailApp.sendEmail({
        to: d.email,
        replyTo: LOUISE_EMAIL,
        name: NOM_DJ,
        subject: `${NOM_DJ} : votre demande pour le ${dateFr(d.date)}`,
        htmlBody: `
          <div style="font-family:Arial,sans-serif;max-width:560px;line-height:1.5">
            <p>Bonjour ${esc(d.nom)},</p>
            <p>Merci pour votre demande ! Bonne nouvelle : je suis disponible le <b>${esc(dateFr(d.date))}</b> pour votre ${esc(d.type.toLowerCase())}.</p>
            <p>Pour vous préparer un devis sur mesure, pourriez-vous répondre à ce mail avec :</p>
            <ul>
              <li>le déroulé de la soirée (cocktail, repas, ouverture de bal, etc.)</li>
              <li>vos styles de musique préférés et ceux à éviter</li>
              <li>le matériel déjà disponible sur place (sono, lumières, micro)</li>
              <li>les contraintes du lieu (horaire de fin, accès pour le matériel, étage)</li>
              <li>votre budget approximatif, si vous en avez un</li>
            </ul>
            <p>Récapitulatif de votre demande :</p>
            ${tableau(d)}
            <p>À très vite,<br>Louise<br>${NOM_DJ}</p>
          </div>`,
      });
      d.statut = 'acceptée';
    } else {
      MailApp.sendEmail({
        to: d.email,
        replyTo: LOUISE_EMAIL,
        name: NOM_DJ,
        subject: `${NOM_DJ} : votre demande pour le ${dateFr(d.date)}`,
        htmlBody: `
          <div style="font-family:Arial,sans-serif;max-width:560px;line-height:1.5">
            <p>Bonjour ${esc(d.nom)},</p>
            <p>Merci beaucoup pour votre demande et pour votre confiance.</p>
            <p>Malheureusement, je ne suis pas disponible le <b>${esc(dateFr(d.date))}</b> et je ne pourrai donc pas assurer votre ${esc(d.type.toLowerCase())}.</p>
            <p>N'hésitez pas à me recontacter pour un prochain événement. Je vous souhaite une très belle fête !</p>
            <p>Bien à vous,<br>Louise<br>${NOM_DJ}</p>
          </div>`,
      });
      d.statut = 'refusée';
    }
    d.traiteLe = new Date().toISOString();
    PropertiesService.getScriptProperties().setProperty('demande_' + id, JSON.stringify(d));
    return action === 'accepter'
      ? '✅ Réservation acceptée. L\'événement est dans votre Google Agenda et le client a reçu un mail pour le devis.'
      : '❌ Réservation refusée. Le client a reçu un mail poli.';
  } finally {
    verrou.releaseLock();
  }
}

/* ---------- Outils ---------- */

/** Lancer une fois depuis l'éditeur pour autoriser Gmail et Agenda. */
function autoriser() {
  CalendarApp.getDefaultCalendar().getName();
  MailApp.getRemainingDailyQuota();
  GmailApp.getInboxUnreadCount(); // aperçu des mails dans l'espace de gestion
  UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo', { muteHttpExceptions: true }); // vérification des connexions
}

function lire(id) {
  if (!id) return null;
  const s = PropertiesService.getScriptProperties().getProperty('demande_' + id);
  return s ? JSON.parse(s) : null;
}

function dateHeure(date, heure) {
  const [y, m, j] = date.split('-').map(Number);
  const [h, mi] = heure.split(':').map(Number);
  return new Date(y, m - 1, j, h, mi); // fuseau horaire du script
}

function dateFr(date) {
  if (!date) return '';
  const [y, m, j] = date.split('-').map(Number);
  const jours = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const mois = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const dt = new Date(y, m - 1, j);
  return `${jours[dt.getDay()]} ${j} ${mois[m - 1]} ${y}`;
}

function tableau(d) {
  const lignes = [
    ['Événement', d.type], ['Pour', d.concernes], ['Invités', d.invites],
    ['Date', dateFr(d.date)],
    ['Horaires', `${d.debut.replace(':', 'h')}${d.fin ? ' → ' + d.fin : ''} (${d.heures} h)`],
    ['Lieu', [d.salle, d.adresse].filter(Boolean).join(', ')],
    ['Prestation', d.prestation],
    ['Client', d.nom], ['Email', d.email], ['Téléphone', d.tel],
    ['Message', d.message],
  ].filter(l => l[1]);
  return '<table style="border-collapse:collapse;width:100%;font-size:15px">' +
    lignes.map(([k, v]) => `<tr><td style="padding:6px 10px 6px 0;color:#666;vertical-align:top;white-space:nowrap">${k}</td><td style="padding:6px 0;font-weight:bold">${esc(v).replace(/\n/g, '<br>')}</td></tr>`).join('') +
    '</table>';
}

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function texte(s) {
  return ContentService.createTextOutput(s);
}

function page(titre, corps) {
  return HtmlService.createHtmlOutput(
    `<meta name="viewport" content="width=device-width,initial-scale=1"><div style="font-family:Arial,sans-serif;max-width:520px;margin:30px auto;padding:0 16px"><h2>${titre}</h2><p>${corps}</p></div>`
  ).setTitle('Réservation ' + NOM_DJ);
}
