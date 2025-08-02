// Content script loaded

let exportButton = null;

function updateButtonText(text) {
  const isLightning = window.location.href.includes('lightning');
  
  if (isLightning && window.actualExportButton) {
    // For the new header button structure, just update the tooltip/label
    const labelSpan = window.actualExportButton.querySelector('span[style*="bottom"]');
    if (labelSpan) {
      // Shorten text for the small label
      if (text.includes('Loading')) {
        labelSpan.textContent = 'Loading...';
      } else if (text.includes('Creating')) {
        labelSpan.textContent = 'Creating...';
      } else if (text.includes('Extracting')) {
        labelSpan.textContent = 'Processing...';
      } else if (text.includes('Not on list')) {
        labelSpan.textContent = 'No List View';
      } else if (text.includes('Export')) {
        labelSpan.textContent = 'Excel';
      } else {
        labelSpan.textContent = text.substring(0, 12);
      }
    }
    // Also update the assistive text
    const assistiveText = window.actualExportButton.querySelector('.slds-assistive-text');
    if (assistiveText) {
      assistiveText.textContent = text;
    }
  } else if (exportButton) {
    exportButton.textContent = text;
  }
}

function detectListView() {
  const isClassicListView = document.querySelector('.listViewport, .x-grid3, .listBody');
  const isLightningListView = document.querySelector('table.slds-table, .listViewContent, .forceListViewTable, .slds-table_bordered, .forceOutputLookupWithPreview');
  
  return isClassicListView || isLightningListView;
}

function injectExportButton() {
  // Check if button already exists in DOM
  const existingButton = document.getElementById('sf-excel-export-btn');
  if (existingButton) {
    exportButton = existingButton;
    return;
  }
  
  if (exportButton) return;
  
  const isLightning = window.location.href.includes('lightning');
  let targetContainer;
  
  if (isLightning) {
    // Target the top header row (same row as global search and avatar)
    const headerSelectors = [
      // Primary header with avatar/profile
      '.slds-global-header__item--user',
      '.profileTrigger',
      'button[data-aura-class*="profileTrigger"]',
      '.oneUserProfileCard',
      // Global actions area (near avatar)
      '.slds-global-actions',
      '.globalActions',
      'div[data-aura-class*="globalActions"]',
      // Top header bar container
      '.slds-global-header__item:last-child',
      '.slds-global-header .slds-grid',
      '.slds-global-header',
      'header.slds-global-header',
      // Search and actions container
      '.oneSearchBar',
      '.search-button-container',
      '.slds-global-header__secondary'
    ];
    
    for (const selector of headerSelectors) {
      const element = document.querySelector(selector);
      if (element) {
        // Find the container that holds the avatar/profile area
        let headerContainer = null;
        
        if (selector.includes('user') || selector.includes('profile') || selector.includes('globalActions')) {
          // We found the user/avatar area, get its parent container
          headerContainer = element.parentElement;
          console.log('Found user/avatar area:', selector);
        } else if (selector.includes('global-header')) {
          // We found the global header itself
          // Look for the actions container within it
          const actionsArea = element.querySelector('.slds-global-actions, .slds-global-header__item--user, .globalActions');
          if (actionsArea) {
            headerContainer = actionsArea.parentElement;
            console.log('Found global header with actions area');
          } else {
            headerContainer = element;
            console.log('Using global header container:', selector);
          }
        }
        
        if (headerContainer) {
          targetContainer = headerContainer;
          break;
        }
      }
    }
    
    // Fallback to page-level containers if header not found
    if (!targetContainer) {
      const fallbackSelectors = [
        '.slds-page-header__controls',
        '.forceListViewManagerHeader',
        '.listViewControls'
      ];
      
      for (const selector of fallbackSelectors) {
        targetContainer = document.querySelector(selector);
        if (targetContainer) {
          console.log('Using fallback container:', selector);
          break;
        }
      }
    }
  } else {
    targetContainer = document.querySelector('.listButtons, .pbButton, .bPageBlock .pbHeader');
  }
  
  if (targetContainer) {
    exportButton = document.createElement('button');
    exportButton.id = 'sf-excel-export-btn';
    exportButton.textContent = 'Export to Excel';
    
    if (isLightning) {
      // Style to match global header buttons (like Setup, Help, etc.)
      exportButton.className = 'slds-global-header__item';
      
      // Create button wrapper to match header structure
      const buttonWrapper = document.createElement('div');
      buttonWrapper.className = 'slds-global-actions__item';
      
      // Style the actual button
      const innerButton = document.createElement('button');
      innerButton.className = 'slds-button slds-button_icon slds-button_icon-container slds-button_icon-small slds-global-header__button_icon';
      innerButton.style.cssText = `
        position: relative;
        margin: 0 0.25rem;
        padding: 0.5rem;
        border-radius: 0.25rem;
        transition: background-color 0.2s;
      `;
      
      // Add hover effect
      innerButton.onmouseover = () => {
        innerButton.style.backgroundColor = 'rgba(255, 255, 255, 0.16)';
      };
      innerButton.onmouseout = () => {
        innerButton.style.backgroundColor = 'transparent';
      };
      
      // Excel icon and text in header style
      innerButton.innerHTML = `
        <span class="slds-assistive-text">Export to Excel</span>
        <span class="slds-global-header__icon">
          <svg style="width: 20px; height: 20px; fill: #fff;" viewBox="0 0 24 24">
            <path d="M14,2L20,8V20A2,2 0 0,1 18,22H6A2,2 0 0,1 4,20V4A2,2 0 0,1 6,2H14M18,20V9H13V4H6V20H18M12,12L16,16H13.5V19H10.5V16H8L12,12Z"/>
          </svg>
        </span>
        <span style="
          position: absolute;
          bottom: -20px;
          left: 50%;
          transform: translateX(-50%);
          font-size: 10px;
          color: #fff;
          white-space: nowrap;
          text-align: center;
        ">Excel</span>
      `;
      
      // Replace the exportButton with this structure
      buttonWrapper.appendChild(innerButton);
      exportButton = innerButton;
      exportButton.id = 'sf-excel-export-btn';
      
      // Return the wrapper for insertion
      const originalButton = exportButton;
      exportButton = buttonWrapper;
      
      // Update the click handler to be on the inner button
      originalButton.addEventListener('click', handleExport);
      
      // Store reference to the actual button for text updates
      window.actualExportButton = originalButton;
    } else {
      exportButton.className = 'btn';
      exportButton.style.marginLeft = '10px';
      exportButton.addEventListener('click', handleExport);
    }
    
    // Insert the button
    if (isLightning) {
      // Find the system icons group (Setup, Help, Notifications, etc.)
      // These are typically in .slds-global-actions or similar container
      const systemIconsContainer = targetContainer.querySelector('.slds-global-actions, .globalActions');
      
      if (systemIconsContainer) {
        // Find the first icon in the system group (usually Setup or Help)
        const firstSystemIcon = systemIconsContainer.querySelector('.slds-global-actions__item:first-child, .slds-button_icon:first-child, button:first-child');
        
        if (firstSystemIcon) {
          // Insert our button before the first system icon
          systemIconsContainer.insertBefore(exportButton, firstSystemIcon);
          console.log('Inserted button as first system icon');
        } else {
          // No icons found, insert at beginning of container
          systemIconsContainer.insertBefore(exportButton, systemIconsContainer.firstChild);
          console.log('Inserted button at beginning of system icons container');
        }
      } else {
        // Fallback: Look for any global header items
        const globalItems = targetContainer.querySelectorAll('.slds-global-header__item');
        
        if (globalItems.length > 0) {
          // Find the first non-search item (skip search bar)
          let insertionPoint = null;
          for (let item of globalItems) {
            if (!item.querySelector('.oneSearchBar') && !item.classList.contains('slds-global-header__item--search')) {
              insertionPoint = item;
              break;
            }
          }
          
          if (insertionPoint) {
            insertionPoint.parentNode.insertBefore(exportButton, insertionPoint);
            console.log('Inserted button before first non-search global item');
          } else {
            // Insert before avatar as fallback
            const avatarElement = targetContainer.querySelector('.slds-global-header__item--user, .profileTrigger');
            if (avatarElement) {
              avatarElement.parentNode.insertBefore(exportButton, avatarElement);
              console.log('Inserted button before avatar (fallback)');
            } else {
              targetContainer.appendChild(exportButton);
              console.log('Appended button to container (final fallback)');
            }
          }
        } else {
          // Final fallback: append to container
          targetContainer.appendChild(exportButton);
          console.log('Appended button to header container');
        }
      }
    } else {
      targetContainer.appendChild(exportButton);
    }
    
    console.log('Export button injected into header');
  } else {
    console.log('No suitable container found for export button');
  }
}

