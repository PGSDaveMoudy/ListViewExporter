let sfHost;

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  // Perform cookie operations in the background page, because not all foreground pages have access to the cookie API.
  // Firefox does not support incognito split mode, so we use sender.tab.cookieStoreId to select the right cookie store.
  // Chrome does not support sender.tab.cookieStoreId, which means it is undefined, and we end up using the default cookie store according to incognito split mode.
  if (request.message == "getSfHost") {
    const currentDomain = new URL(request.url).hostname;
    // When on a *.visual.force.com page, the session in the cookie does not have API access,
    // so we read the corresponding session from *.salesforce.com page.
    // The first part of the session cookie is the OrgID,
    // which we use as key to support being logged in to multiple orgs at once.
    // http://salesforce.stackexchange.com/questions/23277/different-session-ids-in-different-contexts
    // There is no straight forward way to unambiguously understand if the user authenticated against salesforce.com or cloudforce.com
    // (and thereby the domain of the relevant cookie) cookie domains are therefore tried in sequence.
    chrome.cookies.get({url: request.url, name: "sid", storeId: sender.tab.cookieStoreId}, cookie => {
      if (!cookie || currentDomain.endsWith(".mcas.ms")) { //Domain used by Microsoft Defender for Cloud Apps, where sid exists but cannot be read
        sendResponse(currentDomain);
        return;
      }
      const [orgId] = cookie.value.split("!");
      const orderedDomains = ["salesforce.com", "cloudforce.com", "salesforce.mil", "cloudforce.mil", "sfcrmproducts.cn", "force.com"];

      orderedDomains.forEach(currentDomain => {
        chrome.cookies.getAll({name: "sid", domain: currentDomain, secure: true, storeId: sender.tab.cookieStoreId}, cookies => {

          let sessionCookie = cookies.find(c => c.value.startsWith(orgId + "!") && c.domain != "help.salesforce.com");
          if (sessionCookie) {
            sendResponse(sessionCookie.domain);
          }
        });
      });
    });
    return true; // Tell Chrome that we want to call sendResponse asynchronously.
  }
  if (request.message == "getSession") {
    sfHost = request.sfHost;
    chrome.cookies.get({url: "https://" + request.sfHost, name: "sid", storeId: sender.tab.cookieStoreId}, sessionCookie => {
      if (!sessionCookie) {
        sendResponse(null);
        return;
      }
      let session = {key: sessionCookie.value, hostname: sessionCookie.domain};
      sendResponse(session);
    });
    return true; // Tell Chrome that we want to call sendResponse asynchronously.
  }
  
  // Legacy support for old getSessionId action
  if (request.action === 'getSessionId') {
    const url = new URL(sender.tab.url);
    // First get the correct SF host
    chrome.runtime.sendMessage({message: "getSfHost", url: sender.tab.url}, (sfHost) => {
      if (!sfHost) {
        sendResponse({ sessionId: null });
        return;
      }
      // Then get the session
      chrome.runtime.sendMessage({message: "getSession", sfHost: sfHost}, (session) => {
        if (session && session.key) {
          sendResponse({ 
            sessionId: session.key,
            domain: session.hostname
          });
        } else {
          sendResponse({ sessionId: null });
        }
      });
    });
    return true;
  } else if (request.message == "createWindow") {
    const brow = typeof browser === "undefined" ? chrome : browser;
    brow.windows.create({
      url: request.url,
      incognito: request.incognito ?? false
    });
  } else if (request.message == "reloadPage") {
    chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
      chrome.tabs.reload(tabs[0].id);
    });
  }
  
  // Handle API requests from content script  
  if (request.action === 'salesforceApiRequest') {
    const { url, sessionId, method = 'GET' } = request;
    
    console.log('Making Salesforce API request to:', url);
    console.log('Session ID length:', sessionId ? sessionId.length : 'null');
    
    if (!sessionId) {
      sendResponse({ success: false, error: 'No session ID provided' });
      return true;
    }
    
    // Salesforce Inspector Reloaded approach: handle OAuth tokens properly
    (async () => {
      try {
        console.log('Using Inspector Reloaded authentication method...');
        console.log('Session ID type:', sessionId.length > 100 ? 'OAuth Token' : 'Session ID');
        
        // Inspector Reloaded uses different headers based on session type
        const fetchHeaders = {
          'Accept': 'application/json',
          'Cache-Control': 'no-cache'
        };
        
        // For Salesforce session IDs from cookies, use Authorization: OAuth format
        // This is how Inspector Reloaded handles session cookie authentication
        if (sessionId.includes('!')) {
          // Session cookie format (orgId!sessionId) - use OAuth format
          fetchHeaders['Authorization'] = `OAuth ${sessionId}`;
          console.log('Using OAuth session cookie authentication');
        } else if (sessionId.length > 100) {
          // Long OAuth token - use Bearer authorization
          fetchHeaders['Authorization'] = `Bearer ${sessionId}`;
          console.log('Using OAuth Bearer token authentication');
        } else {
          // Session ID - use X-SFDC-Session header (Inspector's approach)
          fetchHeaders['X-SFDC-Session'] = sessionId;
          console.log('Using X-SFDC-Session authentication');
        }
        
        // Don't set Content-Type for GET requests
        if (method !== 'GET') {
          fetchHeaders['Content-Type'] = 'application/json';
        }
        
        console.log('Request headers:', Object.keys(fetchHeaders));
        
        const response = await fetch(url, {
          method: method,
          headers: fetchHeaders,
          credentials: 'omit' // Inspector doesn't use 'include' for API calls
        });
        
        console.log('Response status:', response.status);
        console.log('Response headers:', Array.from(response.headers.entries()));
        
        if (response.ok) {
          const data = await response.json();
          console.log('API request successful');
          sendResponse({ success: true, data: data });
          return;
        } else if ((response.status === 401 || response.status === 400) && sessionId.length > 15) {
          // If first auth method failed, try alternative methods
          console.log('Primary auth failed, trying alternative authentication...');
          
          let altHeaders = {
            'Accept': 'application/json',
            'Cache-Control': 'no-cache'
          };
          
          // Try the opposite authentication method
          if (fetchHeaders['Authorization']) {
            // If we used Authorization, try X-SFDC-Session
            altHeaders['X-SFDC-Session'] = sessionId;
            console.log('Trying X-SFDC-Session header as fallback');
          } else {
            // If we used X-SFDC-Session, try Authorization Bearer
            if (sessionId.includes('!')) {
              altHeaders['Authorization'] = `OAuth ${sessionId}`;
              console.log('Trying OAuth Authorization as fallback');
            } else {
              altHeaders['Authorization'] = `Bearer ${sessionId}`;
              console.log('Trying Bearer Authorization as fallback');
            }
          }
          
          if (method !== 'GET') {
            altHeaders['Content-Type'] = 'application/json';
          }
          
          const altResponse = await fetch(url, {
            method: method,
            headers: altHeaders,
            credentials: 'omit'
          });
          
          console.log('Alternative auth response status:', altResponse.status);
          
          if (altResponse.ok) {
            const data = await altResponse.json();
            console.log('API request successful with alternative authentication');
            sendResponse({ success: true, data: data });
            return;
          }
        }
        
        // Get detailed error information
        let errorMessage = `${response.status}: ${response.statusText}`;
        let errorData = null;
        
        try {
          errorData = await response.json();
          if (errorData.message) {
            errorMessage += ` - ${errorData.message}`;
          }
          if (errorData.error_description) {
            errorMessage += ` - ${errorData.error_description}`;
          }
          if (errorData.error) {
            errorMessage += ` - ${errorData.error}`;
          }
          console.log('Detailed error response:', errorData);
        } catch (e) {
          // If we can't parse as JSON, try as text
          try {
            const errorText = await response.text();
            if (errorText) {
              errorMessage += ` - ${errorText.substring(0, 200)}`;
            }
            console.log('Error response text:', errorText.substring(0, 500));
          } catch (e2) {
            console.log('Could not read error response');
          }
        }
        
        // Special handling for common Salesforce errors
        if (response.status === 401) {
          // Clear the stored token if it's invalid
          console.log('Clearing potentially expired OAuth token from localStorage');
          errorMessage = 'Session expired or invalid. Please refresh the page and try again.';
        } else if (response.status === 403) {
          errorMessage = 'Access denied. Check your Salesforce permissions.';
        } else if (response.status === 404) {
          errorMessage = 'API endpoint not found. This may be a Salesforce configuration issue.';
        }
        
        console.log('API request failed:', errorMessage);
        sendResponse({ 
          success: false, 
          error: errorMessage,
          status: response.status,
          errorData: errorData
        });
      } catch (error) {
        console.error('Network or fetch error:', error);
        sendResponse({ 
          success: false, 
          error: `Network error: ${error.message}`,
          status: null
        });
      }
    })();
    
    return true; // Keep message channel open for async response
  }
  
  if (request.action === 'downloadExcel') {
    try {
      console.log('Processing download request...');
      console.log('Data type:', typeof request.data);
      console.log('Data length:', request.data ? request.data.length : 0);
      
      // Data is already base64 encoded from content script
      const base64 = request.data;
      
      if (!base64 || base64.length === 0) {
        throw new Error('No data received for download');
      }
      
      // Create data URL
      const dataUrl = `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${base64}`;
      const filename = request.filename || 'salesforce_export.xlsx';
      
      console.log('Creating download with data URL length:', dataUrl.length);
      
      chrome.downloads.download({
        url: dataUrl,
        filename: filename,
        saveAs: true
      }, (downloadId) => {
        if (chrome.runtime.lastError) {
          console.error('Download error:', chrome.runtime.lastError);
        } else {
          console.log('Download started with ID:', downloadId);
        }
      });
      
      sendResponse({ success: true });
    } catch (error) {
      console.error('Download processing error:', error);
      sendResponse({ success: false, error: error.message });
    }
    return true;
  }
  return false;
});

chrome.action.onClicked.addListener(() => {
  chrome.runtime.sendMessage({
    msg: "shortcut_pressed", sfHost, command: "open-popup"
  });
});

chrome.runtime.onInstalled.addListener(() => {
  chrome.action.setBadgeText({ text: '' });
  chrome.action.setBadgeBackgroundColor({ color: '#4688F1' });
});