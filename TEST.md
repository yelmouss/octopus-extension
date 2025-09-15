# Test et Installation de l'Extension Octopus

## 🧪 Instructions de test

### 1. Installation
1. Ouvrir Chrome/Edge
2. Aller dans **chrome://extensions/** (ou **edge://extensions/**)
3. Activer le **Mode développeur** (en haut à droite)
4. Cliquer sur **Charger l'extension non empaquetée**
5. Sélectionner le dossier `octopus-extension`

### 2. Test de l'extension
1. **Aller sur https://okt.weshore-iwp.com/sites**
2. **Cliquer sur l'icône de l'extension** (dans la barre d'outils)
3. **Cliquer sur "Charger les sites Octopus"**
   - Vérifier que le message de succès s'affiche
   - Vérifier les logs dans la console (F12 > Console)
4. **Tester le bouton Debug**
   - Cliquer sur "Afficher les sites (Debug)"
   - Vérifier que la liste des sites s'affiche
5. **Aller sur un site web client** (ex: hypnose-libourne.net)
6. **Cliquer sur l'extension puis "Ouvrir l'administration"**

### 3. Debug
Pour voir les logs de l'extension :
- **Content script** : F12 > Console sur la page okt.weshore-iwp.com
- **Background script** : chrome://extensions/ > Extension > "Inspecter les vues" > "Service Worker"
- **Popup** : Clic droit sur l'icône extension > "Inspecter"

### 4. Structure attendue
L'extension doit extraire les sites depuis le tableau HTML avec cette structure :
```
Site: [Nom] → URL: [domaine] → ID: [data-site-id]
```

### 5. URLs d'administration
Format utilisé : `https://okt.weshore-iwp.com/ajax.php?action=loadSite&siteID=[ID]`

## 🔧 Problèmes possibles

### Extension ne se charge pas
- Vérifier que tous les fichiers sont présents
- Vérifier le manifest.json
- Regarder les erreurs dans chrome://extensions/

### Sites non détectés
- Vérifier la console sur okt.weshore-iwp.com/sites
- S'assurer d'être connecté et sur la bonne page
- Vérifier que le tableau des sites est chargé

### Administration ne s'ouvre pas
- Vérifier l'URL générée dans les logs
- Tester manuellement l'URL d'admin
- Vérifier que le site est bien stocké

## 📝 Logs attendus

### Content Script
```
=== DÉBUT EXTRACTION SITES OCTOPUS ===
URL actuelle: https://okt.weshore-iwp.com/sites
Nombre de lignes de sites trouvées: X
--- Site 1 ---
Nom trouvé: [nom]
URL trouvée: [url]
Site ID extraité: [id]
✅ Site ajouté: [domaine] (ID: [id], Nom: [nom])
```

### Background Script
```
Message received: {action: "saveOctopusSiteInformation", ...}
Informations Octopus sauvegardées: X sites
```