async function handleExport() {
  try {
    exportButton.disabled = true;
    updateButtonText('Getting session...');
    
    // Check if we're on a list view page
    const isOnListView = detectListView();
    if (!isOnListView) {
      updateButtonText('Not on list view');
      throw new Error('Please navigate to a Salesforce list view to export data.');
    }
    
    // Get session ID and domain first
    const sessionInfo = await getSessionId();
    
    if (!sessionInfo || !sessionInfo.sessionId) {
      throw new Error('Unable to retrieve session ID. Please make sure you are logged into Salesforce.');
    }
    
    updateButtonText('Analyzing list view...');
    
    // Try to fetch ALL data via API using list view metadata and pagination
    const apiResult = await fetchListViewDataViaAPI(sessionInfo.sessionId, sessionInfo.domain);
    
    if (apiResult && apiResult.records && apiResult.records.length > 0) {
      console.log(`Exporting ${apiResult.records.length} records from API`);
      console.log(`List view name: ${apiResult.listViewName}`);
      updateButtonText(`Creating Excel file (${apiResult.records.length} records)...`);
      await exportToExcel(apiResult.records, apiResult.listViewName, apiResult.objectType);
    } else {
      // Fall back to DOM extraction if API fails
      console.log('API fetch failed, falling back to DOM extraction');
      updateButtonText('Extracting from page...');
      const listViewData = extractListViewData();
      
      if (listViewData && listViewData.length > 0) {
        console.log(`Exporting ${listViewData.length} records from DOM`);
        updateButtonText(`Creating Excel file (${listViewData.length} records)...`);
        await exportToExcel(listViewData);
      } else {
        throw new Error('No data found to export. Please make sure you are on a list view page with data.');
      }
    }
  } catch (error) {
    console.error('Export failed:', error);
    alert('Export failed: ' + error.message);
  } finally {
    exportButton.disabled = false;
    updateButtonText('Export to Excel');
  }
}

