// Baidu Reverse Image Search Helper Content Script
// Runs on graph.baidu.com to automate pasting search URL and pressing Enter

(function() {
  const hash = window.location.hash;
  const PREFIX = '#search_url=';
  
  if (hash.startsWith(PREFIX)) {
    const rawUrl = hash.substring(PREFIX.length);
    const imgUrl = decodeURIComponent(rawUrl);
    
    if (imgUrl) {
      // Periodic check to wait for the input box to be rendered in DOM
      const checkInterval = setInterval(() => {
        const inputEl = document.querySelector('.graph-d20-search-wrapper-input') as HTMLInputElement | null;
        if (inputEl) {
          clearInterval(checkInterval);
          
          // Clear hash to prevent infinite search cycles on refresh
          window.location.hash = '';
          
          // Focus and input the image URL
          inputEl.focus();
          inputEl.value = imgUrl;
          
          // Dispatch input and change events to notify internal React/Vue state
          inputEl.dispatchEvent(new Event('input', { bubbles: true }));
          inputEl.dispatchEvent(new Event('change', { bubbles: true }));
          
          // Find and click the search button with class 'graph-d20-search-btn'
          const searchBtn = document.querySelector('.graph-d20-search-btn') as HTMLElement | null;
          if (searchBtn) {
            searchBtn.click();
          } else {
            // Fallback to Enter keypress simulation if search button is missing
            const enterEvent = new KeyboardEvent('keydown', {
              key: 'Enter',
              code: 'Enter',
              keyCode: 13,
              which: 13,
              bubbles: true,
              cancelable: true
            });
            inputEl.dispatchEvent(enterEvent);
          }
        }
      }, 300);
      
      // Auto-cancel interval after 15 seconds to prevent memory leaks if element not found
      setTimeout(() => clearInterval(checkInterval), 15000);
    }
  }
})();
