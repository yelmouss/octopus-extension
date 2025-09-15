// Script de contenu pour l'extension Oktopus
// Extrait automatiquement tous les sites avec leurs liens d'autologin

(function() {
'use strict';

// Protection contre les multiples exécutions
if (window.octopusExtensionLoaded) {
    console.log('🐙 Oktopus Extension: Script déjà chargé, arrêt');
    return;
}
window.octopusExtensionLoaded = true;

console.log('🐙 Oktopus Extension: Content script chargé');

// Configuration
const OCTOPUS_CONFIG = {
    baseUrl: 'okt.weshore-iwp.com',
    sitesPath: '/sites',
    listView: '?view=list',
    pageParam: '&page=',
    maxRetries: 3,
    retryDelay: 1000,
    pageLoadDelay: 1500 // Augmenté pour laisser le temps aux boutons de se charger
};

// État global (avec protection contre les redéclarations)
if (typeof window.octopusState === 'undefined') {
    window.octopusState = {
        isExtracting: false,
        totalSitesFound: 0,
        currentPageNumber: 1,
        totalPages: 1
    };
}

// Raccourcis pour l'accès aux variables d'état
let isExtracting = false;
let totalSitesFound = 0;
let currentPageNumber = 1;
let totalPages = 1;

/**
 * Initialisation du script de contenu
 */
function initializeOctopusExtension() {
    console.log('🐙 Initialisation de l\'extension Oktopus...');
    console.log('🐙 URL actuelle:', window.location.href);
    console.log('🐙 État du document:', document.readyState);
    
    if (!detectOctopusSitesPage()) {
        console.log('🐙 Page non reconnue comme page de sites Oktopus');
        // Ajouter plus de debug
        console.log('🐙 DEBUG - Hostname:', window.location.hostname);
        console.log('🐙 DEBUG - Pathname:', window.location.pathname);
        console.log('🐙 DEBUG - Table trouvée:', !!document.querySelector('table tbody tr[class*="hover:bg-gray-50"]'));
        console.log('🐙 DEBUG - Pagination trouvée:', !!document.querySelector('.pagination, nav[class*="flex"], a[href*="page="]'));
        
        // Forcer l'extraction sur les pages Oktopus même si la détection échoue
        if (window.location.hostname.includes('okt.weshore-iwp.com')) {
            console.log('🐙 FORCE: Tentative d\'extraction sur site Oktopus...');
            setTimeout(() => {
                startExtraction();
            }, 2000);
        }
        return;
    }
    
    console.log('🐙 Page de sites Oktopus détectée !');
    
    // Attendre que la page soit complètement chargée
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', startExtraction);
    } else {
        // Attendre un peu pour que le contenu soit rendu
        setTimeout(() => {
            startExtraction();
        }, 1000);
    }
}

/**
 * Détecte si on est sur la page des sites Oktopus
 */
function detectOctopusSitesPage() {
    const isOctopusUrl = window.location.hostname.includes(OCTOPUS_CONFIG.baseUrl) &&
                        window.location.pathname === OCTOPUS_CONFIG.sitesPath;
    
    const hasSitesTable = document.querySelector('table tbody tr[class*="hover:bg-gray-50"]');
    const hasPagination = document.querySelector('.pagination, nav[class*="flex"], a[href*="page="]');
    
    console.log('🐙 Détection page:', {
        url: window.location.href,
        isOctopusUrl,
        hasSitesTable: !!hasSitesTable,
        hasPagination: !!hasPagination
    });
    
    return isOctopusUrl && (hasSitesTable || hasPagination);
}

/**
 * Démarre l'extraction complète de tous les sites
 */
async function startExtraction() {
    if (isExtracting) {
        console.log('🐙 Extraction déjà en cours...');
        return;
    }
    
    isExtracting = true;
    totalSitesFound = 0;
    
    try {
        console.log('🐙 Début de l\'extraction complète des sites...');
        
        // Afficher un indicateur de progression
        showProgressIndicator();
        
        // Analyser la pagination pour connaître le nombre total de pages
        await analyzePagination();
        
        // Extraire les sites de toutes les pages
        const allSites = await extractAllSites();
        
        console.log(`🐙 Extraction terminée: ${allSites.length} sites trouvés`);
        
        // Envoyer les données au background script
        if (allSites.length > 0) {
            await saveSiteInformation(allSites);
        }
        
        // Masquer l'indicateur de progression
        hideProgressIndicator();
        
    } catch (error) {
        console.error('🐙 Erreur lors de l\'extraction:', error);
        hideProgressIndicator();
    } finally {
        isExtracting = false;
    }
}

/**
 * Analyse la pagination pour déterminer le nombre total de pages
 */
async function analyzePagination() {
    console.log('🐙 Analyse de la pagination...');
    
    // Chercher le texte indiquant le nombre total d'éléments
    const totalText = document.querySelector('div[class*="text-center text-sm text-gray-600"]');
    if (totalText && totalText.textContent.includes('sur')) {
        const match = totalText.textContent.match(/sur\s+(\d+)\s+éléments/);
        if (match) {
            const totalElements = parseInt(match[1]);
            const elementsPerPage = 12; // D'après "Affichage de 1 à 12"
            totalPages = Math.ceil(totalElements / elementsPerPage);
            console.log(`🐙 Total estimé: ${totalElements} sites sur ${totalPages} pages`);
        }
    }
    
    // Alternative: chercher le numéro de la dernière page visible
    const pageLinks = document.querySelectorAll('a[href*="page="]');
    let maxPage = 1;
    
    pageLinks.forEach(link => {
        const href = link.getAttribute('href');
        const pageMatch = href.match(/page=(\d+)/);
        if (pageMatch) {
            const pageNum = parseInt(pageMatch[1]);
            if (pageNum > maxPage) maxPage = pageNum;
        }
    });
    
    if (maxPage > totalPages) {
        totalPages = maxPage;
    }
    
    console.log(`🐙 Pagination analysée: ${totalPages} pages à traiter`);
}

/**
 * Extrait tous les sites de toutes les pages
 */
async function extractAllSites() {
    const allSites = [];
    
    for (let page = 1; page <= totalPages; page++) {
        currentPageNumber = page;
        updateProgressIndicator(page, totalPages);
        
        console.log(`🐙 Extraction de la page ${page}/${totalPages}...`);
        
        try {
            let sites;
            
            if (page === 1) {
                // Page actuelle - extraire directement
                sites = extractSitesFromCurrentPage();
            } else {
                // Autres pages - naviguer puis extraire
                sites = await extractSitesFromPage(page);
            }
            
            if (sites && sites.length > 0) {
                allSites.push(...sites);
                totalSitesFound = allSites.length; // Mettre à jour le compteur en temps réel
                console.log(`🐙 Page ${page}: ${sites.length} sites extraits`);
                
                // NOUVEAU: Sauvegarder au fur et à mesure
                console.log(`🐙 Sauvegarde intermédiaire: ${allSites.length} sites après page ${page}`);
                await saveSiteInformationBatch(allSites, page, totalPages);
                
                // Mettre à jour l'affichage après extraction avec le nombre de sites
                updateProgressIndicatorWithSites(page, totalPages, allSites.length);
            } else {
                console.log(`🐙 Page ${page}: aucun site trouvé`);
            }
            
            // Pause entre les pages pour éviter de surcharger le serveur
            if (page < totalPages) {
                await delay(OCTOPUS_CONFIG.pageLoadDelay);
            }
            
        } catch (error) {
            console.error(`🐙 Erreur sur la page ${page}:`, error);
            // Continuer avec les autres pages
        }
    }
    
    // Sauvegarde finale pour s'assurer que tout est bien enregistré
    console.log(`🐙 Sauvegarde finale: ${allSites.length} sites au total`);
    await saveSiteInformation(allSites);
    
    totalSitesFound = allSites.length;
    return allSites;
}

/**
 * Extrait les sites de la page courante
 */
function extractSitesFromCurrentPage() {
    console.log('🐙 Extraction des sites de la page actuelle...');
    console.log('🐙 DEBUG - Recherche des lignes de table...');
    
    // Essayer plusieurs sélecteurs pour trouver les lignes de sites
    let rows = document.querySelectorAll('table tbody tr[class*="hover:bg-gray-50"]');
    
    if (rows.length === 0) {
        console.log('🐙 DEBUG - Aucune ligne trouvée avec le sélecteur principal, essai d\'autres sélecteurs...');
        // Essayer d'autres sélecteurs
        rows = document.querySelectorAll('table tbody tr');
        console.log(`🐙 DEBUG - ${rows.length} lignes trouvées avec sélecteur général`);
        
        if (rows.length === 0) {
            rows = document.querySelectorAll('tr[data-site-id]');
            console.log(`🐙 DEBUG - ${rows.length} lignes trouvées avec data-site-id`);
        }
    }
    
    console.log(`🐙 ${rows.length} lignes de sites trouvées`);
    
    if (rows.length === 0) {
        console.log('🐙 DEBUG - Structure de la page:');
        console.log('🐙 DEBUG - Tables:', document.querySelectorAll('table').length);
        console.log('🐙 DEBUG - Premier tbody:', document.querySelector('tbody'));
        console.log('🐙 DEBUG - Toutes les lignes tr:', document.querySelectorAll('tr').length);
    }
    
    const sites = [];
    
    rows.forEach((row, index) => {
        try {
            const site = extractSiteFromRow(row, index + 1);
            if (site) {
                sites.push(site);
                console.log(`🐙 Site ${index + 1} extrait:`, site.name);
            } else {
                console.log(`🐙 Site ${index + 1} ignoré (pas de données valides)`);
            }
        } catch (error) {
            console.error(`🐙 Erreur lors de l'extraction de la ligne ${index + 1}:`, error);
        }
    });
    
    console.log(`🐙 Total sites extraits de cette page: ${sites.length}`);
    return sites;
}

/**
 * Extrait les informations d'un site depuis une ligne de tableau
 * Maintenant avec support de l'autologin Oktopus
 */
function extractSiteFromRow(row, rowIndex) {
    // Extraire l'ID du site depuis le bouton d'action
    const adminButton = row.querySelector('button[data-action="admin"][data-site-id]');
    if (!adminButton) {
        console.warn(`🐙 Ligne ${rowIndex}: Bouton admin non trouvé`);
        return null;
    }
    
    const siteId = adminButton.getAttribute('data-site-id');
    if (!siteId) {
        console.warn(`🐙 Ligne ${rowIndex}: ID de site non trouvé`);
        return null;
    }
    
    // Extraire le nom du site
    const nameElement = row.querySelector('td:first-child .text-sm.font-medium.text-gray-900');
    const siteName = nameElement ? nameElement.textContent.trim() : `Site ${siteId}`;
    
    // Extraire l'URL du site
    const urlElement = row.querySelector('td:nth-child(2) .text-sm.text-gray-900');
    const siteUrl = urlElement ? urlElement.textContent.trim() : '';
    
    // Extraire des informations supplémentaires
    const phpVersionElement = row.querySelector('td:nth-child(3) .inline-flex span');
    const phpVersion = phpVersionElement ? phpVersionElement.textContent.trim() : '';
    
    const oktopusVersionElement = row.querySelector('td:nth-child(4) .inline-flex span');
    const oktopusVersion = oktopusVersionElement ? oktopusVersionElement.textContent.trim() : '';
    
    // NOUVEAU: Extraire l'URL d'autologin en simulant le clic sur le bouton admin
    let autologinUrl = null;
    try {
        // Chercher l'attribut onclick ou l'event listener du bouton
        const onclickAttr = adminButton.getAttribute('onclick');
        if (onclickAttr) {
            // Extraire l'URL depuis l'attribut onclick si présent
            const urlMatch = onclickAttr.match(/['"`](https?:\/\/[^'"`]+)['"`]/);
            if (urlMatch) {
                autologinUrl = urlMatch[1];
            }
        }
        
        // Si pas d'onclick, essayer de déclencher l'événement et capturer la requête
        if (!autologinUrl) {
            // Construire l'URL d'autologin manuellement basé sur le pattern Oktopus
            // Format: https://okt.weshore-iwp.com/ajax?action=admin&site_id={ID}
            autologinUrl = `https://okt.weshore-iwp.com/ajax?action=admin&site_id=${siteId}`;
        }
    } catch (error) {
        console.warn(`🐙 Erreur lors de l'extraction de l'autologin pour ${siteName}:`, error);
        autologinUrl = `https://okt.weshore-iwp.com/ajax?action=admin&site_id=${siteId}`;
    }
    
    const site = {
        id: siteId,
        name: siteName,
        url: siteUrl,
        phpVersion: phpVersion,
        oktopusVersion: oktopusVersion,
        autologinUrl: autologinUrl, // NOUVEAU: URL d'autologin
        extractedAt: new Date().toISOString(),
        source: 'octopus-portal'
    };
    
    console.log(`🐙 Site extrait: ID=${siteId}, Nom="${siteName}", URL="${siteUrl}", Autologin="${autologinUrl}"`);
    return site;
}

/**
 * Extrait les sites d'une page spécifique en naviguant vers celle-ci
 */
async function extractSitesFromPage(pageNumber) {
    return new Promise((resolve, reject) => {
        const pageUrl = `${window.location.pathname}${OCTOPUS_CONFIG.listView}${OCTOPUS_CONFIG.pageParam}${pageNumber}`;
        
        // Créer un iframe invisible pour charger la page
        const iframe = document.createElement('iframe');
        iframe.style.display = 'none';
        iframe.style.position = 'absolute';
        iframe.style.left = '-9999px';
        
        iframe.onload = function() {
            try {
                const iframeDoc = iframe.contentDocument;
                const rows = iframeDoc.querySelectorAll('table tbody tr[class*="hover:bg-gray-50"]');
                const sites = [];
                
                rows.forEach((row, index) => {
                    try {
                        // Adapter l'extraction pour le document de l'iframe
                        const adminButton = row.querySelector('button[data-action="admin"][data-site-id]');
                        if (!adminButton) return;
                        
                        const siteId = adminButton.getAttribute('data-site-id');
                        if (!siteId) return;
                        
                        const nameElement = row.querySelector('td:first-child .text-sm.font-medium.text-gray-900');
                        const siteName = nameElement ? nameElement.textContent.trim() : `Site ${siteId}`;
                        
                        const urlElement = row.querySelector('td:nth-child(2) .text-sm.text-gray-900');
                        const siteUrl = urlElement ? urlElement.textContent.trim() : '';
                        
                        const phpVersionElement = row.querySelector('td:nth-child(3) .inline-flex span');
                        const phpVersion = phpVersionElement ? phpVersionElement.textContent.trim() : '';
                        
                        const oktopusVersionElement = row.querySelector('td:nth-child(4) .inline-flex span');
                        const oktopusVersion = oktopusVersionElement ? oktopusVersionElement.textContent.trim() : '';
                        
                        // Ajouter l'URL d'autologin pour l'iframe aussi
                        const autologinUrl = `https://okt.weshore-iwp.com/ajax?action=admin&site_id=${siteId}`;
                        
                        sites.push({
                            id: siteId,
                            name: siteName,
                            url: siteUrl,
                            phpVersion: phpVersion,
                            oktopusVersion: oktopusVersion,
                            autologinUrl: autologinUrl, // NOUVEAU: URL d'autologin
                            extractedAt: new Date().toISOString(),
                            source: 'octopus-portal'
                        });
                        
                    } catch (error) {
                        console.error(`🐙 Erreur extraction ligne ${index + 1} page ${pageNumber}:`, error);
                    }
                });
                
                document.body.removeChild(iframe);
                resolve(sites);
                
            } catch (error) {
                document.body.removeChild(iframe);
                reject(error);
            }
        };
        
        iframe.onerror = function(error) {
            document.body.removeChild(iframe);
            reject(error);
        };
        
        iframe.src = pageUrl;
        document.body.appendChild(iframe);
    });
}

/**
 * Affiche un indicateur de progression
 */
function showProgressIndicator() {
    // Supprimer l'indicateur existant s'il y en a un
    hideProgressIndicator();
    
    const indicator = document.createElement('div');
    indicator.id = 'octopus-progress-indicator';
    indicator.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: linear-gradient(135deg, #f97316 0%, #ea580c 100%);
        color: white;
        padding: 16px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 10000;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        font-size: 14px;
        font-weight: 500;
        min-width: 280px;
        border: 2px solid rgba(255,255,255,0.2);
    `;
    
    indicator.innerHTML = `
        <div style="display: flex; align-items: center; margin-bottom: 8px;">
            <div style="width: 16px; height: 16px; border: 2px solid rgba(255,255,255,0.3); border-top: 2px solid white; border-radius: 50%; animation: spin 1s linear infinite; margin-right: 8px;"></div>
            <strong>🐙 Oktopus Extension</strong>
        </div>
        <div id="octopus-progress-text">Initialisation...</div>
        <div style="background: rgba(255,255,255,0.2); height: 4px; border-radius: 2px; margin-top: 8px;">
            <div id="octopus-progress-bar" style="background: white; height: 100%; border-radius: 2px; width: 0%; transition: width 0.3s ease;"></div>
        </div>
    `;
    
    // Ajouter l'animation CSS
    if (!document.getElementById('octopus-progress-styles')) {
        const style = document.createElement('style');
        style.id = 'octopus-progress-styles';
        style.textContent = `
            @keyframes spin {
                0% { transform: rotate(0deg); }
                100% { transform: rotate(360deg); }
            }
        `;
        document.head.appendChild(style);
    }
    
    document.body.appendChild(indicator);
}

/**
 * Met à jour l'indicateur de progression
 */
function updateProgressIndicator(currentPage, totalPages) {
    const textElement = document.getElementById('octopus-progress-text');
    const barElement = document.getElementById('octopus-progress-bar');
    
    if (textElement && barElement) {
        const progress = (currentPage / totalPages) * 100;
        const avgSitesPerPage = totalSitesFound > 0 ? Math.round(totalSitesFound / currentPage) : 12;
        const estimatedTotal = avgSitesPerPage * totalPages;
        
        textElement.textContent = `Page ${currentPage}/${totalPages} • ${totalSitesFound} sites • ~${estimatedTotal} total estimé`;
        barElement.style.width = `${progress}%`;
    }
}

/**
 * Masque l'indicateur de progression
 */
function hideProgressIndicator() {
    const indicator = document.getElementById('octopus-progress-indicator');
    if (indicator) {
        indicator.remove();
    }
}

/**
 * Sauvegarde les informations des sites
 */
async function saveSiteInformation(sites) {
    if (!chrome.runtime || !chrome.runtime.sendMessage) {
        console.error('🐙 Chrome runtime non disponible');
        return;
    }
    
    console.log(`🐙 Envoi de ${sites.length} sites au background script...`);
    
    try {
        const response = await new Promise((resolve, reject) => {
            chrome.runtime.sendMessage({
                action: 'saveSiteInformation',
                sites: sites,
                source: 'octopus-portal',
                timestamp: Date.now()
            }, (response) => {
                if (chrome.runtime.lastError) {
                    reject(chrome.runtime.lastError);
                } else {
                    resolve(response);
                }
            });
        });
        
        if (response && response.success) {
            console.log('🐙 Sites sauvegardés avec succès');
            
            // Mettre à jour l'indicateur final
            const textElement = document.getElementById('octopus-progress-text');
            if (textElement) {
                textElement.innerHTML = `✅ <strong>${sites.length} sites extraits et sauvegardés !</strong>`;
                setTimeout(hideProgressIndicator, 3000);
            }
        } else {
            console.error('🐙 Erreur lors de la sauvegarde:', response);
        }
    } catch (error) {
        console.error('🐙 Erreur lors de l\'envoi des données:', error);
    }
}

/**
 * Sauvegarde les informations des sites par batch pendant l'extraction
 */
async function saveSiteInformationBatch(sites, currentPage, totalPages) {
    if (!chrome.runtime || !chrome.runtime.sendMessage) {
        console.error('🐙 Chrome runtime non disponible');
        return;
    }
    
    console.log(`🐙 Sauvegarde batch: ${sites.length} sites (page ${currentPage}/${totalPages})`);
    
    try {
        const response = await new Promise((resolve, reject) => {
            chrome.runtime.sendMessage({
                action: 'saveSiteInformation',
                sites: sites,
                source: 'octopus-portal',
                timestamp: Date.now(),
                batch: {
                    currentPage: currentPage,
                    totalPages: totalPages,
                    isComplete: currentPage === totalPages
                }
            }, (response) => {
                if (chrome.runtime.lastError) {
                    reject(chrome.runtime.lastError);
                } else {
                    resolve(response);
                }
            });
        });
        
        if (response && response.success) {
            console.log(`🐙 Batch sauvegardé: ${sites.length} sites (page ${currentPage})`);
        } else {
            console.error('🐙 Erreur lors de la sauvegarde batch:', response);
        }
    } catch (error) {
        console.error('🐙 Erreur lors de l\'envoi batch:', error);
    }
}

/**
 * Met à jour l'indicateur de progression avec le nombre de sites
 */
function updateProgressIndicatorWithSites(currentPage, totalPages, sitesCount) {
    const textElement = document.getElementById('octopus-progress-text');
    if (textElement) {
        const percentage = Math.round((currentPage / totalPages) * 100);
        textElement.innerHTML = `
            <strong>🐙 Extraction Oktopus</strong><br>
            📄 Page ${currentPage}/${totalPages} (${percentage}%)<br>
            🔍 <strong>${sitesCount} sites extraits</strong><br>
            <small>Sites disponibles pour ouverture admin</small>
        `;
    }
}

/**
 * Utilitaire: pause
 */
function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// Initialisation automatique (seulement si pas déjà initialisé)
if (!window.octopusExtensionInitialized) {
    window.octopusExtensionInitialized = true;
    console.log('🐙 Oktopus Extension: Initialisation...');
    initializeOctopusExtension();
} else {
    console.log('🐙 Oktopus Extension: Déjà initialisé');
}

// Export pour les tests et le débogage
window.OctopusExtension = {
    startExtraction,
    extractSitesFromCurrentPage,
    detectOctopusSitesPage,
    totalSitesFound: () => totalSitesFound,
    isExtracting: () => isExtracting,
    forceRestart: () => {
        window.octopusExtensionInitialized = false;
        initializeOctopusExtension();
    }
};

console.log('🐙 Oktopus Extension: Script de contenu initialisé');

})(); // Fermeture de la fonction IIFE