function extractListViewData() {
  const data = [];
  const isLightning = window.location.href.includes('lightning');
  
  // Extracting data
  
  if (isLightning) {
    // Try multiple table selectors for Lightning
    const tableSelectors = [
      'table.slds-table',
      '.forceListViewTable table',
      '.listViewContent table',
      'table[role="grid"]',
      '.slds-table_bordered'
    ];
    
    let table = null;
    for (const selector of tableSelectors) {
      table = document.querySelector(selector);
      if (table) {
        // Found table
        break;
      }
    }
    
    if (table) {
      // Get headers - handle both th and td in thead
      const headerCells = table.querySelectorAll('thead th, thead td');
      const headers = Array.from(headerCells).map((cell, index) => {
        // Skip the first column if it's a checkbox column
        if (cell.querySelector('input[type="checkbox"]') || 
            cell.querySelector('.slds-checkbox')) {
          return null;
        }
        
        // Skip row number column header
        if (cell.classList.contains('slds-row-number') || 
            cell.textContent.trim() === '' && cell.querySelector('.slds-assistive-text')) {
          return null;
        }
        
        // Look for the actual header text in various places
        let headerText = '';
        
        // Try to find header text in specific elements
        const headerLink = cell.querySelector('a[data-refid="columnHeaderText"]');
        const headerSpan = cell.querySelector('span[title]');
        const headerDiv = cell.querySelector('.slds-truncate[title]');
        
        if (headerLink) {
          headerText = headerLink.textContent.trim();
        } else if (headerSpan && headerSpan.title) {
          headerText = headerSpan.title;
        } else if (headerDiv && headerDiv.title) {
          headerText = headerDiv.title;
        } else {
          // Fallback: get the first text node or link text
          const firstLink = cell.querySelector('a');
          if (firstLink) {
            headerText = firstLink.textContent.trim();
          } else {
            // Get only the first line of text (before "Sort by:")
            const fullText = cell.textContent.trim();
            const sortByIndex = fullText.indexOf('Sort by:');
            if (sortByIndex > 0) {
              headerText = fullText.substring(0, sortByIndex).trim();
            } else {
              headerText = fullText.split('\n')[0].trim();
            }
          }
        }
        
        // Skip if it's an action column, empty, or row number
        if (!headerText || headerText === 'Actions' || headerText === 'Action' || 
            headerText.includes('Choose a Row') || headerText.includes('Select All') ||
            headerText === 'Row Number' || headerText === '#') {
          return null;
        }
        
        return headerText;
      }).filter(Boolean);
      
      // Headers found
      
      // Get data rows
      const rows = table.querySelectorAll('tbody tr[data-row-key-value], tbody tr[role="row"]');
      // Processing rows
      
      // Debug first row to understand structure
      if (rows.length > 0) {
        const firstRowCells = rows[0].querySelectorAll('td, th[scope="row"]');
        console.log('First row cells:', Array.from(firstRowCells).map((cell, idx) => ({
          index: idx,
          text: cell.textContent.trim().substring(0, 30),
          hasCheckbox: !!cell.querySelector('input[type="checkbox"]'),
          hasLink: !!cell.querySelector('a'),
          classes: cell.className,
          isRowNumber: cell.classList.contains('slds-row-number') || 
                       (cell.classList.contains('slds-cell-shrink') && /^\d+$/.test(cell.textContent.trim()))
        })));
        
        // Also debug headers for comparison
        console.log('Header cells:', Array.from(headerCells).map((cell, idx) => ({
          index: idx,
          text: cell.textContent.trim().substring(0, 30),
          classes: cell.className
        })));
      }
      
      rows.forEach((row, rowIndex) => {
        const rowData = {};
        const cells = row.querySelectorAll('td, th[scope="row"]');
        
        let headerIndex = 0;
        
        cells.forEach((cell, cellIndex) => {
          // Skip checkbox cells
          if (cell.querySelector('input[type="checkbox"]') || 
              cell.querySelector('.slds-checkbox')) {
            return;
          }
          
          // Skip row number cells - they have specific attributes
          if (cell.querySelector('.slds-row-number') || 
              cell.getAttribute('data-col-key-value') === 'ROW_NUMBER' ||
              (cellIndex === 1 && !cell.querySelector('a') && /^\d+$/.test(cell.textContent.trim()))) {
            return;
          }
          
          // Skip action cells
          if (cell.querySelector('.slds-button-group-row') || 
              cell.classList.contains('actionColumn')) {
            return;
          }
          
          // Map to the current header
          if (headerIndex < headers.length) {
            let cellValue = '';
            
            // Try to get the main value, excluding edit controls
            const outputField = cell.querySelector('.outputField, .forceOutputField');
            const primaryLink = cell.querySelector('a:not([title*="Edit"])');
            const valueSpan = cell.querySelector('span.uiOutputText, span.forceOutputText');
            
            if (outputField) {
              // Get text from output field, excluding edit buttons
              const clone = outputField.cloneNode(true);
              // Remove edit buttons from the clone
              clone.querySelectorAll('button, .slds-button, a[title*="Edit"]').forEach(el => el.remove());
              cellValue = clone.textContent.trim();
            } else if (valueSpan) {
              cellValue = valueSpan.textContent.trim();
            } else if (primaryLink && !primaryLink.title?.includes('Edit')) {
              cellValue = primaryLink.textContent.trim();
            } else {
              // Fallback: clone the cell and remove edit controls
              const cellClone = cell.cloneNode(true);
              cellClone.querySelectorAll('button, .slds-button, a[title*="Edit"], .inline-edit-trigger').forEach(el => el.remove());
              cellValue = cellClone.textContent.trim();
            }
            
            rowData[headers[headerIndex]] = cellValue;
            headerIndex++;
          }
        });
        
        if (Object.keys(rowData).length > 0) {
          data.push(rowData);
        }
      });
    }
  } else {
    // Classic view extraction
    const grid = document.querySelector('.x-grid3, .listBody, .list');
    if (grid) {
      const headers = Array.from(grid.querySelectorAll('.x-grid3-header th, .list th, .headerRow th'))
        .map(th => th.textContent.trim())
        .filter(text => text && text !== 'Action');
      
      const rows = grid.querySelectorAll('.x-grid3-row, .dataRow, tbody tr.dataRow');
      
      rows.forEach(row => {
        const rowData = {};
        const cells = row.querySelectorAll('.x-grid3-cell, .dataCell, td.dataCell');
        
        cells.forEach((cell, index) => {
          if (headers[index]) {
            rowData[headers[index]] = cell.textContent.trim();
          }
        });
        
        if (Object.keys(rowData).length > 0) {
          data.push(rowData);
        }
      });
    }
  }
  
  // Records extracted from DOM
  return data;
}

