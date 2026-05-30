import { useState, useEffect, useCallback } from 'react';

export function useAdBlockDetector() {
  const [isAdBlocked, setIsAdBlocked] = useState<boolean | null>(null);
  const [isChecking, setIsChecking] = useState<boolean>(false);

  const checkAdBlock = useCallback(async () => {
    setIsChecking(true);
    let adBlockDetected = false;

    // Test 1: Fetching the exact Monetag ad script URL used in the app
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 1500); // 1.5s timeout for quick check

      await fetch('https://www.highperformanceformat.com/c7c8cee18683fd42f93a11fe3a2ad637/invoke.js', {
        method: 'HEAD',
        mode: 'no-cors',
        cache: 'no-store',
        signal: controller.signal
      });
      clearTimeout(timeoutId);
    } catch (err: any) {
      // Fetch errors (like net::ERR_BLOCKED_BY_CLIENT) mean adblocker is active
      adBlockDetected = true;
    }

    // Test 2: Fetching standard Google AdSense script
    if (!adBlockDetected) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 1500);

        await fetch('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js', {
          method: 'HEAD',
          mode: 'no-cors',
          cache: 'no-store',
          signal: controller.signal
        });
        clearTimeout(timeoutId);
      } catch (err) {
        adBlockDetected = true;
      }
    }

    // Test 3: Creating a bait DOM element with common ad classes
    if (!adBlockDetected) {
      const bait = document.createElement('div');
      bait.className = 'pub_300x250 pub_300x250m pub_728x90 text-ad textAd text_ad text_ads text-ads ad-wrapper ad-holder ad-header ad-banner google-publisher-ad adsense-ad banner-ad adsbox header-ad';
      bait.style.setProperty('position', 'absolute', 'important');
      bait.style.setProperty('top', '-9999px', 'important');
      bait.style.setProperty('left', '-9999px', 'important');
      bait.style.setProperty('width', '1px', 'important');
      bait.style.setProperty('height', '1px', 'important');
      bait.style.setProperty('background-color', 'transparent', 'important');

      document.body.appendChild(bait);

      // Brief delay to allow content blockers to do element hiding/styling manipulation
      await new Promise((resolve) => setTimeout(resolve, 100));

      const computedStyle = window.getComputedStyle(bait);
      if (
        computedStyle.display === 'none' ||
        computedStyle.visibility === 'hidden' ||
        bait.offsetHeight === 0 ||
        bait.offsetWidth === 0
      ) {
        adBlockDetected = true;
      }

      document.body.removeChild(bait);
    }

    setIsAdBlocked(adBlockDetected);
    setIsChecking(false);
    return adBlockDetected;
  }, []);

  useEffect(() => {
    // Initial check
    checkAdBlock();

    // Check periodically in case they disable it
    const interval = setInterval(() => {
      checkAdBlock();
    }, 4000);

    return () => clearInterval(interval);
  }, [checkAdBlock]);

  return { isAdBlocked, isChecking, refetch: checkAdBlock };
}
