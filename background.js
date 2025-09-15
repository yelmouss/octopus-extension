// background.js

// URL de l'agence Octopus
const OCTOPUS_AGENCY = "okt.weshore-iwp.com";

chrome.action.onClicked.addListener(function (tab) {
  // Rechercher les onglets correspondants pour Octopus
  chrome.tabs.query({}, function (tabs) {
    let processedOctopus = false;

    // Chercher l'onglet Octopus déjà ouvert
    const octopusTab = tabs.find(tab => 
      tab.url && tab.url.includes(OCTOPUS_AGENCY)
    );

    if (octopusTab) {
      // Exécuter le script sur l'onglet existant
      chrome.scripting.executeScript({
        target: { tabId: octopusTab.id },
        files: ["content.js"],
      });
      processedOctopus = true;
      console.log(`Script exécuté sur Octopus (onglet existant)`);
    }

    // Ouvrir Octopus dans un nouvel onglet si nécessaire
    if (!processedOctopus) {
      chrome.tabs.create({ url: `https://${OCTOPUS_AGENCY}/` }, function (newTab) {
        // Attendre que la page soit chargée avant d'exécuter le script
        chrome.tabs.onUpdated.addListener(function listener(
          tabId,
          changeInfo,
          tab
        ) {
          if (tabId === newTab.id && changeInfo.status === "complete") {
            chrome.tabs.onUpdated.removeListener(listener);
            chrome.scripting.executeScript({
              target: { tabId: newTab.id },
              files: ["content.js"],
            });

            console.log(`Script exécuté sur Octopus (nouvel onglet)`);
          }
        });
      });
    }
  });
});