async function getSessionId() {
  console.log('Starting session ID extraction using Inspector Reloaded approach...');
  
  try {
    // Method 1: Check for OAuth token in URL hash (Inspector Reloaded approach)
    const urlHash = window.location.hash;
    if (urlHash && urlHash.includes('access_token=')) {
      const tokenMatch = urlHash.match(/access_token=([^&]+)/);
      if (tokenMatch && tokenMatch[1]) {
        const token = decodeURIComponent(tokenMatch[1]);
        console.log('Found OAuth token in URL hash, length:', token.length);
        // Store in localStorage for future use
        localStorage.setItem('sfdcSessionId', token);
        return { sessionId: token, domain: window.location.hostname };
      }
    }
    
    // Method 2: Check localStorage for stored OAuth token
    // Note: Skip localStorage check as it may be from wrong domain - always get fresh session from cookies
    
    // Method 3: Modern Lightning Experience - check for session tokens
    if (window.location.href.includes('lightning')) {
      console.log('Lightning Experience detected, trying modern methods...');
      
      // Try to find the session ID via Aura framework
      if (window.$A && window.$A.getContext) {
        try {
          const context = window.$A.getContext();
          const token = context.getToken && context.getToken();
          if (token && token.length > 10) {
            console.log('Found Lightning token via $A.getContext, length:', token.length);
            return { sessionId: token, domain: window.location.hostname };
          }
        } catch (e) {
          console.log('$A.getContext failed:', e.message);
        }
      }
      
      // Check for Lightning Web Components context
      if (window.LightningElement || window.lwc) {
        try {
          // Look for session context in Lightning page state
          const pageStates = document.querySelectorAll('script[type="application/json"]');
          for (const state of pageStates) {
            try {
              const data = JSON.parse(state.textContent);
              if (data.context && data.context.sessionId) {
                console.log('Found session ID in LWC page state');
                return { sessionId: data.context.sessionId, domain: window.location.hostname };
              }
              if (data.sessionId) {
                console.log('Found session ID in page state');
                return { sessionId: data.sessionId, domain: window.location.hostname };
              }
            } catch (e) {}
          }
        } catch (e) {}
      }
      
      // Try to find session ID in meta tags (newer Lightning)
      const metaTags = document.querySelectorAll('meta[name*="session"], meta[name*="csrf"], meta[name*="token"]');
      for (const meta of metaTags) {
        const content = meta.getAttribute('content');
        if (content && content.length > 15 && !content.includes('false')) {
          console.log('Found potential session token in meta tag:', meta.getAttribute('name'));
          return { sessionId: content, domain: window.location.hostname };
        }
      }
    }
    
    // Method 2: Check for Aura framework tokens
    const configSelectors = [
      'script[data-aura-config]',
      'script[type="application/json"][data-aura-config]',
      'script#auraConfig',
      'script[data-aura-rendered-by]'
    ];
    
    for (const selector of configSelectors) {
      const configEl = document.querySelector(selector);
      if (configEl) {
        try {
          const config = JSON.parse(configEl.textContent);
          if (config.token && config.token.length > 10) {
            console.log('Found token in Aura config element:', selector);
            return { sessionId: config.token, domain: window.location.hostname };
          }
          if (config.context && config.context.token) {
            console.log('Found token in Aura context:', selector);
            return { sessionId: config.context.token, domain: window.location.hostname };
          }
        } catch (e) {
          console.log('Failed to parse config element:', selector, e.message);
        }
      }
    }
    
    // Method 3: Search all scripts for various token patterns
    const scripts = document.getElementsByTagName('script');
    console.log(`Searching ${scripts.length} script tags for session tokens...`);
    
    for (let script of scripts) {
      const content = script.innerHTML;
      if (!content || content.length < 50) continue;
      
      // Pattern 1: Direct token assignment
      const tokenPatterns = [
        /"token"\s*:\s*"([A-Za-z0-9!._]{15,})"/g,
        /"sessionId"\s*:\s*"([A-Za-z0-9!._]{15,})"/g,
        /"accessToken"\s*:\s*"([A-Za-z0-9!._]{15,})"/g,
        /window\.(?:CONFIG|pageConfig|GlobalValueProviders)\s*=.*?"token"\s*:\s*"([A-Za-z0-9!._]{15,})"/g,
        /\$A\.configAdapter\.init\([^}]*"token"\s*:\s*"([A-Za-z0-9!._]{15,})"/g
      ];
      
      for (const pattern of tokenPatterns) {
        let match;
        while ((match = pattern.exec(content)) !== null) {
          const token = match[1];
          if (token && token.length >= 15 && !token.includes('false') && !token.includes('null')) {
            console.log('Found token via pattern search, length:', token.length);
            return { sessionId: token, domain: window.location.hostname };
          }
        }
      }
      
      // Pattern 2: Global config objects
      if (content.includes('window.') && (content.includes('Config') || content.includes('sessionId'))) {
        const configMatches = [
          /window\.(CONFIG|Config|pageConfig|GlobalValueProviders)\s*=\s*({[\s\S]*?});/g,
          /var\s+(CONFIG|Config|pageConfig)\s*=\s*({[\s\S]*?});/g
        ];
        
        for (const configPattern of configMatches) {
          let configMatch;
          while ((configMatch = configPattern.exec(content)) !== null) {
            try {
              const configObj = JSON.parse(configMatch[2]);
              if (configObj.token && configObj.token.length > 10) {
                console.log('Found token in global config object');
                return { sessionId: configObj.token, domain: window.location.hostname };
              }
              if (configObj.sessionId && configObj.sessionId.length > 10) {
                console.log('Found sessionId in global config object');
                return { sessionId: configObj.sessionId, domain: window.location.hostname };
              }
              if (configObj.context && configObj.context.token) {
                console.log('Found token in config context');
                return { sessionId: configObj.context.token, domain: window.location.hostname };
              }
            } catch (e) {}
          }
        }
      }
    }
    
    // Method 4: Check for session ID in window global variables
    const globalVars = ['CONFIG', 'pageConfig', 'GlobalValueProviders', 'sessionId', 'SFDC_SESSION'];
    for (const varName of globalVars) {
      try {
        const globalVar = window[varName];
        if (globalVar) {
          if (typeof globalVar === 'string' && globalVar.length > 15) {
            console.log(`Found session ID in window.${varName}`);
            return { sessionId: globalVar, domain: window.location.hostname };
          }
          if (typeof globalVar === 'object') {
            if (globalVar.token && globalVar.token.length > 10) {
              console.log(`Found token in window.${varName}.token`);
              return { sessionId: globalVar.token, domain: window.location.hostname };
            }
            if (globalVar.sessionId && globalVar.sessionId.length > 10) {
              console.log(`Found sessionId in window.${varName}.sessionId`);
              return { sessionId: globalVar.sessionId, domain: window.location.hostname };
            }
          }
        }
      } catch (e) {}
    }
    
    console.log('No session token found in page content, trying cookies...');
    
  } catch (e) {
    console.error('Error during session ID extraction:', e);
  }
  
  // Method 5: Fall back to cookie-based session ID via background script (Inspector Reloaded approach)
  return new Promise((resolve) => {
    // First get the SF host, then get the session - this is the Inspector Reloaded method
    chrome.runtime.sendMessage({ 
      message: 'getSfHost', 
      url: window.location.href 
    }, (sfHost) => {
      if (chrome.runtime.lastError) {
        console.error('Error getting SF host:', chrome.runtime.lastError);
        resolve(null);
        return;
      }
      
      if (!sfHost) {
        console.log('No SF host found');
        resolve(null);
        return;
      }
      
      console.log('SF host found:', sfHost);
      
      // Now get the session for this host
      chrome.runtime.sendMessage({
        message: 'getSession',
        sfHost: sfHost
      }, (session) => {
        if (chrome.runtime.lastError) {
          console.error('Error getting session:', chrome.runtime.lastError);
          resolve(null);
          return;
        }
        
        const sessionId = session?.key;
        if (sessionId) {
          console.log('Found session ID in cookies using Inspector method');
          console.log('Session info:', {
            length: sessionId.length,
            hostname: session.hostname
          });
          // Store the successful session for future use
          if (sessionId.length > 15) {
            localStorage.setItem('sfdcSessionId', sessionId);
          }
          // Return both session ID and the correct domain
          resolve({ sessionId: sessionId, domain: session.hostname });
        } else {
          console.log('No session ID found using Inspector method');
          resolve(null);
        }
      });
    });
  });
}

