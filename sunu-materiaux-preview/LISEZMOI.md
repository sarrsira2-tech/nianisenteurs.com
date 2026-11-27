# Sunu Matériaux : prévisualisation de la nouvelle page d'accueil

Version : 27/11/2026. **Non publiée.** Le site en ligne (sunumateriaux.com, Hostinger Website Builder) n'a pas été modifié.

## Ouvrir la prévisualisation

- **Le plus simple :** double-cliquer sur `index.html`. La page fonctionne sans connexion.
- **Avec un petit serveur local** (nécessaire pour tester l'envoi et WhatsApp) :
  ```bash
  cd sunu-materiaux-preview
  python3 -m http.server 8080
  # puis ouvrir http://localhost:8080
  ```
- **Bouton « Masquer les annotations »** (bandeau du haut) : cache les pointillés orange pour voir la page telle qu'elle serait publiée.
- **Tester les envois** (uniquement en local) : ajouter `?test-endpoint=URL&test-wa=221XXXXXXXXX` à l'adresse.

## Ce qui a changé par rapport au site actuel

| Avant | Après |
|---|---|
| L'accueil s'ouvre sur une grille boutique avec « Trier par » | Premier écran : titre, phrase d'accroche, bouton « Demander un devis », visible sans défiler sur iPhone |
| En-tête de 270 px sur mobile + bandeau anglais | En-tête fixe de 60 px : logo, menu, bouton devis toujours accessible |
| Mélange « senemateriaux / Sunumateriaux », pas d'accents | « Sunu Matériaux » partout, tout en français, `lang="fr"` |
| 8 produits en CA$, dont un produit fictif à 1 CA$ | 6 catégories sans prix, marquées « Disponibilité à confirmer », avec un bouton « Ajouter au devis » |
| Photos Unsplash (rayon de magasin, ouvriers étrangers) | Supprimées. Emplacements provisoires signalés |
| Témoignage « Abdou Gassama », chiffres « 150+ / 15 », réseaux sociaux vides | Supprimés |
| Promesse « paiement par carte sécurisé » | Supprimée (hors périmètre tant qu'aucun paiement n'est vérifié) |
| Coordonnées airhydro360.com / +1 647 | Non reprises. Champs « à confirmer » |
| Seulement une inscription à la newsletter | Formulaire de devis : lignes de matériaux, quantité et unité, liste collée, quartier, coordonnées, message WhatsApp prérempli |
| — | Sections « Déroulement » (3 étapes) et « Livraison documentée » (masquée tant qu'il n'y a pas d'éléments réels) |

**Technique :**
- Images en WebP, 4:3, compressées. Environ 170 Ko pour les 6 photos, contre 1 à 3 Mo avant.
- Chargement différé des photos situées sous le premier écran.
- Textes alternatifs décrivant le contenu réel des photos.
- Aucune police externe.
- `noindex` sur la prévisualisation.

## Comportement du formulaire de devis

- **Mode démonstration** (réglage actuel, car aucun canal de réception n'est confirmé) : l'envoi n'envoie rien. La page l'indique clairement et affiche le récapitulatif qu'Habib recevrait.
- **Confirmation « Demande envoyée » :** affichée **uniquement** après une réponse positive du serveur.
- **En cas d'échec :** la saisie est conservée, le bouton devient « Réessayer l'envoi », et le récapitulatif reste copiable (ou envoyable par WhatsApp si un numéro est configuré).
- **Validation :** au moins un matériau avec sa quantité (ou une liste collée), un quartier, un nom, et un téléphone ou un e-mail.
- **Brouillon :** conservé dans le navigateur en cas de rechargement.
- **Configuration :** une seule ligne en haut du `<script>` :
  ```js
  const CONFIG = { endpoint: null, whatsapp: null };
  ```

## Tests réalisés (Playwright, Chromium)

- **Débordement horizontal :** aucun à 320, 375, 390, 768 et 1440 px. Aucune erreur JavaScript.
- **Bouton devis au premier écran :** visible sur iPhone SE 3e génération, iPhone 13, Galaxy S9+, tablette et ordinateur.
  - Seule exception : 320 × 568 (iPhone SE 1re génération) **avec** le bandeau de prévisualisation. Il redevient visible sans le bandeau, comme ce sera le cas sur le site publié.
  - Le bouton de l'en-tête reste visible dans tous les cas.
- **Menu mobile :** s'ouvre, puis se ferme après un clic.
- **Demande vide :** 4 erreurs affichées, aucune confirmation.
- **Contrôles de saisie :** une ligne sans quantité est refusée, un e-mail incomplet aussi.
- **Plusieurs matériaux** (sable 2 camions, ciment 40 sacs, fer 1,5 tonne, plus une liste collée) : tout apparaît correctement dans le récapitulatif, avec le quartier.
- **Échec serveur (500) :** message d'erreur, saisie conservée, bouton « Réessayer ». Un nouvel essai réussi affiche la confirmation, et le serveur reçoit le bon quartier, la bonne quantité et la bonne unité.
- **Lien WhatsApp :** `wa.me/<numéro>?text=…` contient bien le récapitulatif. Le bouton est masqué tant qu'aucun numéro n'est configuré.

## À fournir ou valider par Habib

**Identité et coordonnées**
1. Le nom officiel exact (« Sunu Matériaux » ?) et la raison sociale.
2. Le logo actuel est-il bien le sien ? La mention « Since 2002 » est-elle exacte ?
3. Le courriel commercial. Les adresses `@sunumateriaux.com` sont déjà possibles, car la messagerie Hostinger est configurée sur le domaine.
4. Le numéro WhatsApp (+221).
5. La zone desservie : quartiers et communes, frais éventuels.
6. Le statut de contact@airhydro360.com et du +1 647 574 3341 : faut-il les garder ou les retirer ?

**Offre et processus**
7. Les catégories réellement disponibles, et les unités de vente (sac, tonne, barre, m³, camion).
8. Les 3 étapes du déroulement correspondent-elles à la réalité ?
9. La preuve de livraison : sa forme (photo, bon signé, qui signe sur place) et son canal d'envoi.
10. Les engagements du premier écran (« Devis avant toute livraison », « Suivi à distance », « Preuve de livraison ») : à garder ou à retirer.
11. Le canal de réception des devis : Formspree, e-mail, WhatsApp seul, autre.
12. La mention sur l'usage des données personnelles.

**Photos à demander** (format paysage, 1600 px minimum, prises par Habib ou son équipe)
- [ ] Une livraison sur un chantier à Dakar : camion en déchargement, matériaux visibles. C'est la photo du premier écran.
- [ ] Un lot prêt à partir : chargement au dépôt.
- [ ] Une photo par catégorie : ciment, fer à béton, sable, gravier, hourdis/briques, clous.
- [ ] Une photo réelle d'un lot livré, sans visage ni plaque lisible.
- [ ] Un bon de livraison réel, anonymisé : nom, téléphone et adresse du client masqués.

**Attention aux photos produits actuelles :** elles sont reprises de la boutique, mais leur origine est douteuse.
- Le gravier basalte porte un filigrane.
- La photo des hourdis montre l'icône Google Lens : c'est une capture d'écran.
- Le sac SOCOCIM est un visuel de marque.

Elles sont aussi trop petites (278 px pour le gravier). Il faut les remplacer avant publication.

## Reproduire la page dans Hostinger Website Builder

L'API Hostinger ne permet pas de modifier les pages du Builder. Ces réglages se font à la main dans hPanel, sur le site **sunumateriaux.com**.

**Réglages du site et de la page d'accueil**
- **Paramètres du site, puis SEO :**
  - titre : « Sunu Matériaux — Matériaux de construction livrés sur votre chantier à Dakar » ;
  - description : la phrase d'accroche ;
  - langue : français ;
  - image de partage : la photo de livraison.
- **Styles globaux :**
  - fond `#F6F4EF`, texte `#25292D` ;
  - boutons principaux `#1E5B3E` (survol `#15432D`) ;
  - police sans empattement simple.
- **En-tête :**
  - supprimer la barre d'annonce « EXCLUSIVE DISCOUNTS… » ;
  - logo à environ 40 px de haut sur mobile ;
  - menu : Matériaux, Déroulement, Contact ;
  - ajouter un bouton « Demander un devis » qui pointe vers l'ancre de la section devis ;
  - retirer le panier et le sélecteur de langue tant qu'il n'y a qu'une langue.

**Sections de la page, dans l'ordre**
1. **Premier écran :** section image + texte. Sur mobile, image en haut, format bas. Désactiver le parallaxe (« image fixe »), qui crée la zone vide observée sur ordinateur.
2. **Matériaux :** section de 6 cartes (image 4:3, titre, une ligne, bouton). Remplacer la grille de la boutique sur l'accueil. Dans la boutique, dépublier le produit « Premium Construction Materials Online ».
3. **Déroulement :** 3 colonnes numérotées.
4. **Livraison documentée :** n'ajouter cette section qu'avec des éléments réels.
5. **Devis :** le formulaire natif du Builder gère des champs simples (texte, e-mail, téléphone, zone de texte), mais **pas** les lignes de matériaux dynamiques ni le WhatsApp prérempli. Deux options :
   - **a.** Formulaire natif simplifié : « Matériaux et quantités » (zone de texte), « Quartier », « Nom », « Téléphone/WhatsApp », « E-mail ».
   - **b.** Intégrer le formulaire de cette prévisualisation via un bloc « Code HTML/embed ». Il faut d'abord vérifier que l'abonnement Builder l'autorise, et configurer `endpoint` et `whatsapp`.
6. **Contact :** zone desservie, e-mail, WhatsApp. Supprimer la newsletter, les icônes de réseaux sociaux vides, les titres « Quality / SECURE / CONVENIENT » et le témoignage.

**Pages et boutique**
- **Supprimer ou rediriger** les pages modèles : `/premium-construction-materials-online` à `-4`, et `/premium-african-construction-materials`.
- **Boutique** (avec l'accord d'Habib) : désactiver le moyen de paiement « Test Payment », qui est actif à la caisse.
