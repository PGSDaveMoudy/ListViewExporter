document.addEventListener('DOMContentLoaded', () => {
  const statusEl = document.getElementById('status');
  const includeAllFieldsEl = document.getElementById('includeAllFields');
  const useApiEl = document.getElementById('useApi');
  const helpBtn = document.getElementById('helpBtn');
  const refreshBtn = document.getElementById('refreshBtn');
  
  chrome.storage.sync.get(['includeAllFields', 'useApi'], (settings) => {
    includeAllFieldsEl.checked = settings.includeAllFields !== false;
    useApiEl.checked = settings.useApi === true;
  });
  
  includeAllFieldsEl.addEventListener('change', () => {
    chrome.storage.sync.set({ includeAllFields: includeAllFieldsEl.checked });
  });
  
  useApiEl.addEventListener('change', () => {
    chrome.storage.sync.set({ useApi: useApiEl.checked });
  });
  
  helpBtn.addEventListener('click', () => {
    chrome.tabs.create({ url: 'https://help.salesforce.com/s/articleView?id=sf.listviews_parent.htm' });
  });
  
  document.getElementById('injectBtn').addEventListener('click', () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      chrome.tabs.sendMessage(tabs[0].id, { action: 'forceInject' }, (response) => {
        if (chrome.runtime.lastError) {
          statusEl.textContent = 'Could not inject button';
          statusEl.style.color = '#c23934';
        } else {
          statusEl.textContent = 'Button added!';
          statusEl.style.color = '#04844b';
          setTimeout(() => window.close(), 1000);
        }
      });
    });
  });
  
  refreshBtn.addEventListener('click', () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      chrome.tabs.reload(tabs[0].id);
      window.close();
    });
  });
  
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const url = tabs[0].url;
    if (url.includes('salesforce.com') || url.includes('force.com')) {
      statusEl.textContent = 'Connected to Salesforce';
      statusEl.style.color = '#04844b';
    } else {
      statusEl.textContent = 'Not on a Salesforce page';
      statusEl.style.color = '#c23934';
    }
  });
});