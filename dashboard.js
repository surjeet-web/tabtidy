// Dashboard JavaScript for TabTidy extension
// This file handles the functionality of the saved tabs dashboard

document.addEventListener('DOMContentLoaded', () => {
  // Get DOM elements
  const closeBtn = document.getElementById('closeBtn');
  const searchInput = document.getElementById('searchInput');
  const dateFilter = document.getElementById('dateFilter');
  const categoryFilter = document.getElementById('categoryFilter');
  const folderFilter = document.getElementById('folderFilter');
  const cardViewBtn = document.getElementById('cardViewBtn');
  const tableViewBtn = document.getElementById('tableViewBtn');
  const cardViewContainer = document.getElementById('cardViewContainer');
  const tableViewContainer = document.getElementById('tableViewContainer');
  const tableBody = document.getElementById('tableBody');
  const emptyState = document.getElementById('emptyState');
  const archiveNowBtn = document.getElementById('archiveNowBtn');
  const toast = document.getElementById('toast');
  
  // Tab navigation
  const tabNavItems = document.querySelectorAll('.tab-nav-item');
  const tabContents = document.querySelectorAll('.tab-content');
  
  // Statistics elements
  const totalSavedTabs = document.getElementById('totalSavedTabs');
  const totalFolders = document.getElementById('totalFolders');
  const topCategory = document.getElementById('topCategory');
  const topWebsite = document.getElementById('topWebsite');
  const topWebsitesContainer = document.getElementById('topWebsitesContainer');
  const categoryChartContainer = document.getElementById('categoryChartContainer');
  const activityChartContainer = document.getElementById('activityChartContainer');
  
  // Folders elements
  const newFolderBtn = document.getElementById('newFolderBtn');
  const createFirstFolderBtn = document.getElementById('createFirstFolderBtn');
  const foldersContainer = document.getElementById('foldersContainer');
  const foldersEmptyState = document.getElementById('foldersEmptyState');
  
  // Modal elements
  const newFolderModal = document.getElementById('newFolderModal');
  const closeNewFolderModalBtn = document.getElementById('closeNewFolderModalBtn');
  const cancelNewFolderBtn = document.getElementById('cancelNewFolderBtn');
  const createFolderBtn = document.getElementById('createFolderBtn');
  const newFolderNameInput = document.getElementById('newFolderNameInput');
  
  const addToFolderModal = document.getElementById('addToFolderModal');
  const closeAddToFolderModalBtn = document.getElementById('closeAddToFolderModalBtn');
  const cancelAddToFolderBtn = document.getElementById('cancelAddToFolderBtn');
  const folderListForAdd = document.getElementById('folderListForAdd');
  
  // State variables
  let archivedTabs = [];
  let folders = {};
  let activeFilter = {
    date: 'all',
    category: 'all',
    folder: 'all'
  };
  let searchTerm = '';
  let isPremium = false;
  let currentView = 'card'; // 'card' or 'table'
  let selectedTabForFolder = null; // Tab selected for adding to folder

  // Initialize dashboard
  initDashboard();

  // Set up event listeners
  closeBtn.addEventListener('click', () => window.close());
  searchInput.addEventListener('input', handleSearch);
  dateFilter.addEventListener('change', handleFilterChange);
  categoryFilter.addEventListener('change', handleFilterChange);
  folderFilter.addEventListener('change', handleFilterChange);
  cardViewBtn.addEventListener('click', () => switchView('card'));
  tableViewBtn.addEventListener('click', () => switchView('table'));
  archiveNowBtn.addEventListener('click', archiveNow);
  
  // Tab navigation
  tabNavItems.forEach(item => {
    item.addEventListener('click', () => {
      const tabId = item.dataset.tab;
      switchTab(tabId);
    });
  });
  
  // Folders event listeners
  newFolderBtn.addEventListener('click', openNewFolderModal);
  createFirstFolderBtn.addEventListener('click', openNewFolderModal);
  closeNewFolderModalBtn.addEventListener('click', closeNewFolderModal);
  cancelNewFolderBtn.addEventListener('click', closeNewFolderModal);
  createFolderBtn.addEventListener('click', createFolder);
  
  // Add to folder modal
  closeAddToFolderModalBtn.addEventListener('click', closeAddToFolderModal);
  cancelAddToFolderBtn.addEventListener('click', closeAddToFolderModal);

  // Function to initialize dashboard
  function initDashboard() {
    // Load archived tabs and folders from storage
    chrome.storage.local.get(['archivedTabs', 'folders', 'settings'], (result) => {
      archivedTabs = result.archivedTabs || [];
      folders = result.folders || {};
      isPremium = result.settings?.isPremium || false;
      
      // Update UI based on premium status
      updateUIForPremiumStatus();
      
      // Update folder filter options
      updateFolderFilter();
      
      // Load initial tab content
      loadTabContent('tabs');
    });
  }

  // Function to switch between tabs
  function switchTab(tabId) {
    // Update navigation
    tabNavItems.forEach(item => {
      item.classList.remove('active');
      if (item.dataset.tab === tabId) {
        item.classList.add('active');
      }
    });
    
    // Update content
    tabContents.forEach(content => {
      content.classList.remove('active');
      if (content.id === `${tabId}-tab`) {
        content.classList.add('active');
      }
    });
    
    // Load tab content
    loadTabContent(tabId);
  }

  // Function to load tab content
  function loadTabContent(tabId) {
    switch (tabId) {
      case 'tabs':
        loadSavedTabs();
        break;
      case 'statistics':
        loadStatistics();
        break;
      case 'folders':
        loadFolders();
        break;
    }
  }

  // Function to load saved tabs
  function loadSavedTabs() {
    // Update stats
    updateStats();
    
    // Filter and display tabs
    filterAndDisplayTabs();
  }

  // Function to load statistics
  function loadStatistics() {
    chrome.storage.local.get(['archivedTabs', 'folders', 'tabStats', 'tabCategories'], (result) => {
      const archivedTabs = result.archivedTabs || [];
      const folders = result.folders || {};
      const tabStats = result.tabStats || {};
      const tabCategories = result.tabCategories || {};
      
      // Update overview stats
      totalSavedTabs.textContent = archivedTabs.length;
      totalFolders.textContent = Object.keys(folders).length;
      
      // Calculate top category
      const categoryCounts = {};
      archivedTabs.forEach(tab => {
        const category = tab.category || 'Other';
        categoryCounts[category] = (categoryCounts[category] || 0) + 1;
      });
      
      const topCat = Object.entries(categoryCounts)
        .sort((a, b) => b[1] - a[1])[0];
      
      topCategory.textContent = topCat ? topCat[0] : '-';
      
      // Calculate top website
      const topSites = Object.entries(tabStats)
        .sort((a, b) => b[1].count - a[1].count)[0];
      
      topWebsite.textContent = topSites ? topSites[0] : '-';
      
      // Load top websites
      loadTopWebsites(tabStats);
      
      // Load category distribution chart
      loadCategoryChart(categoryCounts);
      
      // Load activity chart
      loadActivityChart(archivedTabs);
    });
  }

  // Function to load top websites
  function loadTopWebsites(tabStats) {
    topWebsitesContainer.innerHTML = '';
    
    const topSites = Object.entries(tabStats)
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 10);
    
    if (topSites.length === 0) {
      topWebsitesContainer.innerHTML = '<p>No website statistics available yet.</p>';
      return;
    }
    
    topSites.forEach(([domain, stats]) => {
      const siteItem = document.createElement('div');
      siteItem.className = 'top-website-item';
      
      const siteDomain = document.createElement('div');
      siteDomain.className = 'site-domain';
      siteDomain.textContent = domain;
      
      const siteStats = document.createElement('div');
      siteStats.className = 'site-stats';
      siteStats.textContent = `${stats.count} saves`;
      
      const siteCategory = document.createElement('div');
      siteCategory.className = 'site-category';
      siteCategory.textContent = `Category: ${stats.category}`;
      
      siteItem.appendChild(siteDomain);
      siteItem.appendChild(siteStats);
      siteItem.appendChild(siteCategory);
      
      topWebsitesContainer.appendChild(siteItem);
    });
  }

  // Function to load category distribution chart
  function loadCategoryChart(categoryCounts) {
    categoryChartContainer.innerHTML = '';
    
    const categories = Object.entries(categoryCounts);
    if (categories.length === 0) {
      categoryChartContainer.innerHTML = '<p>No category data available.</p>';
      return;
    }
    
    // Create a simple bar chart using divs
    const chartContainer = document.createElement('div');
    chartContainer.className = 'bar-chart';
    
    const maxCount = Math.max(...Object.values(categoryCounts));
    
    categories.forEach(([category, count]) => {
      const barItem = document.createElement('div');
      barItem.className = 'bar-item';
      
      const barLabel = document.createElement('div');
      barLabel.className = 'bar-label';
      barLabel.textContent = category;
      
      const barContainer = document.createElement('div');
      barContainer.className = 'bar-container';
      
      const bar = document.createElement('div');
      bar.className = 'bar';
      bar.style.width = `${(count / maxCount) * 100}%`;
      bar.textContent = count;
      
      barContainer.appendChild(bar);
      barItem.appendChild(barLabel);
      barItem.appendChild(barContainer);
      
      chartContainer.appendChild(barItem);
    });
    
    categoryChartContainer.appendChild(chartContainer);
  }

  // Function to load activity chart
  function loadActivityChart(archivedTabs) {
    activityChartContainer.innerHTML = '';
    
    if (archivedTabs.length === 0) {
      activityChartContainer.innerHTML = '<p>No activity data available.</p>';
      return;
    }
    
    // Group tabs by date
    const activityByDate = {};
    
    archivedTabs.forEach(tab => {
      const date = new Date(tab.archivedAt).toLocaleDateString();
      if (!activityByDate[date]) {
        activityByDate[date] = 0;
      }
      activityByDate[date]++;
    });
    
    // Sort by date (last 14 days)
    const dates = [];
    const today = new Date();
    
    for (let i = 13; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toLocaleDateString();
      dates.push(dateStr);
    }
    
    // Create chart
    const chartContainer = document.createElement('div');
    chartContainer.className = 'activity-chart';
    
    const maxCount = Math.max(...Object.values(activityByDate), 1);
    
    dates.forEach(date => {
      const count = activityByDate[date] || 0;
      
      const dayItem = document.createElement('div');
      dayItem.className = 'day-item';
      
      const dayBar = document.createElement('div');
      dayBar.className = 'day-bar';
      dayBar.style.height = `${(count / maxCount) * 100}px`;
      
      const dayLabel = document.createElement('div');
      dayLabel.className = 'day-label';
      dayLabel.textContent = new Date(date).toLocaleDateString(undefined, { weekday: 'short' });
      
      const dayCount = document.createElement('div');
      dayCount.className = 'day-count';
      dayCount.textContent = count;
      
      dayItem.appendChild(dayBar);
      dayItem.appendChild(dayLabel);
      dayItem.appendChild(dayCount);
      
      chartContainer.appendChild(dayItem);
    });
    
    activityChartContainer.appendChild(chartContainer);
  }

  // Function to load folders
  function loadFolders() {
    foldersContainer.innerHTML = '';
    
    const folderNames = Object.keys(folders);
    
    if (folderNames.length === 0) {
      foldersContainer.style.display = 'none';
      foldersEmptyState.style.display = 'block';
      return;
    }
    
    foldersContainer.style.display = 'grid';
    foldersEmptyState.style.display = 'none';
    
    folderNames.forEach(folderName => {
      const folder = folders[folderName];
      const folderCard = createFolderCard(folder, folderName);
      foldersContainer.appendChild(folderCard);
    });
  }

  // Function to create a folder card
  function createFolderCard(folder, folderName) {
    const folderCard = document.createElement('div');
    folderCard.className = 'folder-card';
    
    const folderHeader = document.createElement('div');
    folderHeader.className = 'folder-header';
    
    const folderIcon = document.createElement('i');
    folderIcon.className = 'material-icons';
    folderIcon.textContent = 'folder';
    
    const folderTitle = document.createElement('div');
    folderTitle.className = 'folder-title';
    folderTitle.textContent = folderName;
    
    const folderActions = document.createElement('div');
    folderActions.className = 'folder-actions';
    
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'btn-icon delete';
    deleteBtn.innerHTML = '<i class="material-icons">delete</i>';
    deleteBtn.title = 'Delete Folder';
    deleteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      deleteFolder(folder.id);
    });
    
    folderActions.appendChild(deleteBtn);
    folderHeader.appendChild(folderIcon);
    folderHeader.appendChild(folderTitle);
    folderHeader.appendChild(folderActions);
    
    const folderBody = document.createElement('div');
    folderBody.className = 'folder-body';
    
    const tabCount = document.createElement('div');
    tabCount.className = 'folder-tab-count';
    tabCount.textContent = `${folder.tabIds.length} tabs`;
    
    const folderDate = document.createElement('div');
    folderDate.className = 'folder-date';
    folderDate.textContent = `Created: ${new Date(folder.createdAt).toLocaleDateString()}`;
    
    folderBody.appendChild(tabCount);
    folderBody.appendChild(folderDate);
    
    folderCard.appendChild(folderHeader);
    folderCard.appendChild(folderBody);
    
    // Add click event to view folder contents
    folderCard.addEventListener('click', () => {
      viewFolderContents(folder.id);
    });
    
    return folderCard;
  }

  // Function to view folder contents
  function viewFolderContents(folderId) {
    // Switch to tabs tab
    switchTab('tabs');
    
    // Set folder filter
    folderFilter.value = folderId;
    activeFilter.folder = folderId;
    
    // Filter and display tabs
    filterAndDisplayTabs();
  }

  // Function to open new folder modal
  function openNewFolderModal() {
    newFolderModal.classList.add('active');
    newFolderNameInput.value = '';
    newFolderNameInput.focus();
  }

  // Function to close new folder modal
  function closeNewFolderModal() {
    newFolderModal.classList.remove('active');
  }

  // Function to create a new folder
  function createFolder() {
    const folderName = newFolderNameInput.value.trim();
    
    if (!folderName) {
      showToast('Please enter a folder name');
      return;
    }
    
    // Send message to background script
    chrome.runtime.sendMessage({ 
      action: 'createFolder', 
      folderName: folderName 
    }, (response) => {
      if (response && response.success) {
        // Close modal
        closeNewFolderModal();
        
        // Reload folders
        chrome.storage.local.get('folders', (result) => {
          folders = result.folders || {};
          updateFolderFilter();
          loadFolders();
        });
        
        showToast(`Folder "${folderName}" created successfully!`);
      } else {
        showToast(response.error || 'Failed to create folder');
      }
    });
  }

  // Function to delete a folder
  function deleteFolder(folderId) {
    if (confirm('Are you sure you want to delete this folder? Tabs in this folder will not be deleted.')) {
      // Send message to background script
      chrome.runtime.sendMessage({ 
        action: 'deleteFolder', 
        folderId: folderId 
      }, (response) => {
        if (response && response.success) {
          // Reload folders
          chrome.storage.local.get('folders', (result) => {
            folders = result.folders || {};
            updateFolderFilter();
            loadFolders();
          });
          
          showToast('Folder deleted successfully');
        } else {
          showToast(response.error || 'Failed to delete folder');
        }
      });
    }
  }

  // Function to update folder filter options
  function updateFolderFilter() {
    // Clear existing options except "All Folders"
    while (folderFilter.children.length > 1) {
      folderFilter.removeChild(folderFilter.lastChild);
    }
    
    // Add folder options
    Object.keys(folders).forEach(folderName => {
      const option = document.createElement('option');
      option.value = folders[folderName].id;
      option.textContent = folderName;
      folderFilter.appendChild(option);
    });
  }

  // Function to update UI based on premium status
  function updateUIForPremiumStatus() {
    if (!isPremium && archivedTabs.length >= 10) {
      document.getElementById('premiumBanner').style.display = 'flex';
    } else {
      document.getElementById('premiumBanner').style.display = 'none';
    }
  }

  // Function to update statistics
  function updateStats() {
    // Total archived
    document.getElementById('totalArchived').textContent = archivedTabs.length;
    
    // Calculate time periods
    const now = Date.now();
    const oneWeekAgo = now - (7 * 24 * 60 * 60 * 1000);
    const oneMonthAgo = now - (30 * 24 * 60 * 60 * 1000);
    
    // Count tabs archived this week
    const thisWeekCount = archivedTabs.filter(tab => 
      tab.archivedAt >= oneWeekAgo
    ).length;
    document.getElementById('thisWeek').textContent = thisWeekCount;
    
    // Count tabs archived this month
    const thisMonthCount = archivedTabs.filter(tab => 
      tab.archivedAt >= oneMonthAgo
    ).length;
    document.getElementById('thisMonth').textContent = thisMonthCount;
  }

  // Function to handle filter changes
  function handleFilterChange() {
    activeFilter.date = dateFilter.value;
    activeFilter.category = categoryFilter.value;
    activeFilter.folder = folderFilter.value;
    
    filterAndDisplayTabs();
  }

  // Function to handle search
  function handleSearch() {
    searchTerm = searchInput.value.trim();
    filterAndDisplayTabs();
  }

  // Function to switch between card and table view
  function switchView(view) {
    currentView = view;
    
    if (view === 'card') {
      cardViewBtn.classList.add('active');
      tableViewBtn.classList.remove('active');
      cardViewContainer.style.display = 'grid';
      tableViewContainer.style.display = 'none';
    } else {
      tableViewBtn.classList.add('active');
      cardViewBtn.classList.remove('active');
      cardViewContainer.style.display = 'none';
      tableViewContainer.style.display = 'block';
    }
    
    filterAndDisplayTabs();
  }

  // Function to filter and display tabs
  function filterAndDisplayTabs() {
    // Filter tabs based on active filters and search term
    let filteredTabs = archivedTabs;
    
    // Apply date filter
    if (activeFilter.date !== 'all') {
      const now = Date.now();
      let startDate;
      
      switch (activeFilter.date) {
        case 'today':
          startDate = new Date();
          startDate.setHours(0, 0, 0, 0);
          break;
        case 'yesterday':
          startDate = new Date();
          startDate.setDate(startDate.getDate() - 1);
          startDate.setHours(0, 0, 0, 0);
          
          const endDate = new Date(startDate);
          endDate.setHours(23, 59, 59, 999);
          
          filteredTabs = filteredTabs.filter(tab => 
            tab.archivedAt >= startDate.getTime() && tab.archivedAt <= endDate.getTime()
          );
          break;
        case 'last7days':
          startDate = now - (7 * 24 * 60 * 60 * 1000);
          filteredTabs = filteredTabs.filter(tab => tab.archivedAt >= startDate);
          break;
        case 'last30days':
          startDate = now - (30 * 24 * 60 * 60 * 1000);
          filteredTabs = filteredTabs.filter(tab => tab.archivedAt >= startDate);
          break;
      }
      
      if (activeFilter.date === 'today') {
        filteredTabs = filteredTabs.filter(tab => tab.archivedAt >= startDate.getTime());
      }
    }
    
    // Apply category filter
    if (activeFilter.category !== 'all') {
      filteredTabs = filteredTabs.filter(tab => 
        tab.category === activeFilter.category
      );
    }
    
    // Apply folder filter
    if (activeFilter.folder !== 'all') {
      filteredTabs = filteredTabs.filter(tab => 
        tab.folderId === activeFilter.folder
      );
    }
    
    // Apply search filter
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      filteredTabs = filteredTabs.filter(tab => 
        tab.title.toLowerCase().includes(searchLower) ||
        tab.url.toLowerCase().includes(searchLower) ||
        tab.category.toLowerCase().includes(searchLower) ||
        (tab.folderName && tab.folderName.toLowerCase().includes(searchLower))
      );
    }
    
    // Sort tabs by archived date (newest first)
    filteredTabs.sort((a, b) => b.archivedAt - a.archivedAt);
    
    // Display tabs based on current view
    if (currentView === 'card') {
      displayTabsAsCards(filteredTabs);
    } else {
      displayTabsAsTable(filteredTabs);
    }
  }

  // Function to display tabs as cards
  function displayTabsAsCards(tabs) {
    // Clear container
    cardViewContainer.innerHTML = '';
    
    // Show empty state if no tabs
    if (tabs.length === 0) {
      cardViewContainer.style.display = 'none';
      emptyState.style.display = 'block';
      return;
    }
    
    // Hide empty state
    cardViewContainer.style.display = 'grid';
    emptyState.style.display = 'none';
    
    // Create tab cards
    tabs.forEach(tab => {
      const tabCard = createTabCard(tab);
      cardViewContainer.appendChild(tabCard);
    });
  }

  // Function to display tabs as table
  function displayTabsAsTable(tabs) {
    // Clear table body
    tableBody.innerHTML = '';
    
    // Show empty state if no tabs
    if (tabs.length === 0) {
      tableViewContainer.style.display = 'none';
      emptyState.style.display = 'block';
      return;
    }
    
    // Hide empty state
    tableViewContainer.style.display = 'block';
    emptyState.style.display = 'none';
    
    // Create table rows
    tabs.forEach(tab => {
      const tableRow = createTableRow(tab);
      tableBody.appendChild(tableRow);
    });
  }

  // Function to create a tab card
  function createTabCard(tab) {
    const tabCard = document.createElement('div');
    tabCard.className = 'tab-card';
    
    // Format date
    const archivedDate = new Date(tab.archivedAt);
    const formattedDate = formatDate(archivedDate);
    
    // Create tab icon
    const tabIcon = document.createElement('img');
    tabIcon.className = 'tab-icon';
    tabIcon.src = tab.favIconUrl || 'icons/GyysEamX0AAUQ0w_32x32.png';
    tabIcon.alt = 'Tab icon';
    
    // Create tab title
    const tabTitle = document.createElement('div');
    tabTitle.className = 'tab-title';
    tabTitle.textContent = tab.title || 'Untitled';
    tabTitle.title = tab.title || 'Untitled';
    
    // Create tab category
    const tabCategory = document.createElement('div');
    tabCategory.className = 'tab-category';
    tabCategory.textContent = tab.category;
    
    // Create tab URL
    const tabUrl = document.createElement('div');
    tabUrl.className = 'tab-url';
    tabUrl.textContent = tab.url;
    tabUrl.title = tab.url;
    
    // Create tab folder
    const tabFolder = document.createElement('div');
    tabFolder.className = 'tab-folder';
    tabFolder.textContent = tab.folderName || 'No Folder';
    
    // Create tab date
    const tabDate = document.createElement('div');
    tabDate.className = 'tab-date';
    tabDate.textContent = formattedDate;
    
    // Create actions container
    const tabActions = document.createElement('div');
    tabActions.className = 'tab-actions';
    
    // Create restore button
    const restoreBtn = document.createElement('button');
    restoreBtn.className = 'action-btn';
    restoreBtn.innerHTML = '<i class="material-icons">open_in_new</i>';
    restoreBtn.title = 'Restore tab';
    restoreBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      restoreTab(tab);
    });
    
    // Create add to folder button
    const addToFolderBtn = document.createElement('button');
    addToFolderBtn.className = 'action-btn';
    addToFolderBtn.innerHTML = '<i class="material-icons">folder_open</i>';
    addToFolderBtn.title = 'Add to folder';
    addToFolderBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openAddToFolderModal(tab);
    });
    
    // Create delete button
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'action-btn delete';
    deleteBtn.innerHTML = '<i class="material-icons">delete</i>';
    deleteBtn.title = 'Delete from archive';
    deleteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      deleteTab(tab);
    });
    
    // Assemble tab card
    const tabHeader = document.createElement('div');
    tabHeader.className = 'tab-header';
    tabHeader.appendChild(tabIcon);
    tabHeader.appendChild(tabTitle);
    tabHeader.appendChild(tabCategory);
    
    const tabMeta = document.createElement('div');
    tabMeta.className = 'tab-meta';
    tabMeta.appendChild(tabFolder);
    tabMeta.appendChild(tabDate);
    
    tabActions.appendChild(restoreBtn);
    tabActions.appendChild(addToFolderBtn);
    tabActions.appendChild(deleteBtn);
    
    tabCard.appendChild(tabHeader);
    tabCard.appendChild(tabUrl);
    tabCard.appendChild(tabMeta);
    tabCard.appendChild(tabActions);
    
    // Add click event to restore tab
    tabCard.addEventListener('click', () => restoreTab(tab));
    
    return tabCard;
  }

  // Function to create a table row
  function createTableRow(tab) {
    const tableRow = document.createElement('tr');
    
    // Format date
    const archivedDate = new Date(tab.archivedAt);
    const formattedDate = formatDate(archivedDate);
    
    // Create title cell
    const titleCell = document.createElement('td');
    titleCell.className = 'table-cell';
    titleCell.textContent = tab.title || 'Untitled';
    titleCell.title = tab.title || 'Untitled';
    
    // Create URL cell
    const urlCell = document.createElement('td');
    urlCell.className = 'table-cell';
    urlCell.textContent = tab.url;
    urlCell.title = tab.url;
    
    // Create category cell
    const categoryCell = document.createElement('td');
    categoryCell.className = 'table-cell';
    categoryCell.textContent = tab.category;
    
    // Create folder cell
    const folderCell = document.createElement('td');
    folderCell.className = 'table-cell';
    folderCell.textContent = tab.folderName || 'No Folder';
    
    // Create date cell
    const dateCell = document.createElement('td');
    dateCell.className = 'table-cell';
    dateCell.textContent = formattedDate;
    
    // Create actions cell
    const actionsCell = document.createElement('td');
    actionsCell.className = 'table-cell actions-cell';
    
    // Create action buttons
    const restoreBtn = document.createElement('button');
    restoreBtn.className = 'btn-icon';
    restoreBtn.innerHTML = '<i class="material-icons">open_in_new</i>';
    restoreBtn.title = 'Restore tab';
    restoreBtn.addEventListener('click', () => restoreTab(tab));
    
    const addToFolderBtn = document.createElement('button');
    addToFolderBtn.className = 'btn-icon';
    addToFolderBtn.innerHTML = '<i class="material-icons">folder_open</i>';
    addToFolderBtn.title = 'Add to folder';
    addToFolderBtn.addEventListener('click', () => openAddToFolderModal(tab));
    
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'btn-icon delete';
    deleteBtn.innerHTML = '<i class="material-icons">delete</i>';
    deleteBtn.title = 'Delete from archive';
    deleteBtn.addEventListener('click', () => deleteTab(tab));
    
    actionsCell.appendChild(restoreBtn);
    actionsCell.appendChild(addToFolderBtn);
    actionsCell.appendChild(deleteBtn);
    
    // Assemble table row
    tableRow.appendChild(titleCell);
    tableRow.appendChild(urlCell);
    tableRow.appendChild(categoryCell);
    tableRow.appendChild(folderCell);
    tableRow.appendChild(dateCell);
    tableRow.appendChild(actionsCell);
    
    return tableRow;
  }

  // Function to format date
  function formatDate(date) {
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      return 'Today';
    } else if (diffDays === 1) {
      return 'Yesterday';
    } else if (diffDays < 7) {
      return `${diffDays} days ago`;
    } else if (diffDays < 30) {
      const weeks = Math.floor(diffDays / 7);
      return `${weeks} week${weeks > 1 ? 's' : ''} ago`;
    } else if (diffDays < 365) {
      const months = Math.floor(diffDays / 30);
      return `${months} month${months > 1 ? 's' : ''} ago`;
    } else {
      const years = Math.floor(diffDays / 365);
      return `${years} year${years > 1 ? 's' : ''} ago`;
    }
  }

  // Function to restore a tab
  function restoreTab(tab) {
    // Send message to background script to restore tab
    chrome.runtime.sendMessage({ 
      action: 'restoreTab', 
      archivedTab: tab 
    }, (response) => {
      if (response && response.success) {
        // Remove tab from archived list
        archivedTabs = archivedTabs.filter(t => t.id !== tab.id);
        
        // Update storage
        chrome.storage.local.set({ archivedTabs: archivedTabs });
        
        // Update UI
        updateStats();
        filterAndDisplayTabs();
        updateUIForPremiumStatus();
        
        // Show toast
        showToast('Tab restored successfully!');
      } else {
        showToast('Failed to restore tab. Please try again.');
      }
    });
  }

  // Function to delete a tab from archive
  function deleteTab(tab) {
    // Remove tab from archived list
    archivedTabs = archivedTabs.filter(t => t.id !== tab.id);
    
    // Update storage
    chrome.storage.local.set({ archivedTabs: archivedTabs });
    
    // Update UI
    updateStats();
    filterAndDisplayTabs();
    updateUIForPremiumStatus();
    
    // Show toast
    showToast('Tab removed from archive.');
  }

  // Function to open add to folder modal
  function openAddToFolderModal(tab) {
    selectedTabForFolder = tab;
    
    // Clear folder list
    folderListForAdd.innerHTML = '';
    
    // Add folders to list
    Object.keys(folders).forEach(folderName => {
      const folder = folders[folderName];
      
      const folderItem = document.createElement('div');
      folderItem.className = 'folder-item';
      folderItem.textContent = folderName;
      
      // Add click event
      folderItem.addEventListener('click', () => {
        addTabToFolder(tab.id, folder.id);
        closeAddToFolderModal();
      });
      
      folderListForAdd.appendChild(folderItem);
    });
    
    // Show modal
    addToFolderModal.classList.add('active');
  }

  // Function to close add to folder modal
  function closeAddToFolderModal() {
    addToFolderModal.classList.remove('active');
    selectedTabForFolder = null;
  }

  // Function to add a tab to a folder
  function addTabToFolder(tabId, folderId) {
    // Send message to background script
    chrome.runtime.sendMessage({ 
      action: 'addTabToFolder', 
      tabId: tabId,
      folderId: folderId
    }, (response) => {
      if (response && response.success) {
        // Reload data
        chrome.storage.local.get(['archivedTabs', 'folders'], (result) => {
          archivedTabs = result.archivedTabs || [];
          folders = result.folders || {};
          
          // Update UI
          filterAndDisplayTabs();
          
          // Show toast
          showToast('Tab added to folder successfully!');
        });
      } else {
        showToast(response.error || 'Failed to add tab to folder');
      }
    });
  }

  // Function to archive now (redirect to popup)
  function archiveNow() {
    // Close dashboard and open extension popup
    window.close();
    chrome.action.openPopup();
  }

  // Function to show toast notification
  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    
    // Hide toast after 3 seconds
    setTimeout(() => {
      toast.classList.remove('show');
    }, 3000);
  }
});