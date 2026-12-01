# RafaleSync, version web

Une page web à ouvrir dans Chrome sur chaque téléphone. À l'heure fixée, tous les téléphones prennent une rafale au même instant, puis envoient les photos dans un dossier Google Drive (un sous-dossier par séance).

Aucune appli à installer, aucune connexion Google sur les téléphones.

## Mise en place (une seule fois, environ 15 min)

### 1. Le script qui reçoit les photos (Google Apps Script)
1. Dans Google Drive, crée un dossier, par exemple `RafaleSync`. Ouvre-le et copie l'ID qui suit `/folders/` dans l'adresse.
2. Va sur https://script.google.com, puis **Nouveau projet**, et colle le contenu de `Code.gs`.
3. Remplace `COLLE_ICI_L_ID_DU_DOSSIER` par l'ID du dossier, et `change-moi` par un mot de passe de ton choix.
4. **Déployer → Nouveau déploiement**, choisis le type **Application Web** :
   - Exécuter en tant que : **Moi**
   - Qui a accès : **Tout le monde**
5. Autorise l'accès à Drive. Google affiche un écran « appli non validée » : clique sur *Paramètres avancés*, puis *Accéder à… (non sécurisé)*. C'est normal, c'est ton propre script.
6. Copie l'**URL de l'application Web**, celle qui se termine par `/exec`.

Pour vérifier : ouvre cette URL dans un navigateur. Elle doit afficher `{"ok":true,"message":"RafaleSync est prêt"}`.

### 2. Héberger la page en HTTPS (obligatoire pour la caméra)
La solution la plus simple est **GitHub Pages**, gratuite :
1. Crée un dépôt sur github.com, par exemple `rafalesync`, et ajoute-y le fichier `index.html`.
2. Va dans **Settings → Pages → Branch : main**, puis **Save**.
3. Une minute plus tard, la page est en ligne sur `https://<ton-pseudo>.github.io/rafalesync/`.

Le dépôt peut être public : la page ne contient ni l'URL du script ni le mot de passe. Ces deux informations restent dans le navigateur de chaque téléphone.

Autres options : Netlify, Cloudflare Pages, ou ton propre serveur, du moment que c'est en HTTPS.

### 3. Configurer les téléphones
1. Sur un premier téléphone, ouvre la page. Dans **Réglages**, colle l'URL `/exec` et le mot de passe.
2. Dans **Prise de vue**, règle l'heure, le nombre d'images, l'intervalle et l'avance.
3. Dans **Réglages**, appuie sur **Copier un lien de configuration** et envoie ce lien aux autres téléphones (SMS, WhatsApp…).
4. Sur chaque téléphone : ouvre le lien, donne un **nom** (Tel1, Tel2…), appuie sur **Démarrer la caméra**, puis sur **ARMER**.

## Mode maître (un téléphone commande les autres)
Dans **Prise de vue → Mode** :
- **Maître**, sur le téléphone qui commande : tu règles l'heure (ou le délai), le nombre d'images, l'intervalle et l'avance, puis tu appuies sur **DÉCLENCHER TOUS LES TÉLÉPHONES** (ou **Tous dans X s**). La liste « Téléphones connectés » affiche l'état de chacun : prêt, armé ✓, caméra arrêtée, précision de l'heure, photos en attente. **Annuler pour tous** annule l'ordre partout.
- **Participant**, sur les autres téléphones : démarre la caméra et laisse la page ouverte. L'ordre arrive en 3 s environ. Le participant s'arme alors tout seul, avec les réglages du maître.
- La case « Ce téléphone prend aussi des photos » décide si le maître fait partie de la prise de vue.
- Le lien de configuration copié depuis le maître ouvre directement les autres téléphones en mode **Participant**.

Le maître passe par ton script Google pour joindre les participants : les téléphones n'ont pas besoin d'être sur le même Wi-Fi, la 4G suffit. Choisis une heure au moins 10 s dans le futur, pour que tout le monde reçoive l'ordre à temps.

⚠ **Après une mise à jour de `Code.gs`** : recolle le nouveau code dans l'éditeur Apps Script, enregistre, puis va dans **Déployer → Gérer les déploiements → crayon → Nouvelle version → Déployer**. L'URL `/exec` ne change pas.

