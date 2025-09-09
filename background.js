// Background service worker for TabTidy extension
// This file handles the core functionality of the extension

// Initialize extension on installation
chrome.runtime.onInstalled.addListener(() => {
  // Set default settings
  chrome.storage.local.set({
    settings: {
      reminderInterval: 60, // minutes
      autoArchiveDays: 7, // days
      enableReminders: true,
      enableAutoCategorization: true,
      apiKey: '',
      isPremium: false,
      categories: ['Work', 'Shopping', 'Research', 'Entertainment', 'Social Media', 'News', 'Read Later', 'Other']
    },
    archivedTabs: [],
    tabCategories: {},
    folders: {}, // New: folder management
    tabStats: {}, // New: statistics tracking
    lastReminderTime: Date.now(),
    lastArchiveTime: Date.now()
  });

  // Set up periodic reminders
  chrome.alarms.create('tabReminder', {
    delayInMinutes: 60,
    periodInMinutes: 60
  });

  // Set up daily archiving
  chrome.alarms.create('dailyArchive', {
    delayInMinutes: 1440, // 24 hours
    periodInMinutes: 1440
  });

  console.log('TabTidy extension installed successfully');
});

// Listen for alarm events
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'tabReminder') {
    checkAndSendReminders();
  } else if (alarm.name === 'dailyArchive') {
    archiveOldTabs();
  }
});

// Listen for tab updates to categorize new tabs
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    chrome.storage.local.get(['settings', 'tabCategories'], (result) => {
      if (result.settings.enableAutoCategorization) {
        // Check if tab is already categorized
        if (!result.tabCategories[tabId]) {
          categorizeTab(tabId, tab.url, result.settings);
        }
      }
    });
  }
});

// Listen for tab removal to clean up categories
chrome.tabs.onRemoved.addListener((tabId) => {
  chrome.storage.local.get('tabCategories', (result) => {
    const categories = result.tabCategories || {};
    delete categories[tabId];
    chrome.storage.local.set({ tabCategories: categories });
  });
});

// Function to categorize a tab using AI
async function categorizeTab(tabId, url, settings) {
  if (!settings.apiKey) {
    // If no API key, use simple rule-based categorization
    const category = simpleCategorization(url);
    saveTabCategory(tabId, category);
    return;
  }

  try {
    // Prepare the prompt for AI
    const prompt = `Categorize this URL: "${url}" into one of these categories: ${settings.categories.join(', ')}. Respond with only the category name.`;
    
    // Call AI API (simulated here)
    const category = await callAICategorization(prompt, settings.apiKey);
    
    // Save the category
    saveTabCategory(tabId, category);
  } catch (error) {
    console.error('Error categorizing tab:', error);
    // Fallback to simple categorization
    const category = simpleCategorization(url);
    saveTabCategory(tabId, category);
  }
}

// Function to save tab category
function saveTabCategory(tabId, category) {
  chrome.storage.local.get('tabCategories', (result) => {
    const categories = result.tabCategories || {};
    categories[tabId] = category;
    chrome.storage.local.set({ tabCategories: categories });
  });
}

// Simple rule-based categorization as fallback
function simpleCategorization(url) {
  const lowerUrl = url.toLowerCase();
  
  if (lowerUrl.includes('amazon') || lowerUrl.includes('ebay') || lowerUrl.includes('shop')) {
    return 'Shopping';
  } else if (lowerUrl.includes('github') || lowerUrl.includes('stackoverflow') || lowerUrl.includes('documentation')) {
    return 'Work';
  } else if (lowerUrl.includes('youtube') || lowerUrl.includes('netflix') || lowerUrl.includes('twitch')) {
    return 'Entertainment';
  } else if (lowerUrl.includes('facebook') || lowerUrl.includes('twitter') || lowerUrl.includes('instagram')) {
    return 'Social Media';
  } else if (lowerUrl.includes('reddit') || lowerUrl.includes('news') || lowerUrl.includes('bbc') || lowerUrl.includes('cnn')) {
    return 'News';
  } else if (lowerUrl.includes('wikipedia') || lowerUrl.includes('research') || lowerUrl.includes('scholar')) {
    return 'Research';
  } else if (lowerUrl.includes('readlater') || lowerUrl.includes('pocket') || lowerUrl.includes('instapaper')) {
    return 'Read Later';
  } else {
    return 'Other';
  }
}

