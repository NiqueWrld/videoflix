// Header Component - Netflix Style (Responsive)
class Header {
  constructor(container, options = {}) {
    this.container = container;
    this.title = options.title || 'VIDEOFLIX';
    this.tabs = options.tabs || [
      { id: 'movies', label: 'Movies', active: true },
      { id: 'tvshows', label: 'TV Shows', active: false }
    ];
    this.onTabChange = options.onTabChange || (() => {});
    this.onSearch = options.onSearch || (() => {});
    this.mobileMenuOpen = false;
    this.searchOpen = false;
    this.render();
    this.setupScrollEffect();
  }

  render() {
    this.container.innerHTML = `
      <header id="main-header" class="fixed top-0 left-0 right-0 z-40 transition-all duration-300 bg-gradient-to-b from-black/80 to-transparent">
        <div class="flex items-center justify-between px-4 md:px-12 py-3 md:py-4">
          <!-- Logo -->
          <div class="text-red-600 font-bold text-xl sm:text-2xl md:text-3xl tracking-wider cursor-pointer flex items-center gap-2" id="header-logo">
            <i class="fa-solid fa-clapperboard"></i>
            <span class="hidden xs:inline">${this.title}</span>
          </div>
          
          <!-- Desktop Navigation -->
          <nav class="hidden md:flex items-center gap-6 flex-1 ml-8">
            ${this.tabs.map(tab => `
              <button 
                data-tab="${tab.id}" 
                class="header-tab px-3 py-1 text-base transition-colors duration-200 ${tab.active ? 'text-white font-semibold' : 'text-gray-300 hover:text-gray-100'}"
              >
                ${tab.label}
              </button>
            `).join('')}
          </nav>
          
          <!-- Right side -->
          <div class="flex items-center gap-2 sm:gap-4">
            <!-- Search -->
            <div class="flex items-center">
              <div id="search-container" class="flex items-center bg-transparent transition-all duration-300 overflow-hidden" style="width: 0;">
                <input 
                  type="text" 
                  id="search-input" 
                  placeholder="Search titles..." 
                  class="bg-black/80 border border-gray-600 text-white text-sm px-3 py-1.5 w-40 sm:w-56 focus:outline-none focus:border-white rounded-l"
                />
                <button id="search-clear" class="bg-black/80 border border-l-0 border-gray-600 text-gray-400 hover:text-white px-2 py-1.5 text-sm rounded-r hidden">
                  <i class="fa-solid fa-xmark"></i>
                </button>
              </div>
              <button id="search-toggle" class="text-white hover:text-gray-300 transition-colors text-base sm:text-lg ml-1">
                <i class="fa-solid fa-magnifying-glass"></i>
              </button>
            </div>
            <button class="text-white hover:text-gray-300 transition-colors text-base sm:text-lg hidden sm:block">
              <i class="fa-solid fa-bell"></i>
            </button>
            <div class="w-7 h-7 sm:w-8 sm:h-8 rounded bg-red-600 flex items-center justify-center text-white cursor-pointer text-sm">
              <i class="fa-solid fa-user"></i>
            </div>
            <!-- Mobile Menu Button -->
            <button id="mobile-menu-btn" class="md:hidden text-white text-xl ml-2 p-1">
              <i class="fa-solid fa-bars"></i>
            </button>
          </div>
        </div>
        
        <!-- Mobile Navigation Menu -->
        <div id="mobile-menu" class="md:hidden hidden bg-black/95 border-t border-gray-800">
          <nav class="flex flex-col py-2">
            ${this.tabs.map(tab => `
              <button 
                data-tab="${tab.id}" 
                class="mobile-tab w-full text-left px-6 py-3 text-base transition-colors duration-200 ${tab.active ? 'text-white font-semibold bg-red-600/20' : 'text-gray-300 hover:text-white hover:bg-white/5'}"
              >
                <i class="fa-solid ${tab.id === 'movies' ? 'fa-film' : 'fa-tv'} mr-3"></i>
                ${tab.label}
              </button>
            `).join('')}
            <div class="border-t border-gray-800 mt-2 pt-2 px-4 py-3">
              <div class="flex items-center bg-black/60 border border-gray-700 rounded">
                <i class="fa-solid fa-magnifying-glass text-gray-400 px-3"></i>
                <input 
                  type="text" 
                  id="mobile-search-input" 
                  placeholder="Search titles..." 
                  class="bg-transparent text-white text-sm py-2 flex-1 focus:outline-none"
                />
              </div>
            </div>
            <div class="border-t border-gray-800">
              <button class="w-full text-left px-6 py-3 text-gray-300 hover:text-white hover:bg-white/5">
                <i class="fa-solid fa-bell mr-3"></i>
                Notifications
              </button>
            </div>
          </nav>
        </div>
      </header>
      <!-- Spacer for fixed header -->
      <div class="h-14 md:h-16"></div>
    `;
    this.attachEvents();
  }

