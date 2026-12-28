# CampusOS

[**Ouvrir la démo**](https://ghaaani.github.io/campus-os/) · [English](README.md) · [Code](docs/app.js) · [Test](tests/smoke.py)

Un registre scolaire pour saisir les présences, consulter les frais simulés et gérer le statut des étudiants. Le jeu d’essai contient sept dossiers actifs et un dossier archivé, tous fictifs.

![CampusOS — aperçu sur ordinateur](docs/preview.webp)

## Réalisé avec

- **Langages :** HTML, CSS et JavaScript pour l’application, Python pour le test navigateur
- **Dans le navigateur :** modules ES, `localStorage`, `<dialog>` natif, Web Audio, presse-papiers, SVG et export CSV
- **Tests et hébergement :** Playwright et GitHub Pages
- **Compétences :** design d’interface, accès au clavier, mise en page adaptative, règles de gestion avec annulation

Sans framework ni compilation.

## Prise en main rapide

1. Au 15 décembre 2026, cliquez sur **Mark the rest present**. Le taux de présence passe de 57 % à 86 % sans modifier l’absence existante. **Undo** annule la saisie avant tout changement de filtre ou de présence. L’appel se fait aussi au clavier avec P, L, A et les flèches. Un second appui sur la même marque l’efface.
2. Sélectionnez **ST-101** pour voir ses sept derniers jours renseignés, simulez un versement de 500 MAD puis archivez le dossier. Affichez **Archived** et réactivez-le. Le versement reste enregistré.
3. **Call the roll** fait l’appel un étudiant à la fois avec P, L ou A. Chaque marque se pose comme un tampon, et la fin donne une note à copier pour l’administration. **Undo this roll** annule tout l’appel.
4. Changez de date, filtrez par filière et sélectionnez **Enroll student** pour créer un identifiant anonyme.
5. **Export CSV** enregistre la sélection avec la date, le statut, la présence et les soldes.

## Fonctionnement

### Règles de gestion

- Chaque étudiant fictif reçoit un identifiant stable et incrémental. L’archivage le retire de la liste active. La réactivation conserve ses présences et ses versements.
- La date sélectionnée détermine les présences. Le taux correspond aux présents et aux retardataires divisés par l’effectif filtré, y compris les lignes non renseignées. La saisie groupée remplit uniquement ces lignes. Seule la dernière opération groupée en cours est réversible.
- Le reste à payer correspond aux frais initiaux moins le crédit d’ouverture et les versements simulés. Les montants sont des entiers positifs en dirhams plafonnés au solde. L’annulation retire la dernière simulation du dossier. Le solde tient compte de tous les versements quelle que soit la date de présence sélectionnée.
- Les données sont conservées sous la clé locale `campus.register.1`. **Reset sandbox** restaure les exemples. Le CSV contient les montants numériques en MAD.

## Exécution locale

Clonez le dépôt et servez les fichiers statiques avec Python 3. L’application web ne nécessite ni compilation ni clé API.

```sh
git clone https://github.com/Ghaaani/campus-os.git
cd campus-os
python -m http.server 8080 --bind 127.0.0.1 --directory docs
```

Ouvrez [localhost:8080](http://127.0.0.1:8080/). GitHub Pages utilise `main` → `/docs`.

## Vérification

Le test couvre la saisie groupée et son annulation, le refus d’un excédent, le versement simulé, l’archivage, la réactivation, le changement de date, l’inscription, le rechargement et l’export CSV.

Depuis la racine du dépôt, lancez le test dans un second terminal en laissant le serveur actif.

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/smoke.py
```

## Périmètre et limites

Cette édition autonome simule un registre étudiant dans le navigateur, sans transaction, intégration comptable, base de données distante, authentification ou gestion des permissions. L’effectif affiché reste celui du registre actuel, même pour une autre date. Ne saisissez aucune donnée réelle.

## Référence de conception

[Frappe Education · Student Attendance Tool](https://docs.frappe.io/education/student-attendance-tool) — une référence pour l’appel par groupe. CampusOS préserve les absences déjà saisies lors du remplissage des lignes vides.