// Simulated AI categorization API call
async function callAICategorization(prompt, apiKey) {
  // In a real implementation, this would call OpenAI or another AI service
  // For this example, we'll simulate the API call with a timeout
  
  return new Promise((resolve) => {
    setTimeout(() => {
      // Extract domain from prompt for simple categorization
      const urlMatch = prompt.match(/URL: "([^"]+)"/);
      if (urlMatch && urlMatch[1]) {
        const url = urlMatch[1];
        resolve(simpleCategorization(url));
      } else {
        resolve('Other');
      }
    }, 500);
  });
}

// Function to check and send reminders
function checkAndSendReminders() {
  chrome.storage.local.get(['settings', 'tabCategories', 'lastReminderTime'], (result) => {
    if (!result.settings.enableReminders) return;
    
    const now = Date.now();
    const lastReminder = result.lastReminderTime || 0;
    const reminderInterval = result.settings.reminderInterval * 60 * 1000; // Convert to milliseconds
    
    if (now - lastReminder > reminderInterval) {
      // Get all open tabs
      chrome.tabs.query({}, (tabs) => {
        const tabCount = tabs.length;
        const categories = result.tabCategories || {};
        
        // Count tabs by category
        const categoryCounts = {};
        Object.values(categories).forEach(category => {
          categoryCounts[category] = (categoryCounts[category] || 0) + 1;
        });
        
        // Create reminder message based on tab counts
        let message = `You have ${tabCount} open tabs. `;
        
        // Add specific category reminders
        if (categoryCounts['Read Later'] > 5) {
          message += `Consider closing some of your ${categoryCounts['Read Later']} 'read later' tabs. `;
        }
        
        if (tabCount > 20) {
          message += `Closing unused tabs will speed up your browser.`;
        }
        
        // Send notification
        chrome.notifications.create({
          type: 'basic',
          iconUrl: 'icons/GyysEamX0AAUQ0w_48x48.png',
          title: 'TabTidy Reminder',
          message: message
        });
        
        // Update last reminder time
        chrome.storage.local.set({ lastReminderTime: now });
      });
    }
  });
}

// Function to archive old tabs
function archiveOldTabs() {
  chrome.storage.local.get(['settings', 'archivedTabs', 'lastArchiveTime'], (result) => {
    const now = Date.now();
    const lastArchive = result.lastArchiveTime || 0;
    const archiveInterval = result.settings.autoArchiveDays * 24 * 60 * 60 * 1000; // Convert to milliseconds
    
    if (now - lastArchive > archiveInterval) {
      // Get all tabs
      chrome.tabs.query({}, (tabs) => {
        const archivedTabs = result.archivedTabs || [];
        const categories = result.tabCategories || {};
        
        // Archive tabs that haven't been accessed recently
        tabs.forEach(tab => {
          const tabAge = now - tab.lastAccessed;
          const archiveThreshold = result.settings.autoArchiveDays * 24 * 60 * 60 * 1000;
          
          if (tabAge > archiveThreshold) {
            // Check if we've reached the archive limit for free users
            if (!result.settings.isPremium && archivedTabs.length >= 10) {
              return; // Skip archiving for free users with 10+ archived tabs
            }
            
            // Add to archive
            archivedTabs.push({
              id: tab.id,
              url: tab.url,
              title: tab.title,
              category: categories[tab.id] || 'Other',
              archivedAt: now,
              favIconUrl: tab.favIconUrl
            });
            
            // Close the tab
            chrome.tabs.remove(tab.id);
          }
        });
        
        // Save archived tabs
        chrome.storage.local.set({ 
          archivedTabs: archivedTabs,
          lastArchiveTime: now
        });
        
        // Send notification about archived tabs
        if (archivedTabs.length > 0) {
          chrome.notifications.create({
            type: 'basic',
            iconUrl: 'icons/GyysEamX0AAUQ0w_48x48.png',
            title: 'TabTidy Archive',
            message: `Archived ${archivedTabs.length} old tabs to free up memory.`
          });
        }
      });
    }
  });
}