chrome.runtime.onMessage.addListener(function (request, sender, sendResponse) {
  console.log("Message received:", request);

  if (request.action === "openAllAgencies") {
    // Ouvrir Octopus directement sur la page des sites
    const octopusUrl = 'https://okt.weshore-iwp.com/sites';
    
    chrome.tabs.query({}, function (tabs) {
      // Chercher si un onglet Octopus existe déjà
      const existingOctopusTab = tabs.find(tab => 
        tab.url && tab.url.includes('okt.weshore-iwp.com')
      );

      if (existingOctopusTab) {
        // Activer l'onglet existant et forcer l'extraction
        chrome.tabs.update(existingOctopusTab.id, { active: true }, () => {
          // Attendre un peu puis injecter le script
          setTimeout(() => {
            chrome.scripting.executeScript({
              target: { tabId: existingOctopusTab.id },
              files: ["content.js"],
            }, (result) => {
              console.log('✅ Script injecté dans onglet existant:', result);
            });
          }, 1000);
        });
        console.log('🔄 Script en cours d\'injection sur onglet Octopus existant');
        sendResponse({
          success: true,
          message: "Octopus était déjà ouvert, extraction des sites en cours",
        });
      } else {
        // Créer un nouvel onglet Octopus directement sur la page des sites
        chrome.tabs.create({ url: octopusUrl }, function (newTab) {
          // Attendre que la page soit chargée avant d'exécuter le script
          chrome.tabs.onUpdated.addListener(function listener(
            tabId,
            changeInfo,
            tab
          ) {
            if (tabId === newTab.id && changeInfo.status === "complete") {
              chrome.tabs.onUpdated.removeListener(listener);
              console.log('✅ Nouvel onglet Octopus créé et chargé');
            }
          });
        });
        sendResponse({
          success: true,
          message: "Octopus ouvert, extraction automatique en cours",
        });
      }
    });

    return true; // Indique que la réponse sera asynchrone
  } 
  else if (request.action === "saveSiteInformation") {
    // Sauvegarder les informations des sites depuis le content script
    const sites = request.sites || [];
    const isBatch = request.batch && !request.batch.isComplete;
    
    console.log(`📥 Réception de ${sites.length} sites depuis content script ${isBatch ? '(batch)' : '(final)'}`);
    
    if (request.batch) {
      console.log(`📊 Batch info: page ${request.batch.currentPage}/${request.batch.totalPages}`);
    }
    
    // Toujours sauvegarder, même pour les batches intermédiaires
    chrome.storage.local.set(
      { 
        siteInformation: sites,
        lastUpdate: Date.now(),
        source: request.source || 'unknown',
        extractionStatus: {
          isComplete: !isBatch,
          currentPage: request.batch?.currentPage || 1,
          totalPages: request.batch?.totalPages || 1,
          lastBatchUpdate: Date.now()
        }
      },
      function () {
        if (isBatch) {
          console.log(`✅ Batch sauvegardé: ${sites.length} sites (page ${request.batch.currentPage})`);
        } else {
          console.log(`✅ Sites sauvegardés (final): ${sites.length} sites`);
        }
        
        if (sites.length > 0) {
          console.log('Premiers sites:', sites.slice(0, 3).map(s => `${s.name} (${s.url})`));
        }
        
        sendResponse({ 
          success: true, 
          count: sites.length,
          batch: request.batch || null
        });
      }
    );
    return true;
  }
  else if (request.action === "openAdmin") {
    // Nouveau système: ouvrir l'admin via simulation du clic sur le portail
    chrome.storage.local.get(["siteInformation"], function (result) {
      const siteInformation = result.siteInformation || [];
      
      if (siteInformation.length === 0) {
        sendResponse({
          success: false,
          message: "Aucun site disponible. Veuillez d'abord extraire les sites depuis Octopus.",
        });
        return;
      }

      console.log(`🔍 Recherche dans ${siteInformation.length} sites disponibles`);

      // Identifier le site depuis l'onglet actuel
  chrome.tabs.query({ active: true, currentWindow: true }, function (activeTabs) {
        if (!activeTabs || activeTabs.length === 0) {
          sendResponse({
            success: false,
            message: "Aucun onglet actif trouvé",
          });
          return;
        }

        const activeTabUrl = activeTabs[0].url;
        console.log("🌐 URL de l'onglet actif:", activeTabUrl);

        let currentSite = null;

        // Si on est déjà sur Octopus Portal, utiliser le site sélectionné
        if (activeTabUrl.includes('okt.weshore-iwp.com')) {
          // Prendre le premier site par défaut ou permettre la sélection
          currentSite = siteInformation[0];
          console.log("📊 Sur le portail Octopus, utilisation du premier site:", currentSite?.name);
        } else {
          // Essayer de trouver le site correspondant à l'URL actuelle
          const activeUrlObj = new URL(activeTabUrl);
          const activeDomain = activeUrlObj.hostname.replace('www.', '');

          currentSite = siteInformation.find(site => {
            if (!site.url) return false;
            const siteUrlObj = new URL(site.url);
            const siteDomain = siteUrlObj.hostname.replace('www.', '');
            return siteDomain === activeDomain;
          });

          if (!currentSite) {
            // Essayer une recherche plus flexible par nom
            currentSite = siteInformation.find(site => 
              site.name.toLowerCase().includes(activeDomain.toLowerCase()) ||
              activeDomain.toLowerCase().includes(site.name.toLowerCase())
            );
          }

          console.log("🎯 Site identifié:", currentSite?.name || "Non trouvé");
        }

        if (currentSite && currentSite.id) {
          // Utiliser le nouveau système d'autologin via simulation sur le portail
          const targetTabId = activeTabs[0].id; // naviguer dans le même onglet
          openOktopusAdminViaPortal(currentSite, sendResponse, targetTabId);
        } else {
          sendResponse({
            success: false,
            message: `Site non trouvé pour "${activeTabUrl}". Sites disponibles: ${siteInformation.slice(0, 5).map(s => s.name).join(', ')}${siteInformation.length > 5 ? '...' : ''}`,
            sitesCount: siteInformation.length
          });
        }
      });
    });

    return true; // Indique que la réponse sera asynchrone
  }
  else if (request.action === 'autologinUrlCaptured') {
    // Gestion des URL d'autologin capturées depuis le portail
    console.log(`🎯 URL d'autologin capturée pour ${request.siteName}: ${request.url}`);
    console.log('🔍 DEBUG - Données complètes du message:', request);
    
    if (!request.url) {
      console.error('❌ URL d\'autologin manquante dans le message');
      sendResponse({
        success: false,
        message: 'URL d\'autologin manquante'
      });
      return true;
    }
    
    // Ouvrir l'URL d'administration dans un nouvel onglet
    console.log(`🚀 Ouverture de l'onglet pour: ${request.url}`);
    chrome.tabs.create({ url: request.url }, function(newTab) {
      if (chrome.runtime.lastError) {
        console.error('❌ Erreur lors de la création de l\'onglet:', chrome.runtime.lastError);
        sendResponse({
          success: false,
          message: `Erreur lors de l'ouverture: ${chrome.runtime.lastError.message}`
        });
      } else {
        console.log(`✅ Administration ouverte pour ${request.siteName} dans l'onglet ${newTab.id}`);
        sendResponse({
          success: true,
          message: `Administration ouverte pour ${request.siteName}`,
          adminUrl: request.url,
          tabId: newTab.id
        });
      }
    });
    
    return true;
  }
});