  attachEvents() {
    // Desktop tabs
    const buttons = this.container.querySelectorAll('.header-tab');
    buttons.forEach(btn => {
      btn.addEventListener('click', () => {
        const tabId = btn.dataset.tab;
        this.setActiveTab(tabId);
        this.onTabChange(tabId);
      });
    });

    // Mobile tabs
    const mobileButtons = this.container.querySelectorAll('.mobile-tab');
    mobileButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const tabId = btn.dataset.tab;
        this.setActiveTab(tabId);
        this.onTabChange(tabId);
        this.toggleMobileMenu(false);
      });
    });

    // Logo click goes to movies
    const logo = this.container.querySelector('#header-logo');
    if (logo) {
      logo.addEventListener('click', () => {
        this.setActiveTab('movies');
        this.onTabChange('movies');
        this.toggleMobileMenu(false);
      });
    }

    // Mobile menu toggle
    const menuBtn = this.container.querySelector('#mobile-menu-btn');
    if (menuBtn) {
      menuBtn.addEventListener('click', () => {
        this.toggleMobileMenu();
      });
    }

    // Search functionality
    this.setupSearch();
  }

  setupSearch() {
    const searchToggle = this.container.querySelector('#search-toggle');
    const searchContainer = this.container.querySelector('#search-container');
    const searchInput = this.container.querySelector('#search-input');
    const searchClear = this.container.querySelector('#search-clear');
    const mobileSearchInput = this.container.querySelector('#mobile-search-input');

    let debounceTimer;
    const handleSearch = (value) => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        this.onSearch(value.trim());
      }, 300);
    };

    // Desktop search toggle
    if (searchToggle && searchContainer && searchInput) {
      searchToggle.addEventListener('click', () => {
        this.searchOpen = !this.searchOpen;
        if (this.searchOpen) {
          searchContainer.style.width = 'auto';
          searchInput.focus();
          searchToggle.innerHTML = '<i class="fa-solid fa-xmark"></i>';
        } else {
          searchContainer.style.width = '0';
          searchInput.value = '';
          searchToggle.innerHTML = '<i class="fa-solid fa-magnifying-glass"></i>';
          this.onSearch('');
        }
      });

      searchInput.addEventListener('input', (e) => {
        const hasValue = e.target.value.length > 0;
        searchClear.classList.toggle('hidden', !hasValue);
        handleSearch(e.target.value);
      });

      searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          searchToggle.click();
        }
      });

      searchClear.addEventListener('click', () => {
        searchInput.value = '';
        searchClear.classList.add('hidden');
        searchInput.focus();
        this.onSearch('');
      });
    }

    // Mobile search
    if (mobileSearchInput) {
      mobileSearchInput.addEventListener('input', (e) => {
        handleSearch(e.target.value);
        // Sync with desktop
        if (searchInput) searchInput.value = e.target.value;
      });
    }
  }

  clearSearch() {
    const searchInput = this.container.querySelector('#search-input');
    const mobileSearchInput = this.container.querySelector('#mobile-search-input');
    const searchClear = this.container.querySelector('#search-clear');
    if (searchInput) searchInput.value = '';
    if (mobileSearchInput) mobileSearchInput.value = '';
    if (searchClear) searchClear.classList.add('hidden');
  }

  toggleMobileMenu(force) {
    const menu = document.getElementById('mobile-menu');
    const btn = document.getElementById('mobile-menu-btn');
    if (!menu || !btn) return;

    this.mobileMenuOpen = force !== undefined ? force : !this.mobileMenuOpen;
    
    if (this.mobileMenuOpen) {
      menu.classList.remove('hidden');
      btn.innerHTML = '<i class="fa-solid fa-xmark"></i>';
    } else {
      menu.classList.add('hidden');
      btn.innerHTML = '<i class="fa-solid fa-bars"></i>';
    }
  }

  setupScrollEffect() {
    window.addEventListener('scroll', () => {
      const header = document.getElementById('main-header');
      if (header) {
        if (window.scrollY > 50) {
          header.classList.remove('bg-gradient-to-b', 'from-black/80', 'to-transparent');
          header.classList.add('bg-black/95', 'shadow-lg');
        } else {
          header.classList.add('bg-gradient-to-b', 'from-black/80', 'to-transparent');
          header.classList.remove('bg-black/95', 'shadow-lg');
        }
      }
    });
  }

  setActiveTab(tabId) {
    this.tabs = this.tabs.map(tab => ({
      ...tab,
      active: tab.id === tabId
    }));
    
    // Update desktop tabs
    const buttons = this.container.querySelectorAll('.header-tab');
    buttons.forEach(btn => {
      if (btn.dataset.tab === tabId) {
        btn.classList.remove('text-gray-300', 'hover:text-gray-100');
        btn.classList.add('text-white', 'font-semibold');
      } else {
        btn.classList.remove('text-white', 'font-semibold');
        btn.classList.add('text-gray-300', 'hover:text-gray-100');
      }
    });

    // Update mobile tabs
    const mobileButtons = this.container.querySelectorAll('.mobile-tab');
    mobileButtons.forEach(btn => {
      if (btn.dataset.tab === tabId) {
        btn.classList.remove('text-gray-300');
        btn.classList.add('text-white', 'font-semibold', 'bg-red-600/20');
      } else {
        btn.classList.remove('text-white', 'font-semibold', 'bg-red-600/20');
        btn.classList.add('text-gray-300');
      }
    });
  }

  getActiveTab() {
    const active = this.tabs.find(tab => tab.active);
    return active ? active.id : null;
  }
}

// Export for use
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Header;
}