// NEW: Function to save all open tabs at once
function saveAllTabs(folderName = null) {
  chrome.tabs.query({}, (tabs) => {
    chrome.storage.local.get(['settings', 'archivedTabs', 'tabCategories', 'folders', 'tabStats'], (result) => {
      const archivedTabs = result.archivedTabs || [];
      const categories = result.tabCategories || {};
      const folders = result.folders || {};
      const tabStats = result.tabStats || {};
      
      // Check if we've reached the archive limit for free users
      if (!result.settings.isPremium && archivedTabs.length + tabs.length > 10) {
        chrome.notifications.create({
          type: 'basic',
          iconUrl: 'icons/GyysEamX0AAUQ0w_48x48.png',
          title: 'TabTidy - Limit Reached',
          message: 'Free users can only save up to 10 tabs. Upgrade to Premium for unlimited saves.'
        });
        return;
      }
      
      // Create a new folder if no name is provided
      if (!folderName) {
        const now = new Date();
        folderName = `Saved Tabs - ${now.toLocaleDateString()} ${now.toLocaleTimeString()}`;
      }
      
      // Create the folder if it doesn't exist
      if (!folders[folderName]) {
        folders[folderName] = {
          id: Date.now().toString(),
          name: folderName,
          createdAt: Date.now(),
          tabIds: []
        };
      }
      
      // Save all tabs
      let savedCount = 0;
      tabs.forEach(tab => {
        if (tab.url) {
          // Add to archive
          const archivedTab = {
            id: tab.id,
            url: tab.url,
            title: tab.title,
            category: categories[tab.id] || 'Other',
            archivedAt: Date.now(),
            favIconUrl: tab.favIconUrl,
            folderId: folders[folderName].id,
            folderName: folderName
          };
          
          archivedTabs.push(archivedTab);
          
          // Add to folder
          folders[folderName].tabIds.push(archivedTab.id);
          
          // Update statistics
          const domain = extractDomain(tab.url);
          if (!tabStats[domain]) {
            tabStats[domain] = {
              count: 0,
              lastSaved: Date.now(),
              category: categories[tab.id] || 'Other'
            };
          }
          tabStats[domain].count++;
          tabStats[domain].lastSaved = Date.now();
          
          savedCount++;
        }
      });
      
      // Save to storage
      chrome.storage.local.set({ 
        archivedTabs: archivedTabs,
        folders: folders,
        tabStats: tabStats
      }, () => {
        // Send notification
        chrome.notifications.create({
          type: 'basic',
          iconUrl: 'icons/GyysEamX0AAUQ0w_48x48.png',
          title: 'TabTidy - Tabs Saved',
          message: `Saved ${savedCount} tabs to folder "${folderName}"`
        });
        
        // Close all tabs (optional - could be a setting)
        // tabs.forEach(tab => chrome.tabs.remove(tab.id));
      });
    });
  });
}

// NEW: Function to extract domain from URL
function extractDomain(url) {
  try {
    const domain = new URL(url).hostname;
    return domain.startsWith('www.') ? domain.substring(4) : domain;
  } catch (e) {
    return url;
  }
}

// NEW: Function to create a new folder
function createFolder(folderName) {
  chrome.storage.local.get('folders', (result) => {
    const folders = result.folders || {};
    
    // Check if folder already exists
    if (folders[folderName]) {
      return { success: false, error: 'Folder already exists' };
    }
    
    // Create new folder
    folders[folderName] = {
      id: Date.now().toString(),
      name: folderName,
      createdAt: Date.now(),
      tabIds: []
    };
    
    // Save to storage
    chrome.storage.local.set({ folders: folders }, () => {
      return { success: true, folderId: folders[folderName].id };
    });
  });
}