/**
 * Ouvre l'administration Oktopus en simulant le clic sur le portail
 */
function openOktopusAdminViaPortal(site, sendResponse, targetTabId) {
  console.log(`🚀 Ouverture admin pour: ${site.name} (ID: ${site.id})`);
  
  // D'abord, vérifier si on a un onglet Octopus ouvert
  chrome.tabs.query({}, function(tabs) {
    // Réutiliser n'importe quel onglet du domaine Octopus (pas seulement /sites)
    let octopusTab = tabs.find(tab => 
      tab.url && tab.url.includes('okt.weshore-iwp.com')
    );
    
    if (octopusTab) {
      // Utiliser l'onglet Octopus existant pour simuler le clic
      simulateAdminClickOnPortal(octopusTab.id, site, sendResponse, targetTabId);
    } else {
      // Ouvrir un nouvel onglet Octopus (en arrière-plan) puis simuler le clic
      const octopusUrl = 'https://okt.weshore-iwp.com/';
      chrome.tabs.create({ url: octopusUrl, active: false }, function(newTab) {
        // Attendre que la page soit chargée
        chrome.tabs.onUpdated.addListener(function listener(tabId, changeInfo, tab) {
          if (tabId === newTab.id && changeInfo.status === 'complete') {
            chrome.tabs.onUpdated.removeListener(listener);
            // Attendre encore un peu que le contenu soit rendu
            setTimeout(() => {
              simulateAdminClickOnPortal(newTab.id, site, sendResponse, targetTabId);
            }, 2000);
          }
        });
      });
    }
  });
}

/**
 * Simule le clic sur le bouton admin dans le portail Octopus
 */
