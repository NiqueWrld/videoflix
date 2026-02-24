// Player Component - Video Player Modal
class Player {
  constructor(container, options = {}) {
    this.container = container;
    this.onClose = options.onClose || (() => {});
    this.isOpen = false;
    this.currentPath = null;
    this.currentTitle = null;
    this.progressInterval = null;
    this.render();
    this.setupKeyboardEvents();
  }

  render() {
    this.container.innerHTML = `
      <div id="player-modal" class="fixed inset-0 bg-black/95 hidden z-50 flex-col items-center justify-center">
        <!-- Controls overlay -->
        <div class="absolute top-0 left-0 right-0 p-4 bg-gradient-to-b from-black/80 to-transparent z-10 flex items-center justify-between opacity-0 transition-opacity duration-300" id="player-header">
          <div class="flex items-center gap-4">
            <button id="player-back" class="text-white hover:text-gray-300 transition-colors">
              <i class="fa-solid fa-arrow-left text-xl"></i>
            </button>
            <h2 id="player-title" class="text-white text-lg font-medium truncate max-w-md"></h2>
          </div>
          <button id="player-close" class="bg-primary hover:bg-red-400 w-10 h-10 rounded-full text-xl cursor-pointer flex items-center justify-center border-none text-white transition-colors">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>

        <!-- Video element -->
        <video id="player-video" class="w-full h-full object-contain"></video>

        <!-- Bottom controls gradient -->
        <div class="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-black/60 to-transparent pointer-events-none z-5"></div>
      </div>
    `;
    this.attachEvents();
  }

  attachEvents() {
    const modal = this.container.querySelector('#player-modal');
    const video = this.container.querySelector('#player-video');
    const closeBtn = this.container.querySelector('#player-close');
    const backBtn = this.container.querySelector('#player-back');
    const header = this.container.querySelector('#player-header');

    // Close button
    closeBtn.addEventListener('click', () => this.close());
    backBtn.addEventListener('click', () => this.close());

    // Show/hide header on mouse move
    let hideTimeout;
    const showControls = () => {
      header.classList.remove('opacity-0');
      header.classList.add('opacity-100');
      clearTimeout(hideTimeout);
      hideTimeout = setTimeout(() => {
        if (!video.paused) {
          header.classList.remove('opacity-100');
          header.classList.add('opacity-0');
        }
      }, 3000);
    };

    modal.addEventListener('mousemove', showControls);
    modal.addEventListener('touchstart', showControls);

    // Show controls when paused
    video.addEventListener('pause', () => {
      header.classList.remove('opacity-0');
      header.classList.add('opacity-100');
      clearTimeout(hideTimeout);
    });

    video.addEventListener('play', () => {
      hideTimeout = setTimeout(() => {
        header.classList.remove('opacity-100');
        header.classList.add('opacity-0');
      }, 3000);
    });

    // Double-click to toggle fullscreen
    video.addEventListener('dblclick', () => this.toggleFullscreen());

    // Click on modal background (not video) closes player
    modal.addEventListener('click', (e) => {
      if (e.target === modal) this.close();
    });

    // Video ended
    video.addEventListener('ended', () => {
      header.classList.remove('opacity-0');
      header.classList.add('opacity-100');
    });

    // Enable native controls
    video.controls = true;
  }

  setupKeyboardEvents() {
    document.addEventListener('keydown', (e) => {
      if (!this.isOpen) return;

      const video = this.container.querySelector('#player-video');
      
      switch (e.key) {
        case 'Escape':
          this.close();
          break;
        case ' ':
        case 'k':
          e.preventDefault();
          video.paused ? video.play() : video.pause();
          break;
        case 'f':
          this.toggleFullscreen();
          break;
        case 'ArrowLeft':
          video.currentTime -= 10;
          break;
        case 'ArrowRight':
          video.currentTime += 10;
          break;
        case 'ArrowUp':
          e.preventDefault();
          video.volume = Math.min(1, video.volume + 0.1);
          break;
        case 'ArrowDown':
          e.preventDefault();
          video.volume = Math.max(0, video.volume - 0.1);
          break;
        case 'm':
          video.muted = !video.muted;
          break;
      }
    });
  }

  play(path, title = '') {
    const modal = this.container.querySelector('#player-modal');
    const video = this.container.querySelector('#player-video');
    const titleEl = this.container.querySelector('#player-title');

    this.currentPath = path;
    this.currentTitle = title;

    video.src = '/' + encodeURI(path);
    titleEl.textContent = title;
    
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    this.isOpen = true;
    
    // Save to watch history
    this.saveWatchHistory(path, title);
    
    // Start tracking progress
    this.startProgressTracking();
    
    video.play().catch(() => {
      // Autoplay may be blocked, user can click to play
    });
  }

  close() {
    const modal = this.container.querySelector('#player-modal');
    const video = this.container.querySelector('#player-video');

    // Save progress before closing
    this.saveProgress();
    this.stopProgressTracking();

    video.pause();
    video.src = '';
    
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    this.isOpen = false;
    this.currentPath = null;
    this.currentTitle = null;

    // Exit fullscreen if active
    if (document.fullscreenElement) {
      document.exitFullscreen();
    }

    this.onClose();
  }

  saveWatchHistory(path, title) {
    const type = path.startsWith('Movies/') ? 'movie' : 'tvshow';
    fetch('/api/watch-history', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, path, title })
    }).catch(err => console.log('Failed to save watch history:', err));
  }

  saveProgress() {
    const video = this.container.querySelector('#player-video');
    if (!this.currentPath || !video || video.duration === 0) return;

    const progress = video.currentTime / video.duration;
    const type = this.currentPath.startsWith('Movies/') ? 'movie' : 'tvshow';
    
    // Only save if watched more than 5 seconds and less than 95%
    if (video.currentTime > 5 && progress < 0.95) {
      fetch('/api/continue-watching', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          path: this.currentPath,
          title: this.currentTitle,
          currentTime: video.currentTime,
          duration: video.duration,
          progress
        })
      }).catch(err => console.log('Failed to save progress:', err));
    }
  }

  startProgressTracking() {
    // Save progress every 30 seconds
    this.progressInterval = setInterval(() => this.saveProgress(), 30000);
  }

  stopProgressTracking() {
    if (this.progressInterval) {
      clearInterval(this.progressInterval);
      this.progressInterval = null;
    }
  }

  toggleFullscreen() {
    const modal = this.container.querySelector('#player-modal');
    
    if (!document.fullscreenElement) {
      modal.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen();
    }
  }

  getVideo() {
    return this.container.querySelector('#player-video');
  }
}

// Export for use
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Player;
}