async function fetchListViewDataViaAPI(sessionId, sessionDomain) {
  try {
    const currentUrl = window.location.href;
    // Use the session domain for API calls instead of current page domain
    const instanceUrl = sessionDomain ? `https://${sessionDomain}` : window.location.origin;
    
    console.log('=== Salesforce API Connection Debug ===');
    console.log('Current URL:', currentUrl);
    console.log('Page Origin:', window.location.origin);
    console.log('Session Domain:', sessionDomain);
    console.log('API Instance URL:', instanceUrl);
    console.log('Session ID provided:', sessionId ? `Yes (length: ${sessionId.length})` : 'No');
    console.log('Session ID first 10 chars:', sessionId ? sessionId.substring(0, 10) + '...' : 'N/A');
    
    // Extract list view info from URL - handle both ID and name formats
    const listViewIdMatch = currentUrl.match(/filterName=([a-zA-Z0-9]{15,18})/);
    const listViewNameMatch = currentUrl.match(/filterName=([^&]+)/);
    const objectMatch = currentUrl.match(/\/(\w+)\/list/);
    
    if (!objectMatch) {
      console.log('Not on a list view page');
      return null;
    }
    
    const objectType = objectMatch[1];
    console.log(`Object type detected: ${objectType}`);
    
    let soqlQuery = null;
    let listViewId = null;
    let listViewName = null;
    let actualListViewName = null;
    
    if (listViewIdMatch) {
      listViewId = listViewIdMatch[1];
      console.log(`List view ID found: ${listViewId}`);
    } else if (listViewNameMatch) {
      listViewName = decodeURIComponent(listViewNameMatch[1]);
      console.log(`List view name found: ${listViewName}`);
    }
    
    // First, try to get all list views to find the correct ID if we only have a name
    if (listViewName && !listViewId) {
      try {
        console.log('Looking up list view ID from name...');
        const listViewsResponse = await makeAPIRequest(sessionId, `${instanceUrl}/services/data/v59.0/sobjects/${objectType}/listviews`);
        
        if (listViewsResponse.success && listViewsResponse.data && listViewsResponse.data.listviews) {
          const listView = listViewsResponse.data.listviews.find(lv => 
            lv.developerName === listViewName || lv.label === listViewName || lv.id === listViewName
          );
          
          if (listView) {
            listViewId = listView.id;
            console.log(`Found list view ID for "${listViewName}": ${listViewId}`);
          } else {
            console.log(`Available list views:`, listViewsResponse.data.listviews.map(lv => ({
              id: lv.id,
              label: lv.label,
              developerName: lv.developerName
            })));
          }
        }
      } catch (error) {
        console.log('Could not look up list view ID:', error);
      }
    }
    
    // Now try to get the exact list view query and columns
    if (listViewId) {
      console.log(`Using list view ID: ${listViewId}`);
      
      // Get the list view metadata to understand the exact query being used
      try {
        const listViewResponse = await makeAPIRequest(sessionId, `${instanceUrl}/services/data/v59.0/sobjects/${objectType}/listviews/${listViewId}/describe`);
        
        if (listViewResponse.success && listViewResponse.data) {
          const listViewData = listViewResponse.data;
          console.log('List view describe metadata retrieved:', listViewData);
          console.log('Sample column metadata:', listViewData.columns?.[0]);
          
          // Store the list view name from the API response
          actualListViewName = listViewData.label || listViewData.name || listViewData.developerName;
          console.log('List view name from API:', actualListViewName);
          
          // Try to extract columns from the raw query first (most accurate)
          let columnNames = [];
          
          // First, get the visible columns from the DOM as reference
          const visibleColumns = getVisibleColumnsFromDOM();
          console.log('Visible columns from DOM:', visibleColumns);
          
          if (listViewData.query && typeof listViewData.query === 'string') {
            console.log('Raw list view describe query:', listViewData.query);
            
            // Extract SELECT fields from the raw SOQL
            const selectMatch = listViewData.query.match(/SELECT\s+(.+?)\s+FROM/i);
            if (selectMatch && selectMatch[1]) {
              const selectClause = selectMatch[1].trim();
              console.log('Raw SELECT clause:', selectClause);
              
              // Parse the fields (handle functions like convertCurrency)
              columnNames = selectClause
                .split(',')
                .map(field => field.trim())
                .map(field => {
                  // Handle functions like convertCurrency(Amount)
                  if (field.includes('(') && field.includes(')')) {
                    const funcMatch = field.match(/\w+\(([^)]+)\)/);
                    return funcMatch ? funcMatch[1] : field;
                  }
                  return field;
                })
                .filter(field => {
                  if (!field || field === '') return false;
                  
                  // Create mapping of API field names to possible display names
                  const fieldToDisplayMapping = {
                    'Id': ['Record ID', 'ID', 'Id'],
                    'RecordTypeId': ['Record Type ID', 'Record Type'],
                    'CurrencyIsoCode': ['Currency', 'Currency Code'],
                    'CreatedDate': ['Created Date', 'Date Created', 'Created'],
                    'LastModifiedDate': ['Last Modified Date', 'Date Modified', 'Modified Date', 'Last Modified'],
                    'SystemModstamp': ['System Modstamp', 'Last Modified'],
                    'CreatedById': ['Created By ID', 'Created By'],
                    'LastModifiedById': ['Last Modified By ID', 'Modified By', 'Last Modified By'],
                    'OwnerId': ['Owner ID'],
                    'AccountId': ['Account ID']
                  };
                  
                  // Check if this field is actually visible in the list view
                  const isFieldVisible = fieldToDisplayMapping[field] ? 
                    fieldToDisplayMapping[field].some(displayName => 
                      visibleColumns.some(col => 
                        col.toLowerCase().includes(displayName.toLowerCase()) ||
                        displayName.toLowerCase().includes(col.toLowerCase())
                      )
                    ) : false; // If no mapping exists, field is NOT visible by default
                  
                  // For unmapped fields, check if they might match visible columns directly
                  const isDirectMatch = !fieldToDisplayMapping[field] && 
                    visibleColumns.some(col => {
                      const colLower = col.toLowerCase();
                      const fieldLower = field.toLowerCase();
                      return colLower.includes(fieldLower) || 
                             fieldLower.includes(colLower) ||
                             colLower.replace(/\s+/g, '') === fieldLower ||
                             colLower.replace(/\s+/g, '').includes(fieldLower);
                    });
                  
                  // Filter out internal reference fields that are never displayed
                  const isInternalField = field.includes('.Id') || field.includes('.RecordTypeId');
                  
                  // Determine if field should be included
                  const shouldInclude = (isFieldVisible || isDirectMatch) && !isInternalField;
                  
                  console.log(`Field: ${field}, isFieldVisible: ${isFieldVisible}, isDirectMatch: ${isDirectMatch}, isInternalField: ${isInternalField}, shouldInclude: ${shouldInclude}`);
                  
                  return shouldInclude;
                });
              
              console.log('Filtered columns from SELECT clause:', columnNames);
            }
          }
          
          // Fallback to column metadata if query parsing failed
          if (columnNames.length === 0 && listViewData.columns && listViewData.columns.length > 0) {
            columnNames = listViewData.columns
              .filter(col => col.fieldNameOrPath && col.hidden !== true)
              .map(col => col.fieldNameOrPath);
            
            console.log('Fallback: columns from metadata:', columnNames);
          }
          
          // Only proceed if we have columns
          if (columnNames.length > 0) {
            // Build the SELECT clause with the exact columns from the list view
            soqlQuery = `SELECT ${columnNames.join(', ')} FROM ${objectType}`;
            // Extract WHERE clause from the raw query string if available
            if (listViewData.query && typeof listViewData.query === 'string') {
              
              // Parse the WHERE clause from the actual SOQL
              const whereMatch = listViewData.query.match(/WHERE\s+(.+?)(?:\s+ORDER\s+BY|$)/i);
              if (whereMatch && whereMatch[1].trim()) {
                const whereClause = whereMatch[1].trim();
                console.log('Extracted WHERE clause:', whereClause);
                soqlQuery += ` WHERE ${whereClause}`;
              }
            }
            
            // Add ORDER BY if specified in the list view
            if (listViewData.orderBy && listViewData.orderBy.length > 0) {
              const orderByClause = listViewData.orderBy
                .map(order => {
                  const field = order.fieldNameOrPath;
                  const direction = order.sortDirection === 'ascending' ? 'ASC' : 
                                   order.sortDirection === 'descending' ? 'DESC' : 'ASC';
                  const nulls = order.sortDirection === 'ascending' ? 'NULLS FIRST' : 'NULLS LAST';
                  return `${field} ${direction} ${nulls}`;
                })
                .join(', ');
              soqlQuery += ` ORDER BY ${orderByClause}`;
            } else {
              // Default ordering
              soqlQuery += ' ORDER BY CreatedDate DESC';
            }
            
            console.log('Built query from list view describe metadata:', soqlQuery);
          }
        }
      } catch (metadataError) {
        console.log('Could not fetch list view metadata:', metadataError);
      }
    }
    
    // If we couldn't get the query from list view metadata, try alternative approaches
    if (!soqlQuery) {
      console.log('List view metadata not available, trying alternative approach');
      
      // Try to use the List View Results API directly
      if (listViewId) {
        try {
          console.log('Trying to get list view results for ID:', listViewId);
          const resultsResponse = await makeAPIRequest(sessionId, `${instanceUrl}/services/data/v59.0/sobjects/${objectType}/listviews/${listViewId}/results`);
          
          if (resultsResponse.success && resultsResponse.data) {
            console.log('Got list view results, extracting columns');
            const results = resultsResponse.data;
            console.log('Sample results column metadata:', results.columns?.[0]);
            
            // Extract column information from the results metadata
            if (results.columns && results.columns.length > 0) {
              const columnNames = results.columns
                .filter(col => {
                  // Only include fields that are actually displayed (not system/hidden fields)
                  return col.fieldNameOrPath && 
                         col.hidden !== true && 
                         col.displayed !== false &&
                         // Filter out common system fields that aren't displayed
                         !['RecordTypeId', 'CurrencyIsoCode', 'CreatedDate', 'LastModifiedDate', 'SystemModstamp'].includes(col.fieldNameOrPath) &&
                         // Filter out internal field patterns
                         !col.fieldNameOrPath.includes('.Id') &&
                         !col.fieldNameOrPath.includes('.RecordTypeId') &&
                         !col.fieldNameOrPath.endsWith('Id') ||
                         col.fieldNameOrPath === 'Id'; // Keep the main Id field
                })
                .map(col => col.fieldNameOrPath);
              
              console.log('Columns from list view results:', columnNames);
              
              // Build query with list view columns, filters, and ordering
              soqlQuery = `SELECT ${columnNames.join(', ')} FROM ${objectType}`;
              
              // Try to extract WHERE and ORDER BY from the list view query
              if (results.query && typeof results.query === 'string') {
                console.log('Raw list view results query:', results.query);
                
                // Extract WHERE clause
                const whereMatch = results.query.match(/WHERE\s+(.+?)(?:\s+ORDER\s+BY|$)/i);
                if (whereMatch && whereMatch[1].trim()) {
                  const whereClause = whereMatch[1].trim();
                  console.log('Extracted WHERE clause from results:', whereClause);
                  soqlQuery += ` WHERE ${whereClause}`;
                }
                
                // Extract ORDER BY clause
                const orderMatch = results.query.match(/ORDER\s+BY\s+(.+)$/i);
                if (orderMatch && orderMatch[1].trim()) {
                  soqlQuery += ` ORDER BY ${orderMatch[1].trim()}`;
                } else {
                  soqlQuery += ' ORDER BY CreatedDate DESC';
                }
              } else {
                soqlQuery += ' ORDER BY CreatedDate DESC';
              }
            }
          }
        } catch (resultsError) {
          console.log('Could not fetch list view results:', resultsError);
        }
      }
    }
    
    // Last resort: build a comprehensive query based on object type
    if (!soqlQuery) {
      console.log('Building fallback comprehensive query for object type:', objectType);
      
      if (objectType === 'Account') {
        soqlQuery = `SELECT Id, Name, Type, Industry, Phone, Website, BillingStreet, BillingCity, BillingState, BillingPostalCode, BillingCountry, Owner.Name, CreatedDate, LastModifiedDate FROM ${objectType}`;
      } else if (objectType === 'Contact') {
        soqlQuery = `SELECT Id, Name, FirstName, LastName, Email, Phone, MobilePhone, Account.Name, Title, Department, Owner.Name, CreatedDate, LastModifiedDate FROM ${objectType}`;
      } else if (objectType === 'Opportunity') {
        soqlQuery = `SELECT Id, Name, StageName, Amount, CloseDate, Account.Name, Type, LeadSource, Owner.Name, CreatedDate, LastModifiedDate FROM ${objectType}`;
      } else if (objectType === 'Lead') {
        soqlQuery = `SELECT Id, Name, FirstName, LastName, Email, Phone, Company, Status, LeadSource, Industry, Owner.Name, CreatedDate, LastModifiedDate FROM ${objectType}`;
      } else if (objectType === 'Case') {
        soqlQuery = `SELECT Id, CaseNumber, Subject, Status, Priority, Type, Reason, Contact.Name, Account.Name, Owner.Name, CreatedDate, LastModifiedDate FROM ${objectType}`;
      } else {
        soqlQuery = `SELECT Id, Name, Owner.Name, CreatedDate, LastModifiedDate FROM ${objectType}`;
      }
      
      soqlQuery += ' ORDER BY CreatedDate DESC';
    }
    
    console.log('Final SOQL query:', soqlQuery);
    
    // Test connectivity first with a simple API call
    // Enhanced connectivity test with better debugging
    console.log('Testing Salesforce API connectivity...');
    console.log('Test URL:', `${instanceUrl}/services/data/v59.0/`);
    
    const connectivityTest = await makeAPIRequest(sessionId, `${instanceUrl}/services/data/v59.0/`);
    
    if (!connectivityTest.success) {
      console.error('Connectivity test failed with error:', connectivityTest.error);
      console.error('Status code:', connectivityTest.status);
      if (connectivityTest.errorData) {
        console.error('Error details:', connectivityTest.errorData);
      }
      
      // If it's a 401 error, clear stored tokens and suggest refresh
      if (connectivityTest.status === 401) {
        console.log('Clearing potentially expired OAuth token');
        localStorage.removeItem('sfdcSessionId');
        throw new Error('Authentication failed. Your session may have expired. Please refresh the page and try again.');
      }
      
      // Try a different API version if the main one fails
      console.log('Trying alternative API version...');
      const altTest = await makeAPIRequest(sessionId, `${instanceUrl}/services/data/v58.0/`);
      if (altTest.success) {
        console.log('Alternative API version successful!');
      } else {
        console.log('Alternative API version also failed:', altTest.error);
        if (altTest.status === 401) {
          localStorage.removeItem('sfdcSessionId');
          throw new Error('Authentication failed. Your session may have expired. Please refresh the page and try again.');
        }
        console.log('Will attempt query anyway...');
      }
    } else {
      console.log('Connectivity test successful!');
      console.log('Available API versions:', connectivityTest.data);
    }
    
    // Fetch all records using pagination
    const allRecords = await fetchAllRecordsWithPagination(sessionId, instanceUrl, soqlQuery, objectType, currentUrl, actualListViewName);
    
    if (allRecords.length === 0) {
      console.log('No records returned from API, will fall back to DOM extraction');
      return null;
    }
    
    console.log(`Successfully fetched ${allRecords.length} records from API`);
    
    // Return an object with both records and metadata for filename generation
    let listViewDisplayName = 'Salesforce Export';
    
    // Try to get the list view name from the URL first
    if (currentUrl) {
      const listViewNameMatch = currentUrl.match(/filterName=([^&]+)/);
      if (listViewNameMatch) {
        listViewDisplayName = decodeURIComponent(listViewNameMatch[1]);
      }
    }
    
    // Use the actual list view name from API if available
    if (actualListViewName) {
      listViewDisplayName = actualListViewName;
    }
    
    return {
      records: allRecords,
      listViewName: listViewDisplayName,
      objectType: objectType
    };
    
  } catch (error) {
    console.error('API fetch failed:', error);
    return null;
  }
}

