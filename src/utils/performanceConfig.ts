/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

const isMobileDevice = typeof window !== 'undefined' && (
  /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ||
  (typeof navigator !== 'undefined' && navigator.maxTouchPoints && navigator.maxTouchPoints > 0)
);

// By default, default to true (Performance Mode active) on mobile devices to prevent any lag,
// and false (High Quality) on desktop visualizers where performance is extremely high.
let performanceMode = isMobileDevice;

export const performanceConfig = {
  isMobile(): boolean {
    return isMobileDevice;
  },
  isPerformanceMode(): boolean {
    return performanceMode;
  },
  setPerformanceMode(enabled: boolean) {
    performanceMode = enabled;
  }
};
