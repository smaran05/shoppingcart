// Analytics tracking functionality
class AnalyticsTracker {
    constructor() {
        this.sessionId = null;
        this.socket = null;
        this.init();
    }

    init() {
        // Get session ID from header or generate one
        this.sessionId = this.getCookie('sessionId') || this.generateSessionId();
        this.setCookie('sessionId', this.sessionId, 30);

        // Initialize Socket.IO
        this.socket = io();
        this.socket.emit('join-session', this.sessionId);

        // Track page load
        this.trackEvent('Page View', {
            page: window.location.pathname,
            referrer: document.referrer,
            userAgent: navigator.userAgent
        });

        // Track scroll depth
        this.trackScrollDepth();

        // Track mouse clicks
        this.trackClicks();

        // Track time spent on page
        this.trackTimeSpent();

        // Track rage clicks (rapid clicks)
        this.trackRageClicks();

        // Track form interactions
        this.trackFormInteractions();
    }

    generateSessionId() {
        return 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    getCookie(name) {
        const value = `; ${document.cookie}`;
        const parts = value.split(`; ${name}=`);
        if (parts.length === 2) return parts.pop().split(';').shift();
        return null;
    }

    setCookie(name, value, days) {
        const expires = new Date();
        expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000);
        document.cookie = `${name}=${value};expires=${expires.toUTCString()};path=/`;
    }

    trackEvent(action, metadata = {}) {
        const eventData = {
            sessionId: this.sessionId,
            page: window.location.pathname,
            action: action,
            timestamp: new Date(),
            metadata: metadata
        };

        // Send via Socket.IO for real-time tracking
        if (this.socket) {
            this.socket.emit('track-event', eventData);
        }

        // Also send via API for persistent storage
        fetch('/api/analytics/track', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(eventData)
        }).catch(error => console.error('Analytics tracking error:', error));
    }

    trackScrollDepth() {
        let maxScroll = 0;
        let lastScrollTime = Date.now();

        const trackScroll = () => {
            const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
            const windowHeight = window.innerHeight;
            const documentHeight = document.documentElement.scrollHeight;
            const scrollPercentage = Math.round((scrollTop / (documentHeight - windowHeight)) * 100);

            if (scrollPercentage > maxScroll) {
                maxScroll = scrollPercentage;
            }

            // Track scroll depth periodically
            if (Date.now() - lastScrollTime > 1000) {
                this.trackEvent('Scroll', {
                    depth: scrollPercentage,
                    maxDepth: maxScroll
                });
                lastScrollTime = Date.now();
            }
        };

        // Track on scroll
        window.addEventListener('scroll', trackScroll, { passive: true });

        // Track on page unload
        window.addEventListener('beforeunload', () => {
            this.trackEvent('Page Exit', {
                maxScrollDepth: maxScroll,
                timeSpent: Math.round((Date.now() - window.pageLoadTime) / 1000)
            });
        });
    }

    trackClicks() {
        let clickCount = 0;
        let lastClickTime = 0;
        const clickThreshold = 1000; // 1 second

        document.addEventListener('click', (event) => {
            const now = Date.now();
            clickCount++;

            // Get element information
            const element = event.target;
            const elementInfo = {
                tagName: element.tagName,
                id: element.id,
                className: element.className,
                textContent: element.textContent?.substring(0, 50),
                coordinates: {
                    x: event.clientX,
                    y: event.clientY
                },
                viewportSize: {
                    width: window.innerWidth,
                    height: window.innerHeight
                }
            };

            this.trackEvent('Button Click', elementInfo);

            // Check for rage clicking (multiple clicks in short time)
            if (now - lastClickTime < clickThreshold) {
                if (clickCount >= 3) {
                    this.trackEvent('Rage Click', {
                        ...elementInfo,
                        clickCount: clickCount,
                        timeSpan: now - lastClickTime
                    });
                    clickCount = 0;
                }
            } else {
                clickCount = 1;
            }

            lastClickTime = now;
        });
    }

    trackTimeSpent() {
        window.pageLoadTime = Date.now();

        // Track time spent every 30 seconds
        setInterval(() => {
            const timeSpent = Math.round((Date.now() - window.pageLoadTime) / 1000);
            this.trackEvent('Time Spent', {
                seconds: timeSpent,
                minutes: Math.round(timeSpent / 60)
            });
        }, 30000);
    }

    trackRageClicks() {
        // Already handled in trackClicks
        // This is a placeholder for additional rage click detection if needed
    }

    trackFormInteractions() {
        document.addEventListener('submit', (event) => {
            const form = event.target;
            const formData = new FormData(form);
            const formFields = {};

            for (let [key, value] of formData.entries()) {
                formFields[key] = value ? '[filled]' : '[empty]';
            }

            this.trackEvent('Form Submit', {
                formId: form.id,
                formAction: form.action,
                fields: formFields
            });
        });

        // Track form field interactions
        document.addEventListener('focus', (event) => {
            if (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA' || event.target.tagName === 'SELECT') {
                this.trackEvent('Form Field Focus', {
                    fieldType: event.target.type || event.target.tagName.toLowerCase(),
                    fieldName: event.target.name,
                    fieldId: event.target.id
                });
            }
        });
    }

    // Manual tracking method for custom events
    trackCustom(action, metadata = {}) {
        this.trackEvent(action, metadata);
    }
}

// Initialize analytics tracking when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.analyticsTracker = new AnalyticsTracker();
});

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AnalyticsTracker;
}
