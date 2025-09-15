// popup.js

document.addEventListener('DOMContentLoaded', function() {
    const openAllAgenciesBtn = document.getElementById('openAllAgencies');
    const openAdminBtn = document.getElementById('openAdmin');
    const debugInfoBtn = document.getElementById('debugInfo');
    const statusDiv = document.getElementById('status');
    const loadingDiv = document.getElementById('loading');
    const mainContent = document.getElementById('main-content');

    // Fonction pour afficher un message de statut
    function showStatus(message, type = 'info') {
        statusDiv.innerHTML = message;
        statusDiv.className = `status ${type}`;
        statusDiv.classList.remove('hidden');
        
        // Cacher automatiquement les messages de succès après 3 secondes
        if (type === 'success') {
            setTimeout(() => {
                statusDiv.classList.add('hidden');
            }, 3000);
        }
    }

    // Fonction pour afficher/cacher le loading
    function showLoading(show = true) {
        if (show) {
            loadingDiv.style.display = 'block';
            mainContent.style.display = 'none';
        } else {
            loadingDiv.style.display = 'none';
            mainContent.style.display = 'block';
        }
    }

    // Bouton "Ouvrir Octopus"
    openAllAgenciesBtn.addEventListener('click', function() {
        showLoading(true);
        showStatus('Ouverture d\'Octopus en cours...', 'info');
        
        // Envoyer un message au background script pour ouvrir Octopus
        chrome.runtime.sendMessage({ action: 'openAllAgencies' }, function(response) {
            showLoading(false);
            if (response && response.success) {
                showStatus(`✅ ${response.message}`, 'success');
            } else {
                showStatus('❌ Erreur lors de l\'ouverture d\'Octopus', 'error');
            }
        });
    });

    // Bouton "Ouvrir l'administration"
    openAdminBtn.addEventListener('click', function() {
        showLoading(true);
        showStatus('Recherche du site en cours...', 'info');
        
        // Envoyer un message au background script pour ouvrir l'admin
        chrome.runtime.sendMessage({ action: 'openAdmin' }, function(response) {
            showLoading(false);
            if (response && response.success) {
                showStatus(`✅ ${response.message}`, 'success');
                // Fermer le popup après succès
                setTimeout(() => {
                    window.close();
                }, 1000);
            } else {
                const errorMessage = response ? response.message : 'Erreur inconnue';
                showStatus(`❌ ${errorMessage}`, 'error');
                
                // Si le site n'est pas trouvé, afficher le message d'aide
                if (response && response.siteNotFound) {
                    setTimeout(() => {
                        showStatus('💡 Site non trouvé. Veuillez utiliser "Ouvrir Octopus" puis réessayer. Si le problème persiste, contactez l\'administrateur.', 'warning');
                    }, 2000);
                }
            }
        });
    });

    // Bouton debug pour afficher les sites stockés
    debugInfoBtn.addEventListener('click', function() {
        chrome.storage.local.get(['siteInformation', 'extractionStatus'], function(result) {
            const sites = result.siteInformation || [];
            const extractionStatus = result.extractionStatus || null;
            
            // Obtenir l'URL de l'onglet actuel
            chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
                const currentUrl = tabs[0] ? new URL(tabs[0].url).hostname.replace('www.', '') : 'N/A';
                
                let message = `🔍 DEBUG INFO:\n`;
                message += `Onglet actuel: ${currentUrl}\n`;
                message += `Sites stockés: ${sites.length}\n`;
                
                // Afficher l'état de l'extraction
                if (extractionStatus) {
                    if (!extractionStatus.isComplete) {
                        message += `🔄 EXTRACTION EN COURS:\n`;
                        message += `  Page: ${extractionStatus.currentPage}/${extractionStatus.totalPages}\n`;
                        message += `  Progression: ${Math.round((extractionStatus.currentPage / extractionStatus.totalPages) * 100)}%\n`;
                        message += `  Dernière mise à jour: ${new Date(extractionStatus.lastBatchUpdate).toLocaleTimeString()}\n`;
                        message += `  ✅ ${sites.length} sites déjà disponibles pour admin\n\n`;
                    } else {
                        message += `✅ Extraction terminée\n\n`;
                    }
                } else if (sites.length > 0) {
                    message += `✅ Extraction terminée (ancienne session)\n\n`;
                } else {
                    message += `⚠️ Aucune extraction en cours\n\n`;
                }
                
                if (sites.length > 0) {
                    const foundSite = sites.find(site => {
                        if (!site.url) return false;
                        const siteUrl = new URL(site.url);
                        const siteDomain = siteUrl.hostname.replace('www.', '');
                        return siteDomain === currentUrl;
                    });
                    
                    if (foundSite) {
                        message += `🎯 Site trouvé: ${foundSite.name} (ID: ${foundSite.id})\n`;
                    } else {
                        message += `❌ Site actuel non trouvé dans la base\n`;
                        message += `💡 Sites disponibles: ${sites.slice(0, 5).map(s => s.name).join(', ')}${sites.length > 5 ? '...' : ''}\n`;
                    }
                } else {
                    message += 'Aucun site trouvé. Cliquez sur "Ouvrir Octopus" d\'abord.';
                }
                
                showStatus(message.replace(/\n/g, '<br>'), 'info');
            });
        });
    });

    // NOUVEAU: Créer un bouton de test pour forcer l'injection
    const forceInjectBtn = document.createElement('button');
    forceInjectBtn.textContent = '🔧 Forcer injection';
    forceInjectBtn.className = 'btn btn-secondary';
    forceInjectBtn.style.marginTop = '10px';
    forceInjectBtn.style.width = '100%';
    
    forceInjectBtn.addEventListener('click', function() {
        chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
            const currentTab = tabs[0];
            
            if (!currentTab.url.includes('okt.weshore-iwp.com')) {
                showStatus('❌ Vous devez être sur okt.weshore-iwp.com', 'error');
                return;
            }
            
            showStatus('🔄 Injection du script en cours...', 'info');
            
            chrome.scripting.executeScript({
                target: { tabId: currentTab.id },
                files: ["content.js"],
            }, (result) => {
                if (chrome.runtime.lastError) {
                    showStatus(`❌ Erreur: ${chrome.runtime.lastError.message}`, 'error');
                } else {
                    showStatus('✅ Script injecté! Vérifiez la console.', 'success');
                    
                    // Forcer l'extraction après 2 secondes
                    setTimeout(() => {
                        chrome.tabs.sendMessage(currentTab.id, { action: 'extractSites' }, (response) => {
                            if (chrome.runtime.lastError) {
                                showStatus('❌ Erreur communication avec le script', 'error');
                            } else {
                                showStatus('🎉 Extraction déclenchée!', 'success');
                            }
                        });
                    }, 2000);
                }
            });
        });
    });
    
    // Ajouter le bouton après le conteneur principal
    document.getElementById('main-content').appendChild(forceInjectBtn);

    // Écouter les messages du background script
    chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
        if (request.action === 'updatePopupStatus') {
            showStatus(request.message, request.type);
        }
    });

    // Charger automatiquement les sites au démarrage si pas encore fait
    chrome.storage.local.get(['siteInformation'], function(result) {
        const sites = result.siteInformation || [];
        if (sites.length === 0) {
            showStatus('💡 Cliquez sur "Ouvrir Octopus" pour commencer', 'info');
        }
    });
});