// New helper function to handle API requests through background script
async function makeAPIRequest(sessionId, url) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({
      action: 'salesforceApiRequest',
      url: url,
      sessionId: sessionId,
      method: 'GET'
    }, (response) => {
      resolve(response);
    });
  });
}

// Function to fetch all records using pagination (no artificial limits)
async function fetchAllRecordsWithPagination(sessionId, instanceUrl, soqlQuery, objectType, currentUrl, actualListViewName) {
  let allRecords = [];
  let nextRecordsUrl = null;
  let batchCount = 0;
  const maxBatches = 1000; // Safety limit to prevent infinite loops (1000 batches max)
  
  try {
    // First request - don't add LIMIT, let Salesforce use its default batch size
    let response = await makeAPIRequest(sessionId, `${instanceUrl}/services/data/v59.0/query?q=${encodeURIComponent(soqlQuery)}`);
    
    if (!response.success) {
      // Try a simpler query if the complex one failed
      console.log('Complex query failed, trying simple query');
      const simpleQuery = `SELECT Id, Name FROM ${objectType} ORDER BY CreatedDate DESC`;
      response = await makeAPIRequest(sessionId, `${instanceUrl}/services/data/v59.0/query?q=${encodeURIComponent(simpleQuery)}`);
      
      if (!response.success) {
        throw new Error('Both complex and simple queries failed: ' + response.error);
      }
    }
    
    // Process first batch
    if (response.data.records) {
      const cleanedRecords = cleanRecords(response.data.records);
      allRecords = allRecords.concat(cleanedRecords);
      console.log(`Batch ${++batchCount}: Fetched ${cleanedRecords.length} records (Total: ${allRecords.length})`);
      
      // Update export button with progress
      if (exportButton) {
        updateButtonText(`Loading records... (${allRecords.length})`);
      }
      
      // Check if there are more records
      nextRecordsUrl = response.data.nextRecordsUrl;
    }
    
    // Continue fetching while there are more records and we haven't hit our safety limit
    while (nextRecordsUrl && batchCount < maxBatches) {
      const nextResponse = await makeAPIRequest(sessionId, instanceUrl + nextRecordsUrl);
      
      if (!nextResponse.success) {
        console.log('Failed to fetch next batch, stopping pagination');
        break;
      }
      
      if (nextResponse.data.records) {
        const cleanedRecords = cleanRecords(nextResponse.data.records);
        allRecords = allRecords.concat(cleanedRecords);
        console.log(`Batch ${++batchCount}: Fetched ${cleanedRecords.length} records (Total: ${allRecords.length})`);
        
        // Update export button with progress
        if (exportButton) {
          updateButtonText(`Loading records... (${allRecords.length})`);
        }
        
        nextRecordsUrl = nextResponse.data.nextRecordsUrl;
      } else {
        break;
      }
    }
    
    if (batchCount >= maxBatches && nextRecordsUrl) {
      console.log(`Reached safety limit of ${maxBatches} batches (${allRecords.length} records). Some records may not be included.`);
      if (exportButton) {
        updateButtonText(`Safety limit reached (${allRecords.length} records)`);
      }
    }
    
    console.log(`Pagination complete: ${allRecords.length} total records fetched in ${batchCount} batches`);
    return allRecords;
    
  } catch (error) {
    console.error('Error in pagination:', error);
    throw error;
  }
}

