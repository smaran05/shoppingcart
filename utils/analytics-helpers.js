/**
 * Analytics Helper Functions
 * Utility functions for parsing and analyzing analytics data
 */

// Parse User-Agent string to extract device info
function parseUserAgent(userAgent = '') {
  if (!userAgent) {
    return {
      deviceType: 'Unknown',
      browser: 'Unknown',
      os: 'Unknown',
      screenSize: { width: 0, height: 0 }
    };
  }
  
  const ua = userAgent.toLowerCase();
  
  // Device Type
  let deviceType = 'Desktop';
  if (/mobile|android|iphone|ipad|ipod/.test(ua)) {
    deviceType = 'Mobile';
  } else if (/tablet|ipad/.test(ua)) {
    deviceType = 'Tablet';
  }
  
  // Browser
  let browser = 'Unknown';
  if (/chrome/.test(ua) && !/edg/.test(ua)) {
    browser = 'Chrome';
  } else if (/firefox/.test(ua)) {
    browser = 'Firefox';
  } else if (/safari/.test(ua) && !/chrome/.test(ua)) {
    browser = 'Safari';
  } else if (/edg/.test(ua)) {
    browser = 'Edge';
  } else if (/opera|opr/.test(ua)) {
    browser = 'Opera';
  }
  
  // OS
  let os = 'Unknown';
  if (/windows/.test(ua)) {
    os = 'Windows';
  } else if (/macintosh|mac os/.test(ua)) {
    os = 'MacOS';
  } else if (/linux/.test(ua)) {
    os = 'Linux';
  } else if (/android/.test(ua)) {
    os = 'Android';
  } else if (/ios|iphone|ipad/.test(ua)) {
    os = 'iOS';
  }
  
  return {
    deviceType,
    browser,
    os,
    screenSize: { width: 0, height: 0 } // Will be updated from client-side
  };
}

// Parse referrer to categorize traffic source
function parseReferrer(referrer = '') {
  if (!referrer) return 'Direct';
  
  const ref = referrer.toLowerCase();
  
  // Search engines
  if (/google/.test(ref)) return 'Google';
  if (/bing/.test(ref)) return 'Bing';
  if (/yahoo/.test(ref)) return 'Yahoo';
  if (/duckduckgo/.test(ref)) return 'DuckDuckGo';
  
  // Social media
  if (/facebook/.test(ref)) return 'Facebook';
  if (/twitter|t.co/.test(ref)) return 'Twitter';
  if (/instagram/.test(ref)) return 'Instagram';
  if (/linkedin/.test(ref)) return 'LinkedIn';
  if (/youtube/.test(ref)) return 'YouTube';
  
  // Email
  if (/mail/.test(ref)) return 'Email';
  
  return 'Other';
}

// Calculate time-based metrics
function calculateTimeMetrics(timestamps = []) {
  if (timestamps.length === 0) return { avg: 0, min: 0, max: 0 };
  
  const sorted = timestamps.sort((a, b) => a - b);
  const diffs = [];
  
  for (let i = 1; i < sorted.length; i++) {
    diffs.push(sorted[i] - sorted[i - 1]);
  }
  
  const avg = diffs.reduce((a, b) => a + b, 0) / diffs.length;
  
  return {
    avg: Math.round(avg / 1000), // in seconds
    min: Math.round(Math.min(...diffs) / 1000),
    max: Math.round(Math.max(...diffs) / 1000)
  };
}

// Format duration for display
function formatDuration(seconds) {
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
  return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
}

// Calculate funnel drop-off rates
function calculateFunnelDropOff(funnelData = []) {
  const result = [];
  
  for (let i = 0; i < funnelData.length; i++) {
    const current = funnelData[i];
    const previous = funnelData[i - 1];
    
    const step = {
      name: current.name || `Step ${i + 1}`,
      users: current.users || 0,
      conversionRate: previous 
        ? Math.round((current.users / previous.users) * 100) 
        : 100,
      dropOffRate: previous 
        ? Math.round(((previous.users - current.users) / previous.users) * 100) 
        : 0,
      dropOffCount: previous ? previous.users - current.users : 0
    };
    
    result.push(step);
  }
  
  return result;
}

// Aggregate click heatmap data
function aggregateHeatmapData(clicks = [], gridSize = 50) {
  const grid = {};
  
  clicks.forEach(click => {
    const x = Math.floor((click.coordinates?.x || 0) / gridSize) * gridSize;
    const y = Math.floor((click.coordinates?.y || 0) / gridSize) * gridSize;
    const key = `${x},${y}`;
    
    if (!grid[key]) {
      grid[key] = { x, y, count: 0, intensity: 0 };
    }
    
    grid[key].count++;
  });
  
  // Calculate intensity (0-100)
  const maxCount = Math.max(...Object.values(grid).map(g => g.count), 1);
  
  Object.values(grid).forEach(cell => {
    cell.intensity = Math.round((cell.count / maxCount) * 100);
  });
  
  return Object.values(grid);
}

// Detect anomalies in metrics
function detectAnomalies(current = 0, historical = [], threshold = 2) {
  if (historical.length < 3) return { isAnomaly: false, deviation: 0 };
  
  const avg = historical.reduce((a, b) => a + b, 0) / historical.length;
  const stdDev = Math.sqrt(
    historical.reduce((sq, n) => sq + Math.pow(n - avg, 2), 0) / historical.length
  );
  
  const deviation = Math.abs(current - avg) / stdDev;
  
  return {
    isAnomaly: deviation > threshold,
    deviation: Math.round(deviation * 100) / 100,
    direction: current > avg ? 'above' : 'below'
  };
}

// Generate cohort analysis
function generateCohorts(sessions = []) {
  const cohorts = {};
  
  sessions.forEach(session => {
    const date = new Date(session.startTime).toISOString().split('T')[0];
    
    if (!cohorts[date]) {
      cohorts[date] = { users: new Set(), returning: 0 };
    }
    
    cohorts[date].users.add(session.sessionId);
    
    // Check if returning (has previous sessions)
    const isReturning = session.journey?.length > 1 || 
                       session.pageViews > 1;
    
    if (isReturning) {
      cohorts[date].returning++;
    }
  });
  
  return Object.entries(cohorts).map(([date, data]) => ({
    date,
    newUsers: data.users.size,
    returningUsers: data.returning
  })).sort((a, b) => new Date(a.date) - new Date(b.date));
}

module.exports = {
  parseUserAgent,
  parseReferrer,
  calculateTimeMetrics,
  formatDuration,
  calculateFunnelDropOff,
  aggregateHeatmapData,
  detectAnomalies,
  generateCohorts
};
