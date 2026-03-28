// Advanced Professional Analytics Dashboard
class AdvancedAnalyticsDashboard {
    constructor() {
        this.charts = {};
        this.data = {};
        this.dateRange = '7d';
        this.init();
    }

    init() {
        this.initCharts();
        this.loadDashboardData();
        this.setupEventListeners();
    }

    initCharts() {
        // Main KPI Chart
        const ctx = document.getElementById('kpiTrendChart');
        if (ctx) {
            this.charts.kpiTrend = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: [],
                    datasets: [
                        {
                            label: 'Sessions',
                            data: [],
                            borderColor: '#4CAF50',
                            backgroundColor: 'rgba(76, 175, 80, 0.1)',
                            tension: 0.4
                        },
                        {
                            label: 'Avg Duration',
                            data: [],
                            borderColor: '#2196F3',
                            backgroundColor: 'rgba(33, 150, 243, 0.1)',
                            tension: 0.4,
                            yAxisID: 'y1'
                        }
                    ]
                },
                options: {
                    responsive: true,
                    interaction: {
                        mode: 'index',
                        intersect: false
                    },
                    scales: {
                        y: {
                            type: 'linear',
                            display: true,
                            position: 'left'
                        },
                        y1: {
                            type: 'linear',
                            display: true,
                            position: 'right',
                            grid: {
                                drawOnChartArea: false
                            }
                        }
                    }
                }
            });
        }

        // Funnel Chart
        const funnelCtx = document.getElementById('advancedFunnelChart');
        if (funnelCtx) {
            this.charts.funnel = new Chart(funnelCtx, {
                type: 'bar',
                data: {
                    labels: [],
                    datasets: [{
                        label: 'Users',
                        data: [],
                        backgroundColor: [
                            '#4CAF50',
                            '#8BC34A',
                            '#CDDC39',
                            '#FFC107',
                            '#FF9800',
                            '#FF5722',
                            '#F44336'
                        ]
                    }]
                },
                options: {
                    responsive: true,
                    indexAxis: 'y',
                    plugins: {
                        legend: { display: false }
                    }
                }
            });
        }

        // Device Breakdown
        const deviceCtx = document.getElementById('deviceChart');
        if (deviceCtx) {
            this.charts.device = new Chart(deviceCtx, {
                type: 'doughnut',
                data: {
                    labels: [],
                    datasets: [{
                        data: [],
                        backgroundColor: ['#4CAF50', '#2196F3', '#FF9800']
                    }]
                },
                options: {
                    responsive: true,
                    plugins: {
                        legend: { position: 'bottom' }
                    }
                }
            });
        }

        // Engagement Metrics
        const engagementCtx = document.getElementById('engagementChart');
        if (engagementCtx) {
            this.charts.engagement = new Chart(engagementCtx, {
                type: 'radar',
                data: {
                    labels: ['Page Views', 'Duration', 'Scroll Depth', 'Clicks', 'Conversion'],
                    datasets: [{
                        label: 'Current Period',
                        data: [0, 0, 0, 0, 0],
                        borderColor: '#4CAF50',
                        backgroundColor: 'rgba(76, 175, 80, 0.2)'
                    }]
                },
                options: {
                    responsive: true,
                    scales: {
                        r: {
                            beginAtZero: true,
                            max: 100
                        }
                    }
                }
            });
        }
    }

    async loadDashboardData() {
        try {
            const response = await fetch(`/api/analytics/advanced/dashboard?range=${this.dateRange}`);
            const data = await response.json();
            
            this.data = data;
            this.updateDashboard(data);
            
        } catch (error) {
            console.error('Failed to load dashboard data:', error);
        }
    }

    updateDashboard(data) {
        // Update KPI Cards
        this.updateKpiCards(data.summary);
        
        // Update Navigation Patterns
        this.updateNavigationPatterns(data.navigation);
        
        // Update Device Breakdown
        this.updateDeviceBreakdown(data.devices);
        
        // Update Traffic Sources
        this.updateTrafficSources(data.traffic);
        
        // Update Funnel
        this.updateFunnel(data.funnel);
        
        // Update Trends
        this.updateTrends(data.trends);
        
        // Update Recent Sessions
        this.updateRecentSessions(data.recentSessions);
    }

    updateKpiCards(summary) {
        const cards = {
            'total-sessions': summary.totalSessions || 0,
            'avg-duration': this.formatDuration(summary.avgDuration),
            'avg-pageviews': (summary.avgPageViews || 0).toFixed(1),
            'bounce-rate': `${summary.bounceRate || 0}%`,
            'conversion-rate': `${summary.conversionRate || 0}%`,
            'total-revenue': `$${(summary.totalConversionValue || 0).toFixed(2)}`
        };

        Object.entries(cards).forEach(([id, value]) => {
            const el = document.getElementById(id);
            if (el) el.textContent = value;
        });
    }

    updateNavigationPatterns(navigation) {
        const container = document.getElementById('navigation-patterns');
        if (!container || !navigation?.topPaths) return;

        container.innerHTML = navigation.topPaths.map((path, index) => `
            <div class="d-flex justify-content-between align-items-center p-2 border-bottom">
                <div>
                    <span class="badge bg-secondary me-2">#${index + 1}</span>
                    <small class="text-muted">${path.path}</small>
                </div>
                <span class="badge bg-primary">${path.count} sessions</span>
            </div>
        `).join('');
    }

    updateDeviceBreakdown(devices) {
        if (!devices || !this.charts.device) return;

        const labels = devices.map(d => d._id);
        const data = devices.map(d => d.count);

        this.charts.device.data.labels = labels;
        this.charts.device.data.datasets[0].data = data;
        this.charts.device.update();

        // Update device metrics table
        const container = document.getElementById('device-metrics');
        if (container) {
            container.innerHTML = devices.map(device => `
                <tr>
                    <td>${device._id}</td>
                    <td>${device.count}</td>
                    <td>${Math.round(device.avgDuration || 0)}s</td>
                    <td>${Math.round((device.bounced / device.count) * 100)}%</td>
                </tr>
            `).join('');
        }
    }

    updateTrafficSources(traffic) {
        const container = document.getElementById('traffic-sources');
        if (!container || !traffic) return;

        container.innerHTML = traffic.map(source => `
            <div class="d-flex justify-content-between align-items-center p-2 border-bottom">
                <div>
                    <i class="fas fa-globe me-2 text-muted"></i>
                    ${source._id}
                </div>
                <div>
                    <span class="badge bg-info me-2">${source.count} visits</span>
                    <span class="badge bg-success">${Math.round((source.converted / source.count) * 100) || 0}% conv</span>
                </div>
            </div>
        `).join('');
    }

    updateFunnel(funnel) {
        if (!funnel?.steps || !this.charts.funnel) return;

        const labels = funnel.steps.map(s => s.step);
        const data = funnel.steps.map(s => s.users);

        this.charts.funnel.data.labels = labels;
        this.charts.funnel.data.datasets[0].data = data;
        this.charts.funnel.update();

        // Update funnel table with drop-off rates
        const container = document.getElementById('funnel-details');
        if (container) {
            container.innerHTML = funnel.steps.map((step, index) => `
                <tr class="${step.dropOffRate > 50 ? 'table-warning' : ''}">
                    <td>${index + 1}</td>
                    <td>${step.step}</td>
                    <td>${step.users}</td>
                    <td>${step.conversionRate}%</td>
                    <td>
                        <span class="${step.dropOffRate > 30 ? 'text-danger' : 'text-muted'}">
                            ${step.dropOffRate}% (${step.dropOff})
                        </span>
                    </td>
                </tr>
            `).join('');
        }

        // Update overall conversion rate
        const overallEl = document.getElementById('overall-conversion');
        if (overallEl) {
            overallEl.textContent = `${funnel.overallConversion || 0}%`;
        }
    }

    updateTrends(trends) {
        if (!trends || !this.charts.kpiTrend) return;

        const labels = trends.map(t => t._id);
        const sessions = trends.map(t => t.sessions);
        const durations = trends.map(t => Math.round(t.avgDuration || 0));

        this.charts.kpiTrend.data.labels = labels;
        this.charts.kpiTrend.data.datasets[0].data = sessions;
        this.charts.kpiTrend.data.datasets[1].data = durations;
        this.charts.kpiTrend.update();

        // Update engagement radar
        if (this.charts.engagement && trends.length > 0) {
            const latest = trends[trends.length - 1];
            this.charts.engagement.data.datasets[0].data = [
                Math.min(latest.sessions / 10, 100), // Normalize
                Math.min((latest.avgDuration || 0) / 3, 100),
                Math.min((100 - (latest.bounceRate || 0)), 100),
                Math.min((latest.conversionRate || 0) * 5, 100),
                Math.min((latest.conversionRate || 0), 100)
            ];
            this.charts.engagement.update();
        }
    }

    updateRecentSessions(sessions) {
        const container = document.getElementById('recent-sessions');
        if (!container || !sessions) return;

        container.innerHTML = sessions.map(session => `
            <div class="card mb-2">
                <div class="card-body p-2">
                    <div class="d-flex justify-content-between align-items-center">
                        <div>
                            <span class="badge ${session.converted ? 'bg-success' : 'bg-secondary'} me-2">
                                ${session.converted ? '✓ Converted' : '○ Browsing'}
                            </span>
                            <small class="text-muted">${session.id}</small>
                        </div>
                        <small class="text-muted">${this.timeAgo(session.startTime)}</small>
                    </div>
                    <div class="mt-2">
                        <small class="text-muted">Path:</small>
                        <div class="d-flex align-items-center mt-1">
                            ${session.journey.map((page, i) => `
                                <span class="badge bg-light text-dark border">${page}</span>
                                ${i < session.journey.length - 1 ? '<i class="fas fa-arrow-right mx-1 text-muted"></i>' : ''}
                            `).join('')}
                        </div>
                    </div>
                    <div class="mt-2 d-flex justify-content-between">
                        <small><i class="fas fa-clock me-1"></i>${this.formatDuration(session.duration)}</small>
                        <small><i class="fas fa-mobile-alt me-1"></i>${session.device}</small>
                    </div>
                </div>
            </div>
        `).join('');
    }

    setupEventListeners() {
        // Date range selector
        const rangeSelector = document.getElementById('date-range');
        if (rangeSelector) {
            rangeSelector.addEventListener('change', (e) => {
                this.dateRange = e.target.value;
                this.loadDashboardData();
            });
        }

        // Refresh button
        const refreshBtn = document.getElementById('refresh-dashboard');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => {
                this.loadDashboardData();
            });
        }

        // Auto refresh every 30 seconds
        setInterval(() => {
            this.loadDashboardData();
        }, 30000);
    }

    formatDuration(seconds) {
        if (seconds < 60) return `${seconds}s`;
        if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
        return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
    }

    timeAgo(date) {
        const seconds = Math.floor((new Date() - new Date(date)) / 1000);
        if (seconds < 60) return 'Just now';
        if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
        return `${Math.floor(seconds / 3600)}h ago`;
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.advancedDashboard = new AdvancedAnalyticsDashboard();
});