// Helper function to clean and flatten records
function cleanRecords(records) {
  return records.map(record => {
    const cleaned = {};
    
    for (const key in record) {
      if (key !== 'attributes') {
        if (typeof record[key] === 'object' && record[key] !== null && !Array.isArray(record[key])) {
          // Handle nested objects (like Account.Name)
          for (const nestedKey in record[key]) {
            if (nestedKey !== 'attributes') {
              cleaned[`${key}.${nestedKey}`] = record[key][nestedKey];
            }
          }
        } else {
          cleaned[key] = record[key];
        }
      }
    }
    
    return cleaned;
  });
}

// Helper function to get visible column headers from the DOM
function getVisibleColumnsFromDOM() {
  const visibleHeaders = [];
  
  // Try to get headers from the current page
  const headerSelectors = [
    'table.slds-table thead th',
    'table.slds-table thead td',
    '.listViewHeaders th',
    '.x-grid3-header th'
  ];
  
  for (const selector of headerSelectors) {
    const headers = document.querySelectorAll(selector);
    if (headers.length > 0) {
      headers.forEach(header => {
        // Skip checkbox and action columns
        if (header.querySelector('input[type="checkbox"]') || 
            header.querySelector('.slds-checkbox') ||
            header.textContent.trim() === '' ||
            header.textContent.includes('Action') ||
            header.textContent.includes('Select All')) {
          return;
        }
        
        const headerText = header.textContent.trim();
        if (headerText && !headerText.includes('Sort by:')) {
          // Clean up the header text
          const cleanHeader = headerText.split('\n')[0].trim();
          if (cleanHeader && !visibleHeaders.includes(cleanHeader)) {
            visibleHeaders.push(cleanHeader);
          }
        }
      });
      break; // Found headers, stop looking
    }
  }
  
  return visibleHeaders;
}

