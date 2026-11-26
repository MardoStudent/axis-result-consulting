# Brancher le formulaire client sur un Google Sheet (email pro d'Axis)

Objectif : les réponses du formulaire tombent, une ligne par client, dans un
Google Sheet **possédé par `contact@axisresult.com`**.

Cas B : `contact@axisresult.com` n'est pas encore un compte Google. On en crée
un gratuit sur cette même adresse (sans changer la messagerie existante).

---

## Étape A — Créer un compte Google sur l'email d'Axis

1. Aller sur **accounts.google.com/signup**
2. Cliquer **« Utiliser mon adresse e-mail actuelle à la place »** (lien sous les champs).
3. Saisir **contact@axisresult.com**.
4. Google envoie un **code de vérification** à cette boîte → le récupérer
   (vérifier les spams) et le saisir.
5. Terminer (mot de passe, etc.).

→ `contact@axisresult.com` est maintenant un compte Google gratuit.

## Étape B — Créer le tableur

1. Connecté avec `contact@axisresult.com`, aller sur **sheets.google.com** →
   nouveau tableur vide.
2. Le renommer, par ex. **« Diagnostics de marque — Axis »**.

## Étape C — Le « pont » (Apps Script)

1. Dans le tableur : menu **Extensions → Apps Script**.
2. Effacer le code présent, coller le script ci-dessous (`Code.gs`).
3. **Enregistrer** (icône disquette).
4. **Déployer → Nouveau déploiement**.
5. Type : **Application Web**.
6. Réglages : *Exécuter en tant que* = **Moi** ; *Qui a accès* = **Tout le monde**.
7. **Déployer**, puis autoriser les accès quand Google le demande.
8. **Copier l'URL de l'application Web** (elle se termine par `/exec`).

## Étape D — M'envoyer l'URL

Colle-moi l'URL `…/exec`. Je la branche dans le formulaire, je teste un envoi
(une ligne doit apparaître dans le tableur), puis je pousse. Tu auras ton lien :
`https://axisresult.com/?form=cadrage-boukannen`

---

## Le script à coller (`Code.gs`)

```javascript
function doPost(e) {
  try {
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);

    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    var data = JSON.parse(e.postData.contents);
    var keys = Object.keys(data);

    // En-têtes à la première ligne si la feuille est vide
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(keys);
    }

    // Aligne les valeurs sur l'ordre des colonnes existantes
    var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    var row = headers.map(function (h) {
      return data[h] !== undefined ? data[h] : '';
    });
    sheet.appendRow(row);

    lock.releaseLock();
    return ContentService.createTextOutput(JSON.stringify({ result: 'ok' }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ result: 'error', message: String(err) })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}
```

Note technique : le formulaire envoie en `fetch` mode `no-cors` (Apps Script ne
renvoie pas d'en-têtes CORS). La donnée arrive quand même dans le tableur ; le
formulaire affiche l'écran de fin après l'envoi.
