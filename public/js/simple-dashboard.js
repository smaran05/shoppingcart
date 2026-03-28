// Simple Analytics Dashboard Test
// This is a minimal version to test if data updates work

(function() {
    console.log('🚀 Simple Analytics Dashboard Loaded');
    
    // Test if we can update elements
    function testElementUpdate() {
        const activeUsersEl = document.getElementById('active-users');
        const pageViewsEl = document.getElementById('page-views');
        
        if (activeUsersEl) {
            console.log('✅ Found active-users element');
            activeUsersEl.textContent = 'TEST';
        } else {
            console.error('❌ active-users element NOT found');
        }
        
        if (pageViewsEl) {
            console.log('✅ Found page-views element');
            pageViewsEl.textContent = 'TEST';
        } else {
            console.error('❌ page-views element NOT found');
        }
    }
    
    // Fetch and display analytics data
    async function fetchAndDisplayData() {
        console.log('🔄 Fetching analytics data...');
        try {
            const response = await fetch('/api/analytics/realtime');
            const data = await response.json();
            console.log('📊 Received data:', data);
            
            // Direct update of elements
            const activeUsersEl = document.getElementById('active-users');
            const pageViewsEl = document.getElementById('page-views');
            const conversionRateEl = document.getElementById('conversion-rate');
            const activityFeedEl = document.getElementById('activity-feed');
            
            if (activeUsersEl) {
                activeUsersEl.textContent = data.activeUsers || 0;
                console.log('✅ Updated active users:', data.activeUsers);
            }
            
            if (pageViewsEl) {
                const pageViews = data.pageViews || data.pageVisits || 0;
                pageViewsEl.textContent = pageViews;
                console.log('✅ Updated page views:', pageViews);
            }
            
            if (conversionRateEl && data.funnel) {
                const total = data.funnel[0]?.users || 0;
                const purchases = data.funnel[data.funnel.length - 1]?.users || 0;
                const rate = total > 0 ? Math.round((purchases / total) * 100) : 0;
                conversionRateEl.textContent = rate + '%';
                console.log('✅ Updated conversion rate:', rate + '%');
            }
            
            // Update activity feed
            if (activityFeedEl && data.recentActivities) {
                let html = '';
                data.recentActivities.forEach(activity => {
                    html += `<div class="activity-item" style="padding: 8px; border-bottom: 1px solid #eee;">
                        <strong>${activity.action || 'Unknown'}</strong> on ${activity.page || 'Unknown'}<br>
                        <small style="color: #666;">Session: ${(activity.sessionId || 'Unknown').substring(0, 12)}...</small>
                    </div>`;
                });
                activityFeedEl.innerHTML = html || '<div class="text-center text-muted">No activities</div>';
                console.log('✅ Updated activity feed with', data.recentActivities.length, 'items');
            }
            
            // Update top pages if Chart.js is available
            if (window.Chart && data.topPages && data.topPages.length > 0) {
                try {
                    const pagesCtx = document.getElementById('pagesChart');
                    if (pagesCtx) {
                        // Destroy existing chart if any and if destroy method exists
                        if (window.topPagesChart && typeof window.topPagesChart.destroy === 'function') {
                            window.topPagesChart.destroy();
                        }
                        
                        window.topPagesChart = new Chart(pagesCtx, {
                            type: 'doughnut',
                            data: {
                                labels: data.topPages.map(p => p._id),
                                datasets: [{
                                    data: data.topPages.map(p => p.count),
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
                                plugins: { legend: { position: 'bottom' } }
                            }
                        });
                        console.log('✅ Updated top pages chart');
                    }
                } catch (e) {
                    console.error('Chart error:', e);
                }
            }
            
            // Update funnel chart if Chart.js is available
            if (window.Chart && data.funnel && data.funnel.length > 0) {
                try {
                    const funnelCtx = document.getElementById('funnelChart');
                    if (funnelCtx) {
                        // Destroy existing chart if any and if destroy method exists
                        if (window.funnelChart && typeof window.funnelChart.destroy === 'function') {
                            window.funnelChart.destroy();
                        }
                        
                        window.funnelChart = new Chart(funnelCtx, {
                            type: 'bar',
                            data: {
                                labels: data.funnel.map(f => f.step),
                                datasets: [{
                                    label: 'Users',
                                    data: data.funnel.map(f => f.users),
                                    backgroundColor: [
                                        'rgba(54, 162, 235, 0.8)',
                                        'rgba(255, 206, 86, 0.8)',
                                        'rgba(75, 192, 192, 0.8)',
                                        'rgba(153, 102, 255, 0.8)',
                                        'rgba(255, 99, 132, 0.8)'
                                    ]
                                }]
                            },
                            options: {
                                responsive: true,
                                scales: { y: { beginAtZero: true } },
                                plugins: { legend: { display: false } }
                            }
                        });
                        console.log('✅ Updated funnel chart');
                    }
                } catch (e) {
                    console.error('Funnel chart error:', e);
                }
            }
            
        } catch (error) {
            console.error('❌ Error fetching data:', error);
        }
    }
    
    // Run tests when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            console.log('DOM loaded, running tests...');
            testElementUpdate();
            fetchAndDisplayData();
            
            // Auto-refresh every 5 seconds
            setInterval(fetchAndDisplayData, 5000);
        });
    } else {
        console.log('DOM already loaded, running tests immediately...');
        testElementUpdate();
        fetchAndDisplayData();
        
        // Auto-refresh every 5 seconds
        setInterval(fetchAndDisplayData, 5000);
    }
    
    // Expose refresh function globally
    window.refreshAnalytics = fetchAndDisplayData;
    
})();