// Helper function to extract visible fields from the DOM
function getVisibleFieldsFromDOM() {
  const fields = new Set(['Id']); // Always include Id
  
  // Try to get field names from table headers
  const headerCells = document.querySelectorAll('table.slds-table thead th, table.slds-table thead td');
  
  headerCells.forEach(cell => {
    // Look for data attributes that might contain field API names
    let fieldName = cell.getAttribute('data-field-name') || 
                    cell.getAttribute('data-col-key-value') ||
                    cell.getAttribute('data-field');
    
    // Skip invalid field names that contain DOM element identifiers
    if (fieldName && 
        !fieldName.includes('-') && // Skip fields like '0-rowNumber-0'
        fieldName !== 'ROW_NUMBER' && 
        fieldName !== 'ACTION' &&
        fieldName !== 'SELECTABLE_CHECKBOX' &&
        !fieldName.match(/^\d+$/)) { // Skip numeric-only field names
      fields.add(fieldName);
    }
  });
  
  // If we didn't find valid field names in attributes, use standard field mappings
  if (fields.size === 1) {
    // Get the object type from the URL
    const objectMatch = window.location.href.match(/\/(\w+)\/list/);
    if (objectMatch) {
      const objectType = objectMatch[1];
      
      // Define standard fields based on object type
      if (objectType === 'Account') {
        fields.add('Name');
        fields.add('Type');
        fields.add('Industry');
        fields.add('Phone');
        fields.add('Website');
        fields.add('BillingCity');
        fields.add('BillingState');
        fields.add('Owner.Name');
      } else if (objectType === 'Contact') {
        fields.add('Name');
        fields.add('FirstName');
        fields.add('LastName');
        fields.add('Email');
        fields.add('Phone');
        fields.add('Account.Name');
        fields.add('Title');
      } else if (objectType === 'Opportunity') {
        fields.add('Name');
        fields.add('StageName');
        fields.add('Amount');
        fields.add('CloseDate');
        fields.add('Account.Name');
        fields.add('Type');
      } else if (objectType === 'Lead') {
        fields.add('Name');
        fields.add('FirstName');
        fields.add('LastName');
        fields.add('Email');
        fields.add('Phone');
        fields.add('Company');
        fields.add('Status');
        fields.add('LeadSource');
      } else if (objectType === 'Case') {
        fields.add('CaseNumber');
        fields.add('Subject');
        fields.add('Status');
        fields.add('Priority');
        fields.add('Contact.Name');
        fields.add('Account.Name');
      } else {
        // Default fields for custom objects
        fields.add('Name');
      }
    }
  }
  
  return Array.from(fields);
}

async function exportToExcel(data, listViewName = null, objectType = null) {
  console.log('Starting Excel export with data:', data);
  console.log('List view name for filename:', listViewName);
  
  if (!data || data.length === 0) {
    throw new Error('No data to export');
  }
  
  try {
    // Check if XLSX is available
    if (typeof XLSX === 'undefined') {
      throw new Error('XLSX library not loaded. Please refresh the page and try again.');
    }
    
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Salesforce Data');
    
    // Auto-size columns
    const range = XLSX.utils.decode_range(ws['!ref']);
    const colWidths = [];
    
    for (let C = range.s.c; C <= range.e.c; ++C) {
      let maxWidth = 10;
      for (let R = range.s.r; R <= range.e.r; ++R) {
        const cellAddress = XLSX.utils.encode_cell({ r: R, c: C });
        if (ws[cellAddress] && ws[cellAddress].v) {
          const cellValue = ws[cellAddress].v.toString();
          maxWidth = Math.max(maxWidth, cellValue.length + 2);
        }
      }
      colWidths.push({ wch: Math.min(maxWidth, 50) });
    }
    ws['!cols'] = colWidths;
    
    // Generate Excel file as base64
    const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' });
    
    // Generate filename based on list view name
    let filename;
    if (listViewName && listViewName !== 'Salesforce Export') {
      // Clean the list view name for use in filename
      const cleanName = listViewName
        .replace(/[^a-zA-Z0-9\s\-_]/g, '') // Remove special characters
        .replace(/\s+/g, '_') // Replace spaces with underscores
        .substring(0, 50); // Limit length
      
      const timestamp = new Date().toISOString().slice(0, 10); // Just date (YYYY-MM-DD)
      filename = `${cleanName}_${timestamp}.xlsx`;
    } else {
      // Fallback to timestamped filename
      const timestamp = new Date().toISOString().slice(0, 19).replace(/[:-]/g, '');
      filename = `salesforce_export_${timestamp}.xlsx`;
    }
    
    console.log('Generated filename:', filename);
    
    console.log('Sending download request with base64 data...');
    console.log('Data length:', wbout.length);
    
    chrome.runtime.sendMessage({
      action: 'downloadExcel',
      data: wbout,
      filename: filename
    }, (response) => {
      if (chrome.runtime.lastError) {
        console.error('Error sending download request:', chrome.runtime.lastError);
      } else {
        console.log('Download request sent successfully');
      }
    });
  } catch (error) {
    console.error('Excel generation error:', error);
    throw error;
  }
}

// Try to inject button - now always inject, not just on list views
function tryInjectButton() {
  // Always try to inject in Lightning Experience for persistence
  if (window.location.href.includes('lightning')) {
    setTimeout(() => {
      injectExportButton();
    }, 500);
  } else if (detectListView()) {
    // Only inject on list views in Classic
    setTimeout(() => {
      injectExportButton();
    }, 1000);
  }
}

// Enhanced mutation observer for persistent button
const observer = new MutationObserver((mutations) => {
  let shouldCheckButton = false;
  
  // Check if the DOM structure changed significantly
  mutations.forEach(mutation => {
    if (mutation.type === 'childList') {
      // Check if header elements or important navigation changed
      const addedNodes = Array.from(mutation.addedNodes);
      const hasImportantChanges = addedNodes.some(node => {
        if (node.nodeType === Node.ELEMENT_NODE) {
          return node.matches('.oneHeader, .slds-context-bar, .slds-global-header, .slds-global-navigation') ||
                 node.querySelector('.oneHeader, .slds-context-bar, .slds-global-header, .slds-global-navigation');
        }
        return false;
      });
      
      if (hasImportantChanges) {
        shouldCheckButton = true;
      }
    }
  });
  
  // Check if button still exists every few mutations
  if (shouldCheckButton || !document.getElementById('sf-excel-export-btn')) {
    tryInjectButton();
  }
});

observer.observe(document.body, { 
  childList: true, 
  subtree: true,
  attributes: false,
  characterData: false
});

// Initial attempts with multiple timing strategies
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', tryInjectButton);
} else {
  tryInjectButton();
}

// Multiple injection attempts to catch different loading states
setTimeout(tryInjectButton, 1000);
setTimeout(tryInjectButton, 3000);
setTimeout(tryInjectButton, 5000);

// Periodic check to ensure button persistence
setInterval(() => {
  if (window.location.href.includes('lightning') && !document.getElementById('sf-excel-export-btn')) {
    console.log('Button missing, re-injecting...');
    tryInjectButton();
  }
}, 10000); // Check every 10 seconds

// Listen for manual injection request from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'forceInject') {
    // Force inject on any Salesforce page
    const container = document.querySelector(
      '.slds-page-header, .pbHeader, .bPageHeader, .oneHeaderActions, .actionsContainer, body'
    );
    
    if (container && !exportButton) {
      exportButton = document.createElement('button');
      exportButton.id = 'sf-excel-export-btn';
      updateButtonText('Export to Excel');
      exportButton.className = window.location.href.includes('lightning') ? 
        'slds-button slds-button_neutral' : 'btn';
      exportButton.style.position = 'fixed';
      exportButton.style.top = '10px';
      exportButton.style.right = '10px';
      exportButton.style.zIndex = '9999';
      exportButton.addEventListener('click', handleExport);
      
      document.body.appendChild(exportButton);
      console.log('Export button force injected');
    }
    
    sendResponse({ success: true });
  }
});