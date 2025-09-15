# Extension Octopus Admin Access

![Extension Icon](icon.png)

## Description
Extension Chrome/Edge spécialement conçue pour l'agence Octopus (okt.weshore-iwp.com). Elle permet d'accéder rapidement à l'administration WordPress des sites clients directement depuis n'importe quelle page web.

Cette extension simplifie la gestion des sites WordPress pour l'agence Octopus en offrant un accès direct et sécurisé aux panneaux d'administration sans avoir à se souvenir des URLs complexes.

## Fonctionnalités
- 🐙 Interface simplifiée pour l'agence Octopus uniquement
- 🔄 Chargement automatique des sites depuis okt.weshore-iwp.com
- ⚡ Accès direct à l'administration WordPress en un clic
- 🔍 Mode debug intégré pour diagnostiquer les problèmes
- 💾 Stockage local sécurisé des informations des sites
- 🎨 Thème orange spécifique à Octopus

## Installation
1. Ouvrez votre navigateur Chrome ou Edge
2. Allez dans les extensions : `chrome://extensions/` ou `edge://extensions/`
3. Activez le "Mode développeur" en haut à droite
4. Cliquez sur "Charger l'extension non empaquetée"
5. Sélectionnez le dossier `octopus-extension` contenant ce README
6. L'extension Octopus Admin Access devrait maintenant apparaître dans votre liste d'extensions

## Utilisation détaillée

### Configuration initiale
1. **Première utilisation** : Après l'installation, cliquez sur l'icône de l'extension dans la barre d'outils
2. Dans la popup qui s'ouvre, cliquez sur le bouton "Charger les sites Octopus"
3. L'extension va automatiquement récupérer la liste de tous les sites associés à votre compte Octopus
4. Une fois chargé, vous verrez le nombre de sites trouvés (ex: "15 sites chargés")

### Accès à l'administration WordPress
1. **Navigation** : Rendez-vous sur n'importe quelle page web d'un site client Octopus
2. **Détection automatique** : L'extension détecte automatiquement si le site actuel fait partie de vos sites Octopus
3. **Ouverture de l'admin** : Cliquez sur l'icône de l'extension (🐙) dans la barre d'outils
4. Dans le menu déroulant, cliquez sur "Ouvrir l'administration"
5. Une nouvelle onglet s'ouvrira directement sur le panneau d'administration WordPress du site

### Mode Debug
- Pour activer le mode debug : Cochez la case "Mode debug" dans la popup de l'extension
- En mode debug, la console du navigateur affichera des informations détaillées sur :
  - Les sites chargés
  - La détection du site actuel
  - Les erreurs éventuelles de chargement
- Utile pour diagnostiquer les problèmes ou vérifier que tous les sites sont correctement chargés

### Gestion des sites
- Les sites sont automatiquement rechargés à chaque redémarrage du navigateur
- Pour forcer un rechargement : Cliquez sur "Recharger les sites" dans la popup
- Les informations sont stockées localement et ne sont pas partagées

## Différences avec We-Infinite
- Fonctionne uniquement avec l'agence Octopus (okt.weshore-iwp.com)
- Interface simplifiée sans gestion multi-agences
- URL d'administration adaptée pour Octopus (sans v3/)
- Couleurs et thème spécifiques à Octopus (orange)
- Optimisé pour la structure spécifique de l'agence Octopus

## Structure des fichiers
```
octopus-extension/
├── manifest.json           # Configuration de l'extension (Manifest V3)
├── popup.html              # Interface utilisateur de la popup
├── popup.js                # Logique JavaScript de l'interface
├── background.js           # Script d'arrière-plan pour les tâches persistantes
├── content.js              # Script d'extraction des informations des sites
├── icon.png                # Icône principale de l'extension
├── icons/                  # Dossier des icônes de différentes tailles
│   ├── icon16.jpeg
│   ├── icon32.jpeg
│   ├── icon48.jpeg
│   └── icon128.jpeg
├── README.md               # Ce fichier de documentation
├── test-debug.js           # Script de test et débogage
└── TEST.md                 # Documentation des tests
```

## Notes techniques
- **Manifest V3** : Utilise la dernière version de l'API Chrome Extensions
- **Stockage local** : Toutes les données sont stockées localement dans le navigateur
- **Sécurité** : Pas de transmission de données sensibles vers des serveurs externes
- **Performance** : Chargement optimisé avec détection automatique des sites
- **Compatibilité** : Fonctionne sur Chrome et Edge (basés sur Chromium)

## Dépannage
- **Extension ne se charge pas** : Vérifiez que le mode développeur est activé
- **Sites non détectés** : Cliquez sur "Recharger les sites" et vérifiez votre connexion
- **Admin n'ouvre pas** : Assurez-vous d'être sur un domaine valide du site client
- **Mode debug** : Activez-le pour voir les détails dans la console (F12 > Console)

## Icônes
L'extension utilise l'icône `icon.png` comme icône principale. Les icônes dans le dossier `icons/` sont utilisées pour différentes tailles dans l'interface des extensions du navigateur.

Si vous souhaitez personnaliser les icônes :
- Remplacez `icon.png` par votre design personnalisé
- Les icônes dans `icons/` doivent être au format JPEG avec les dimensions spécifiées
- Thème recommandé : Design Octopus avec couleurs orange

## Support
Pour toute question ou problème, contactez l'équipe technique de We-Infinite.