// NEW: Function to add a tab to a folder
function addTabToFolder(tabId, folderId) {
  chrome.storage.local.get(['archivedTabs', 'folders'], (result) => {
    const archivedTabs = result.archivedTabs || [];
    const folders = result.folders || {};
    
    // Find the tab
    const tabIndex = archivedTabs.findIndex(tab => tab.id === tabId);
    if (tabIndex === -1) {
      return { success: false, error: 'Tab not found' };
    }
    
    // Find the folder
    let folder = null;
    for (const name in folders) {
      if (folders[name].id === folderId) {
        folder = folders[name];
        break;
      }
    }
    
    if (!folder) {
      return { success: false, error: 'Folder not found' };
    }
    
    // Remove from previous folder if any
    if (archivedTabs[tabIndex].folderId) {
      for (const name in folders) {
        const prevFolder = folders[name];
        const index = prevFolder.tabIds.indexOf(tabId);
        if (index !== -1) {
          prevFolder.tabIds.splice(index, 1);
          break;
        }
      }
    }
    
    // Add to new folder
    archivedTabs[tabIndex].folderId = folderId;
    archivedTabs[tabIndex].folderName = folder.name;
    folder.tabIds.push(tabId);
    
    // Save to storage
    chrome.storage.local.set({ 
      archivedTabs: archivedTabs,
      folders: folders
    }, () => {
      return { success: true };
    });
  });
}

// NEW: Function to delete a folder
function deleteFolder(folderId) {
  chrome.storage.local.get(['archivedTabs', 'folders'], (result) => {
    const archivedTabs = result.archivedTabs || [];
    const folders = result.folders || {};
    
    // Find the folder
    let folderName = null;
    for (const name in folders) {
      if (folders[name].id === folderId) {
        folderName = name;
        break;
      }
    }
    
    if (!folderName) {
      return { success: false, error: 'Folder not found' };
    }
    
    // Remove folder reference from all tabs
    archivedTabs.forEach(tab => {
      if (tab.folderId === folderId) {
        tab.folderId = null;
        tab.folderName = null;
      }
    });
    
    // Delete the folder
    delete folders[folderName];
    
    // Save to storage
    chrome.storage.local.set({ 
      archivedTabs: archivedTabs,
      folders: folders
    }, () => {
      return { success: true };
    });
  });
}

// Listen for messages from popup or other parts of the extension
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  switch (request.action) {
    case 'categorizeAllTabs':
      categorizeAllTabs();
      sendResponse({ success: true });
      break;
      
    case 'archiveTab':
      archiveTab(request.tabId);
      sendResponse({ success: true });
      break;
      
    case 'restoreTab':
      restoreTab(request.archivedTab);
      sendResponse({ success: true });
      break;
      
    case 'updateSettings':
      updateSettings(request.settings);
      sendResponse({ success: true });
      break;
      
    case 'getStats':
      getExtensionStats().then(stats => sendResponse(stats));
      return true; // Indicates async response
      
    // NEW: Actions for folder management
    case 'saveAllTabs':
      saveAllTabs(request.folderName);
      sendResponse({ success: true });
      break;
      
    case 'createFolder':
      const createResult = createFolder(request.folderName);
      sendResponse(createResult);
      break;
      
    case 'addTabToFolder':
      const addResult = addTabToFolder(request.tabId, request.folderId);
      sendResponse(addResult);
      break;
      
    case 'deleteFolder':
      const deleteResult = deleteFolder(request.folderId);
      sendResponse(deleteResult);
      break;
      
    default:
      sendResponse({ success: false, error: 'Unknown action' });
  }
});

// Function to categorize all open tabs
async function categorizeAllTabs() {
  chrome.storage.local.get(['settings'], (result) => {
    chrome.tabs.query({}, (tabs) => {
      tabs.forEach(tab => {
        if (tab.url) {
          categorizeTab(tab.id, tab.url, result.settings);
        }
      });
    });
  });
}

