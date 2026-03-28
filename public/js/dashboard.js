// Analytics Dashboard JavaScript
class AnalyticsDashboard {
    constructor() {
        this.socket = null;
        this.charts = {};
        this.data = {};
        this.init();
    }

    init() {
        // Initialize Socket.IO
        this.socket = io();
        
        // Debug socket connection
        this.socket.on('connect', () => {
            console.log('Socket.IO connected:', this.socket.id);
        });
        
        this.socket.on('disconnect', () => {
            console.log('Socket.IO disconnected');
        });
        
        this.socket.on('connect_error', (error) => {
            console.error('Socket.IO connection error:', error);
        });

        // Join analytics room
        this.socket.emit('join-session', 'analytics-dashboard');

        // Initialize charts
        this.initCharts();

        // Load initial data immediately
        console.log('Loading initial analytics data...');
        this.loadAnalyticsData();

        // Set up real-time updates
        this.setupRealtimeUpdates();

        // Set up refresh interval
        this.startAutoRefresh();

        // Update cart count
        this.updateCartCount();
        
        // Add refresh button functionality
        this.addRefreshButton();
    }

    initCharts() {
        // Funnel Chart
        const funnelCtx = document.getElementById('funnelChart');
        this.charts.funnel = new Chart(funnelCtx, {
            type: 'bar',
            data: {
                labels: ['Home', 'Product View', 'Add to Cart', 'Checkout', 'Purchase'],
                datasets: [{
                    label: 'Users',
                    data: [0, 0, 0, 0, 0],
                    backgroundColor: [
                        'rgba(54, 162, 235, 0.8)',
                        'rgba(255, 206, 86, 0.8)',
                        'rgba(75, 192, 192, 0.8)',
                        'rgba(153, 102, 255, 0.8)',
                        'rgba(255, 99, 132, 0.8)'
                    ],
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                scales: {
                    y: {
                        beginAtZero: true
                    }
                },
                plugins: {
                    legend: {
                        display: false
                    }
                }
            }
        });

        // Pages Chart
        const pagesCtx = document.getElementById('pagesChart');
        this.charts.pages = new Chart(pagesCtx, {
            type: 'doughnut',
            data: {
                labels: [],
                datasets: [{
                    data: [],
                    backgroundColor: [
                        'rgba(255, 99, 132, 0.8)',
                        'rgba(54, 162, 235, 0.8)',
                        'rgba(255, 206, 86, 0.8)',
                        'rgba(75, 192, 192, 0.8)',
                        'rgba(153, 102, 255, 0.8)'
                    ]
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: 'bottom'
                    }
                }
            }
        });

        // Engagement Chart
        const engagementCtx = document.getElementById('engagementChart');
        this.charts.engagement = new Chart(engagementCtx, {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'Page Views',
                    data: [],
                    borderColor: 'rgba(54, 162, 235, 1)',
                    backgroundColor: 'rgba(54, 162, 235, 0.1)',
                    tension: 0.4
                }, {
                    label: 'Unique Users',
                    data: [],
                    borderColor: 'rgba(255, 99, 132, 1)',
                    backgroundColor: 'rgba(255, 99, 132, 0.1)',
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                scales: {
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });

        // Flow Chart (simplified)
        const flowCtx = document.getElementById('flowChart');
        this.charts.flow = new Chart(flowCtx, {
            type: 'bar',
            data: {
                labels: ['Home → Products', 'Products → Cart', 'Cart → Checkout', 'Checkout → Purchase'],
                datasets: [{
                    data: [0, 0, 0, 0],
                    backgroundColor: 'rgba(75, 192, 192, 0.8)'
                }]
            },
            options: {
                indexAxis: 'y',
                responsive: true,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    x: {
                        beginAtZero: true
                    }
                }
            }
        });

        // Session Chart
        const sessionCtx = document.getElementById('sessionChart');
        this.charts.session = new Chart(sessionCtx, {
            type: 'bar',
            data: {
                labels: ['0-30s', '30s-1m', '1-2m', '2-5m', '5m+'],
                datasets: [{
                    label: 'Sessions',
                    data: [0, 0, 0, 0, 0],
                    backgroundColor: 'rgba(153, 102, 255, 0.8)'
                }]
            },
            options: {
                responsive: true,
                scales: {
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });
    }

    async loadAnalyticsData() {
        try {
            // Load real-time metrics
            const realtimeResponse = await fetch('/api/analytics/realtime');
            const realtimeData = await realtimeResponse.json();
            this.updateRealtimeMetrics(realtimeData);

            // Load funnel data
            const funnelResponse = await fetch('/api/analytics/funnel');
            const funnelData = await funnelResponse.json();
            this.updateFunnelChart(funnelData);

            // Load navigation patterns
            const navigationResponse = await fetch('/api/analytics/navigation');
            const navigationData = await navigationResponse.json();
            this.updateNavigationData(navigationData);

            // Load engagement metrics
            const engagementResponse = await fetch('/api/analytics/engagement');
            const engagementData = await engagementResponse.json();
            this.updateEngagementData(engagementData);

        } catch (error) {
            console.error('Error loading analytics data:', error);
        }
    }

    updateRealtimeMetrics(data) {
        console.log('📊 Updating metrics with data:', data);
        console.log('📊 Active users:', data.activeUsers);
        console.log('📊 Page views:', data.pageViews, 'Page visits:', data.pageVisits);
        console.log('📊 Recent activities:', data.recentActivities?.length);
        console.log('📊 Top pages:', data.topPages);
        console.log('📊 Funnel:', data.funnel);
        
        // Update active users
        const activeUsersEl = document.getElementById('active-users');
        if (activeUsersEl) {
            activeUsersEl.textContent = (data.activeUsers !== undefined ? data.activeUsers : 0);
            console.log('✅ Updated active users to:', activeUsersEl.textContent);
        } else {
            console.error('❌ active-users element not found');
        }
        
        // Update page views
        const pageViews = data.pageViews ?? data.pageVisits ?? 0;
        const pageViewsEl = document.getElementById('page-views');
        if (pageViewsEl) {
            pageViewsEl.textContent = pageViews;
            console.log('✅ Updated page views to:', pageViewsEl.textContent);
        } else {
            console.error('❌ page-views element not found');
        }

        // Update conversion rate
        if (data.funnel && data.funnel.length > 0) {
            const total = data.funnel[0].users || 0;
            const purchases = data.funnel[data.funnel.length - 1].users || 0;
            const conversionRate = total > 0 ? Math.round((purchases / total) * 100) : 0;
            const conversionRateEl = document.getElementById('conversion-rate');
            if (conversionRateEl) {
                conversionRateEl.textContent = `${conversionRate}%`;
                console.log('✅ Updated conversion rate to:', conversionRateEl.textContent);
            } else {
                console.error('❌ conversion-rate element not found');
            }
        }

        // Update average session from payload if present as a fallback
        if (data.avgSessionDuration !== undefined) {
            const avgSessionEl = document.getElementById('avg-session');
            if (avgSessionEl) {
                avgSessionEl.textContent = this.formatDuration(data.avgSessionDuration);
                console.log('✅ Updated avg session to:', avgSessionEl.textContent);
            }
        }

        // Update activity feed
        console.log('🔄 Updating activity feed...');
        this.updateActivityFeed(data.recentActivities || []);

        // Update top pages chart
        if (data.topPages && data.topPages.length > 0) {
            console.log('🔄 Updating top pages chart...');
            try {
                this.charts.pages.data.labels = data.topPages.map(page => page._id);
                this.charts.pages.data.datasets[0].data = data.topPages.map(page => page.count);
                this.charts.pages.update();
                console.log('✅ Updated top pages chart');
            } catch (error) {
                console.error('❌ Error updating top pages chart:', error);
            }
        } else {
            console.log('⚠️ No top pages data to update');
        }

        // Update funnel chart
        if (data.funnel && data.funnel.length > 0) {
            console.log('🔄 Updating funnel chart...');
            try {
                this.charts.funnel.data.datasets[0].data = data.funnel.map(step => step.users);
                this.charts.funnel.update();
                console.log('✅ Updated funnel chart');
            } catch (error) {
                console.error('❌ Error updating funnel chart:', error);
            }
        } else {
            console.log('⚠️ No funnel data to update');
        }
    }

    updateFunnelChart(data) {
        if (data.funnel && data.funnel.length > 0) {
            this.charts.funnel.data.datasets[0].data = data.funnel.map(step => step.users);
            this.charts.funnel.update();
        }
    }

        if (data.funnel && data.funnel.length > 0) {
            const total = data.funnel[0].users;
            const purchases = data.funnel[data.funnel.length - 1].users;
            const conversionRate = total > 0 ? Math.round((purchases / total) * 100) : 0;
            document.getElementById('conversion-rate').textContent = `${conversionRate}%`;
        }

        // Update activity feed
        this.updateActivityFeed(data.recentActivities || []);

        // Update top pages chart
        if (data.topPages && data.topPages.length > 0) {
            console.log('Updating top pages:', data.topPages);
            this.charts.pages.data.labels = data.topPages.map(page => page._id);
            this.charts.pages.data.datasets[0].data = data.topPages.map(page => page.count);
            this.charts.pages.update();
        }
    }

    updateFunnelChart(data) {
        if (data.funnel && data.funnel.length > 0) {
            this.charts.funnel.data.datasets[0].data = data.funnel.map(step => step.users);
            this.charts.funnel.update();
        }
    }

    updateActivityFeed(activities) {
        console.log('🔄 Updating activity feed with', activities.length, 'activities');
        const feed = document.getElementById('activity-feed');
        
        if (!feed) {
            console.error('❌ activity-feed element not found');
            return;
        }
        
        if (activities.length === 0) {
            feed.innerHTML = '<div class="text-center text-muted">No recent activities</div>';
            console.log('⚠️ No activities to display');
            return;
        }

        console.log('📝 Activities to display:', activities);
        
        const activityHtml = activities.slice(0, 10).map((activity, index) => {
            console.log(`📝 Activity ${index}:`, activity);
            return `
                <div class="activity-item">
                    <div class="d-flex justify-content-between">
                        <span><strong>${activity.action || 'Unknown'}</strong> on ${activity.page || 'Unknown'}</span>
                        <small class="timestamp">${this.formatTimestamp(activity.timestamp)}</small>
                    </div>
                    <div class="text-muted small">
                        Session: ${activity.sessionId ? activity.sessionId.substring(0, 12) + '...' : 'Unknown'}
                    </div>
                </div>
            `;
        }).join('');

        console.log('📝 Generated HTML length:', activityHtml.length);
        feed.innerHTML = activityHtml;
        console.log('✅ Activity feed updated successfully');
    }

    updateNavigationData(data) {
        // Update user journeys
        const journeys = document.getElementById('user-journeys');
        if (data.navigationFlow && data.navigationFlow.length > 0) {
            const journeyHtml = data.navigationFlow.slice(0, 5).map(journey => `
                <div class="mb-3 p-3 bg-light rounded">
                    <small class="text-muted">Journey (${journey.totalActions} actions)</small>
                    <div class="mt-1">
                        ${journey.journey.map(step => `<span class="badge bg-primary me-1">${step.page}</span>`).join(' → ')}
                    </div>
                </div>
            `).join('');
            journeys.innerHTML = journeyHtml;
        }

        // Update flow chart
        if (data.commonPaths && data.commonPaths.length > 0) {
            this.charts.flow.data.datasets[0].data = data.commonPaths.slice(0, 4).map(path => path.count);
            this.charts.flow.update();
        }
    }

    updateEngagementData(data) {
        // Update session duration
        document.getElementById('avg-session').textContent = this.formatDuration(data.avgSessionDuration || 0);

        // Update active users list
        const usersList = document.getElementById('active-users-list');
        if (data.mostActiveUsers && data.mostActiveUsers.length > 0) {
            const usersHtml = data.mostActiveUsers.slice(0, 5).map(user => `
                <div class="d-flex justify-content-between align-items-center mb-2">
                    <span>${user.sessionId.substring(0, 12)}...</span>
                    <span class="badge bg-success">${user.totalActions} actions</span>
                </div>
            `).join('');
            usersList.innerHTML = usersHtml;
        }

        // Update session chart
        if (data.pageEngagement) {
            // This would be populated with actual session duration data
            // For demo purposes, showing placeholder data
            this.charts.session.data.datasets[0].data = [12, 8, 5, 3, 2];
            this.charts.session.update();
        }
    }

    setupRealtimeUpdates() {
        // Listen for real-time analytics updates
        this.socket.on('analytics-update', (update) => {
            console.log('Received analytics update:', update);
            if (update.type === 'real-time-event') {
                this.handleRealtimeEvent(update.data);
            }
        });

        // Refresh data every 5 seconds for more frequent updates
        setInterval(() => {
            console.log('Auto-refreshing analytics data...');
            this.loadAnalyticsData();
        }, 5000);
    }

    handleRealtimeEvent(data) {
        console.log('Handling real-time event with data:', data);
        
        // Update all metrics from the real-time data
        if (data.activeUsers !== undefined) {
            document.getElementById('active-users').textContent = data.activeUsers;
        }
        if (data.pageViews !== undefined || data.pageVisits !== undefined) {
            document.getElementById('page-views').textContent = data.pageViews !== undefined ? data.pageViews : data.pageVisits;
        }

        // Update conversion rate
        if (data.funnel && data.funnel.length > 0) {
            const total = data.funnel[0].users || 0;
            const purchases = data.funnel[data.funnel.length - 1].users || 0;
            const conversionRate = total > 0 ? Math.round((purchases / total) * 100) : 0;
            document.getElementById('conversion-rate').textContent = `${conversionRate}%`;
        }

        // Update activity feed with all recent activities
        if (data.recentActivities && data.recentActivities.length > 0) {
            this.updateActivityFeed(data.recentActivities);
        }

        // Update top pages chart
        if (data.topPages && data.topPages.length > 0) {
            this.charts.pages.data.labels = data.topPages.map(page => page._id);
            this.charts.pages.data.datasets[0].data = data.topPages.map(page => page.count);
            this.charts.pages.update();
        }

        // Update funnel chart
        if (data.funnel && data.funnel.length > 0) {
            this.charts.funnel.data.datasets[0].data = data.funnel.map(step => step.users);
            this.charts.funnel.update();
        }
    }

    addRefreshButton() {
        // Add refresh button to the page header
        const header = document.querySelector('.card-header h5');
        if (header) {
            const refreshBtn = document.createElement('button');
            refreshBtn.className = 'btn btn-sm btn-outline-primary ms-2';
            refreshBtn.innerHTML = '<i class="fas fa-sync-alt"></i> Refresh';
            refreshBtn.onclick = () => {
                refreshBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Loading...';
                this.loadAnalyticsData().finally(() => {
                    refreshBtn.innerHTML = '<i class="fas fa-sync-alt"></i> Refresh';
                });
            };
            header.parentElement.appendChild(refreshBtn);
        }
    }

    startAutoRefresh() {
        // Auto refresh every 60 seconds (backup to 5-second refresh)
        setInterval(() => {
            this.loadAnalyticsData();
        }, 60000);
    }

    async updateCartCount() {
        try {
            const response = await fetch('/api/cart');
            const data = await response.json();
            const cartCount = data.cart ? data.cart.reduce((sum, item) => sum + item.quantity, 0) : 0;
            document.getElementById('cart-count').textContent = cartCount;
        } catch (error) {
            console.error('Error updating cart count:', error);
        }
    }

    formatTimestamp(timestamp) {
        const date = new Date(timestamp);
        const now = new Date();
        const diff = now - date;
        const minutes = Math.floor(diff / 60000);

        if (minutes < 1) return 'Just now';
        if (minutes < 60) return `${minutes}m ago`;
        const hours = Math.floor(minutes / 60);
        if (hours < 24) return `${hours}h ago`;
        return date.toLocaleDateString();
    }

    formatDuration(seconds) {
        if (seconds < 60) return `${seconds}s`;
        const minutes = Math.floor(seconds / 60);
        if (minutes < 60) return `${minutes}m`;
        const hours = Math.floor(minutes / 60);
        return `${hours}h`;
    }
}

// Initialize dashboard when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.analyticsDashboard = new AnalyticsDashboard();
});

// Refresh data function
function refreshData() {
    if (window.analyticsDashboard) {
        window.analyticsDashboard.loadAnalyticsData();
    }
}