function simulateAdminClickOnPortal(tabId, site, sendResponse, targetTabId) {
  console.log(`🖱️ Simulation du clic admin pour ${site.name} sur onglet ${tabId}`);
  
  // Injecter un script qui va directement faire la requête d'autologin
  chrome.scripting.executeScript({
    target: { tabId: tabId },
    world: 'MAIN',
    func: function(siteId, siteName) {
      console.log('🔍 Récupération du lien d\'autologin pour site ID:', siteId);
      const API = `${location.origin}/ajax?action=admin&site_id=${siteId}`;
      const urlFromText = (txt) => {
        try { const d = JSON.parse(txt); return d.admin_url || d.url || d.redirect || null; } catch(_) {}
        const m = txt.match(/https?:\/\/[^\s"'<>]+\/(oktopus-autologin|wp-admin|administration)[^\s"'<>]*/i);
        return m && m[0] ? m[0] : null;
      };
      const findDomLink = () => {
        const sels = [
          `a[data-action="admin"][data-site-id="${siteId}"]`,
          `button[data-action="admin"][data-site-id="${siteId}"]`,
          `[data-site-id="${siteId}"] a[href*="oktopus-autologin"]`,
          `[data-site-id="${siteId}"] a[href*="/administration"]`
        ];
        for (const s of sels) {
          const el = document.querySelector(s);
          if (el) return el.getAttribute('href') || el.dataset?.url || null;
        }
        return null;
      };
      return new Promise((resolve) => {
        let done = false;
        const finish = (payload) => { if (!done) { done = true; resolve(payload); } };
        // 1) Try API GET first
        fetch(API, { credentials: 'include', headers: { 'X-Requested-With': 'XMLHttpRequest', 'Accept': 'application/json, text/plain,*/*' } })
          .then(r => r.text())
          .then(t => {
            const u = urlFromText(t);
            if (u) { finish({ success: true, adminUrl: u, message: 'URL via GET' }); return; }
            throw new Error('No URL in GET');
          })
          .catch(() => {
            // 2) DOM direct link
            const href = findDomLink();
            if (href) {
              try { const abs = new URL(href, location.origin).href; finish({ success: true, adminUrl: abs, message: 'URL via DOM' }); return; } catch(_){}
            }
            // 3) Simulate click and intercept
            const btn = document.querySelector(`button[data-action="admin"][data-site-id="${siteId}"]`) || document.querySelector(`a[data-action="admin"][data-site-id="${siteId}"]`);
            if (!btn) { finish({ success: false, message: 'Bouton admin introuvable' }); return; }
            const originalOpen = window.open;
            let captured = false;
            const capture = (u) => { if (!captured && u) { captured = true; finish({ success: true, adminUrl: String(u), message: 'URL via clic' }); } };
            window.open = function(u){ capture(u); return { closed: true }; };
            try {
              const origAssign = window.location.assign.bind(window.location);
              const origReplace = window.location.replace.bind(window.location);
              Object.defineProperty(window.location, 'href', { set(v){ capture(String(v)); } });
              window.location.assign = (v)=>capture(String(v));
              window.location.replace = (v)=>capture(String(v));
            } catch(_) {}
            try { btn.dispatchEvent(new MouseEvent('click', { bubbles:true, cancelable:true })); } catch(_) { try { btn.click(); } catch(_) {} }
            setTimeout(() => { if (!captured) { window.open = originalOpen; finish({ success:false, message:'Aucune URL capturée après clic' }); } }, 6000);
          });
      });
    },
    args: [site.id, site.name]
  }, (results) => {
    if (chrome.runtime.lastError) {
      console.error('❌ Erreur lors de l\'injection du script:', chrome.runtime.lastError);
      sendResponse({
        success: false,
        message: `Erreur lors de la simulation du clic: ${chrome.runtime.lastError.message}`
      });
    } else if (results && results[0]) {
      // En MV3, le résultat d'une Promise est déjà résolu par executeScript
      const finalResult = results[0].result;
      console.log('✅ Résultat de l\'injection:', finalResult);
      if (finalResult && finalResult.success && finalResult.adminUrl) {
        // Naviguer dans le même onglet demandé par l'utilisateur
        const targetId = targetTabId || tabId;
        chrome.tabs.update(targetId, { url: finalResult.adminUrl }, function(updatedTab) {
          if (chrome.runtime.lastError) {
            console.warn('⚠️ tabs.update a échoué, fallback sur tabs.create:', chrome.runtime.lastError.message);
            chrome.tabs.create({ url: finalResult.adminUrl }, function(newTab) {
              if (chrome.runtime.lastError) {
                console.error('❌ Erreur ouverture onglet admin:', chrome.runtime.lastError);
                sendResponse({ success: false, message: chrome.runtime.lastError.message });
              } else {
                sendResponse({
                  success: true,
                  message: `Administration ouverte pour ${site.name}`,
                  adminUrl: finalResult.adminUrl,
                  tabId: newTab.id,
                  fallback: finalResult.fallback || false
                });
              }
            });
          } else {
            sendResponse({
              success: true,
              message: `Administration ouverte pour ${site.name}`,
              adminUrl: finalResult.adminUrl,
              tabId: updatedTab ? updatedTab.id : targetId,
              fallback: finalResult.fallback || false
            });
          }
        });
      } else {
        sendResponse({
          success: false,
          message: finalResult && finalResult.message ? finalResult.message : `Impossible de récupérer l'URL d'admin`
        });
      }
    } else {
      console.error('❌ Aucun résultat de l\'injection du script');
      sendResponse({
        success: false,
        message: 'Aucun résultat du script injecté'
      });
    }
  });
}