// Function to archive a specific tab
function archiveTab(tabId) {
  chrome.tabs.get(tabId, (tab) => {
    if (chrome.runtime.lastError) {
      console.error('Error getting tab:', chrome.runtime.lastError);
      return;
    }
    
    chrome.storage.local.get(['settings', 'archivedTabs', 'tabCategories', 'folders', 'tabStats'], (result) => {
      const archivedTabs = result.archivedTabs || [];
      const categories = result.tabCategories || {};
      const folders = result.folders || {};
      const tabStats = result.tabStats || {};
      
      // Check if we've reached the archive limit for free users
      if (!result.settings.isPremium && archivedTabs.length >= 10) {
        return; // Skip archiving for free users with 10+ archived tabs
      }
      
      // Add to archive
      archivedTabs.push({
        id: tab.id,
        url: tab.url,
        title: tab.title,
        category: categories[tab.id] || 'Other',
        archivedAt: Date.now(),
        favIconUrl: tab.favIconUrl
      });
      
      // Update statistics
      const domain = extractDomain(tab.url);
      if (!tabStats[domain]) {
        tabStats[domain] = {
          count: 0,
          lastSaved: Date.now(),
          category: categories[tab.id] || 'Other'
        };
      }
      tabStats[domain].count++;
      tabStats[domain].lastSaved = Date.now();
      
      // Save archived tabs
      chrome.storage.local.set({ 
        archivedTabs: archivedTabs,
        tabStats: tabStats
      });
      
      // Close the tab
      chrome.tabs.remove(tabId);
      
      // Clean up category mapping
      delete categories[tabId];
      chrome.storage.local.set({ tabCategories: categories });
    });
  });
}

// Function to restore an archived tab
function restoreTab(archivedTab) {
  chrome.tabs.create({ url: archivedTab.url }, (tab) => {
    // Remove from archive
    chrome.storage.local.get('archivedTabs', (result) => {
      const archivedTabs = result.archivedTabs || [];
      const updatedArchive = archivedTabs.filter(t => t.id !== archivedTab.id);
      chrome.storage.local.set({ archivedTabs: updatedArchive });
      
      // Restore category if it exists
      chrome.storage.local.get('tabCategories', (result) => {
        const categories = result.tabCategories || {};
        categories[tab.id] = archivedTab.category;
        chrome.storage.local.set({ tabCategories: categories });
      });
    });
  });
}

// Function to update settings
function updateSettings(newSettings) {
  chrome.storage.local.get('settings', (result) => {
    const updatedSettings = { ...result.settings, ...newSettings };
    chrome.storage.local.set({ settings: updatedSettings });
    
    // Update alarms if reminder interval changed
    if (newSettings.reminderInterval !== undefined) {
      chrome.alarms.clear('tabReminder');
      chrome.alarms.create('tabReminder', {
        delayInMinutes: newSettings.reminderInterval,
        periodInMinutes: newSettings.reminderInterval
      });
    }
  });
}

// Function to get extension statistics
async function getExtensionStats() {
  return new Promise((resolve) => {
    chrome.tabs.query({}, (tabs) => {
      chrome.storage.local.get(['archivedTabs', 'tabCategories', 'settings', 'folders', 'tabStats'], (result) => {
        const categories = result.tabCategories || {};
        const archivedTabs = result.archivedTabs || [];
        const folders = result.folders || {};
        const tabStats = result.tabStats || {};
        
        // Count tabs by category
        const categoryCounts = {};
        Object.values(categories).forEach(category => {
          categoryCounts[category] = (categoryCounts[category] || 0) + 1;
        });
        
        // Get top saved websites
        const topWebsites = Object.entries(tabStats)
          .sort((a, b) => b[1].count - a[1].count)
          .slice(0, 10)
          .map(([domain, stats]) => ({ domain, ...stats }));
        
        // Calculate folder count
        const folderCount = Object.keys(folders).length;
        
        resolve({
          totalTabs: tabs.length,
          archivedTabsCount: archivedTabs.length,
          categoryCounts: categoryCounts,
          isPremium: result.settings.isPremium || false,
          topWebsites: topWebsites,
          folderCount: folderCount
        });
      });
    });
  });
}