## Vidéo (pour choisir les images au montage)
Coche **Filmer aussi** et règle **avant / après** (en secondes). Chaque téléphone filme alors de *avant* s avant l'heure cible jusqu'à *après* s après. En mode maître, ces réglages sont envoyés aux participants avec l'ordre. Mets **Nb d'images = 0** pour ne garder que la vidéo.
- **Format :** MP4 (H.264) si le téléphone le permet, sinon WebM. Le débit se règle dans Réglages (20 Mbit/s par défaut).
- **Son :** il est enregistré si l'option est cochée dans Réglages. C'est le moyen le plus précis de caler les vidéos entre elles au montage : un clap, puis la synchro audio automatique de Premiere ou DaVinci Resolve.
- **Repère dans le nom du fichier :** `20261201_143000_Tel2_VIDEO_debut-2135ms.mp4` signifie que la vidéo commence 2,135 s avant 14:30:00. L'instant cible se trouve donc à 2,135 s dans la vidéo (à une ou deux images près).
- **Envoi :** les vidéos de plus de 25 Mo partent directement vers Drive, par morceaux de 8 Mo.

⚠ La vidéo a besoin de la nouvelle version de `Code.gs`. Au premier déploiement de cette version, Google redemande une autorisation (« se connecter à un service externe ») : accepte-la.

## Choix de l'objectif
Sur chaque téléphone, **Capteur / objectif** liste les caméras que le navigateur peut utiliser : grand-angle, principal, téléobjectif, frontale. Ce choix est propre à chaque téléphone, il n'est pas transmis par le lien partagé. Quand le téléphone le permet, un curseur **Zoom** apparaît aussi.

Chrome ne voit pas toujours tous les objectifs. Selon le modèle, certains capteurs (souvent l'ultra grand-angle ou le téléobjectif) ne sont pas exposés aux pages web. Seule l'appli photo du constructeur y a accès.

## Pendant la séance
- Garde la page **au premier plan**, écran allumé : la page demande au téléphone de ne pas se mettre en veille.
- L'horloge en grand doit afficher la même chose sur tous les téléphones. La ligne verte indique la précision de la synchro.
- **Démarrer dans X s** lance la rafale après un délai (au-delà de 20 s, l'heure est arrondie à la dizaine de secondes, pour que des téléphones lancés à quelques secondes d'écart partent ensemble). Pratique aussi pour un essai à blanc.
- Le champ Heure se remplit avec les chiffres seuls (143000 donne 14:30:00) : les « : » s'ajoutent tout seuls.

## Comment la synchro fonctionne
- **Heure :** la page interroge un serveur d'heure (time.akamai.com) une douzaine de fois et croise les mesures. La précision obtenue est en général de ±5 à 25 ms. La page se resynchronise toutes les 2 minutes, puis une dernière fois environ 20 s avant l'heure.
- **Images :** la caméra filme en continu. La page retient les images dont l'**heure réelle de capture**, fournie par Chrome, tombe dans la fenêtre voulue. Le délai de traitement de la caméra n'entre donc pas en jeu.
- **Contrôle :** chaque fichier porte son écart réel avec l'heure cible. Par exemple, `20261201_143000_Tel2_03_+0012ms.jpg` correspond à Tel2, 3e image, capturée 12 ms après 14:30:00.

## Limites par rapport à une appli Android native
- **Résolution :** les images sont extraites du flux vidéo, donc 1080p ou 4K selon le téléphone, et pas en pleine résolution photo (12 à 50 Mpx).
- **Cadence :** environ 30 images/s maximum. Entre deux téléphones, l'écart peut aller jusqu'à une demi-image (±17 ms), en plus de l'erreur de synchro.
- **Navigateur :** utilise **Chrome sur Android**. Safari sur iPhone fonctionne en partie, mais ne fournit pas toujours l'heure de capture. La page utilise alors la « latence estimée » des Réglages et l'indique dans le journal.
- **Réseau :** si le Wi-Fi bloque time.akamai.com, la page bascule sur d'autres sources moins précises (±50 à 100 ms).
- **Photos en attente :** elles restent stockées dans le navigateur jusqu'à leur envoi, même si la page est rechargée. « Enregistrer sur ce téléphone » permet de les télécharger directement.
