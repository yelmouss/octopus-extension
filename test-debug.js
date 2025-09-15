// Test debug pour vérifier que l'extension fonctionne
console.log('🎯 TEST: Extension Octopus chargée dans la console');

// Test d'extraction manuelle
function testExtractionManuelle() {
  console.log('🧪 TEST: Extraction manuelle des sites');
  
  // Chercher les lignes de tableau
  const rows = document.querySelectorAll('tbody tr');
  console.log(`📊 ${rows.length} lignes trouvées`);
  
  rows.forEach((row, index) => {
    // Trouver l'ID
    const buttons = row.querySelectorAll('button[data-site-id]');
    const id = buttons.length > 0 ? buttons[0].getAttribute('data-site-id') : 'N/A';
    
    // Trouver le nom
    const nameEl = row.querySelector('td:first-child .text-sm.font-medium.text-gray-900');
    const name = nameEl ? nameEl.textContent.trim() : 'N/A';
    
    // Trouver l'URL
    const urlEl = row.querySelector('td:nth-child(2) .text-sm.text-gray-900');
    const url = urlEl ? urlEl.textContent.trim() : 'N/A';
    
    console.log(`Site ${index + 1}: ID=${id}, Nom="${name}", URL="${url}"`);
  });
}

// Exécuter le test après 2 secondes
setTimeout(testExtractionManuelle, 2000);