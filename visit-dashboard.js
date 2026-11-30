/**
 * Portfolio Visit Analytics & Recruiter Dashboard
 * Target Site: https://prathameshnerkar1111.github.io/
 *
 * SETUP:
 * 1. Replace PASTE_YOUR_WEB_APP_URL_HERE below with your Google Apps Script Web App URL (ending in /exec).
 * 2. Push this file (visit-dashboard.js) to the root of your GitHub Pages repository.
 * 3. Add <script src="visit-dashboard.js"></script> right before </body> in index.html.
 * 4. Open https://prathameshnerkar1111.github.io/?dashboard=1 (or press Ctrl + Shift + A) to view analytics.
 */

(function () {
  'use strict';

  // STEP 1: Paste your deployed Google Apps Script Web App URL below
  const TRACKER_URL = 'https://script.google.com/macros/s/AKfycbxGcAHcdFzEqYt7WMpAVRQpUcTyzsVISPN0m82EUwU98yB6A6UgPONIzVqOXtL5aXV0-Q/exec';

  const params = new URLSearchParams(window.location.search);
  const isDashboardView = params.get('dashboard') === '1';

  // Persistent anonymous visitor ID for unique visitor counting
  let visitorId = localStorage.getItem('pn_visitor_id');
  if (!visitorId) {
    visitorId = 'v_' + Math.random().toString(36).substring(2, 10) + Date.now().toString(36).slice(-4);
    localStorage.setItem('pn_visitor_id', visitorId);
  }

  function isMobileDevice() {
    return /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || window.innerWidth <= 768;
  }

  function detectSource() {
    const srcParam = (params.get('src') || '').trim();
    if (srcParam) return srcParam;

    const ref = (document.referrer || '').toLowerCase();
    if (ref.includes('naukri')) return 'Naukri';
    if (ref.includes('glassdoor')) return 'Glassdoor';
    if (ref.includes('linkedin')) return 'LinkedIn';
    if (ref.includes('github')) return 'GitHub';
    if (ref.includes('google')) return 'Google Search';
    return isMobileDevice() ? 'Mobile / QR' : 'Direct';
  }

  const visitEvent = {
    timestamp: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
    visitorId: visitorId,
    source: detectSource(),
    device: isMobileDevice() ? 'Mobile' : 'Desktop',
    referrer: document.referrer || 'Direct',
    path: window.location.pathname || '/'
  };

  // Log visit once per browser session (ignore admin dashboard opens)
  if (!isDashboardView && !sessionStorage.getItem('pn_visit_logged')) {
    sessionStorage.setItem('pn_visit_logged', '1');

    // Save local backup in browser storage
    try {
      const localLogs = JSON.parse(localStorage.getItem('pn_local_visits') || '[]');
      localLogs.push(visitEvent);
      localStorage.setItem('pn_local_visits', JSON.stringify(localLogs.slice(-200)));
    } catch (e) {}

    // Send to Google Sheets via Apps Script Web App
    if (TRACKER_URL && TRACKER_URL.startsWith('http')) {
      fetch(TRACKER_URL, {
        method: 'POST',
        mode: 'no-cors',
        body: JSON.stringify(visitEvent)
      }).catch(function () {});
    }
  }

  let latestDashboardData = null;

  function injectDashboardModal() {
    if (document.getElementById('visit-dashboard-modal')) return;

    const wrapper = document.createElement('div');
    wrapper.innerHTML = `
      <div id="visit-dashboard-modal" style="display:none; position:fixed; inset:0; background:rgba(15,23,42,0.92); z-index:99999; overflow-y:auto; padding:20px; font-family:system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif; color:#f8fafc;">
        <div style="max-width:920px; margin:0 auto; background:#1e293b; border:1px solid #334155; border-radius:14px; padding:24px; box-shadow:0 25px 50px -12px rgba(0,0,0,0.6);">
          
          <!-- Header -->
          <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:12px; border-bottom:1px solid #334155; padding-bottom:16px; margin-bottom:20px;">
            <div>
              <div style="display:flex; align-items:center; gap:10px;">
                <h2 style="margin:0; font-size:1.3rem; color:#38bdf8;">Portfolio Visit Analytics</h2>
                <span id="vd-status-badge" style="font-size:0.75rem; padding:3px 10px; border-radius:999px; background:#0f172a; color:#34d399; border:1px solid #334155;">Live Sync</span>
              </div>
              <p style="margin:4px 0 0; font-size:0.85rem; color:#94a3b8;">prathameshnerkar1111.github.io &bull; Recruiter, Portal &amp; Resume QR Traffic</p>
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button id="vd-refresh-btn" style="background:#0284c7; color:#ffffff; border:none; border-radius:6px; padding:8px 14px; cursor:pointer; font-size:0.85rem; font-weight:600;">Refresh</button>
              <button id="vd-export-btn" style="background:#334155; color:#f8fafc; border:1px solid #475569; border-radius:6px; padding:8px 14px; cursor:pointer; font-size:0.85rem; font-weight:600;">Export CSV</button>
              <button id="vd-close-btn" style="background:#ef4444; color:#ffffff; border:none; border-radius:6px; padding:8px 14px; cursor:pointer; font-size:0.85rem; font-weight:600;">Close</button>
            </div>
          </div>

          <!-- KPI Cards -->
          <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(180px,1fr)); gap:14px; margin-bottom:20px;">
            <div style="background:#0f172a; padding:16px; border-radius:10px; border:1px solid #334155;">
              <div style="font-size:0.8rem; color:#94a3b8; text-transform:uppercase; letter-spacing:0.04em;">Total Visits</div>
              <div id="vd-total" style="font-size:1.85rem; font-weight:700; color:#38bdf8; margin-top:4px;">0</div>
            </div>
            <div style="background:#0f172a; padding:16px; border-radius:10px; border:1px solid #334155;">
              <div style="font-size:0.8rem; color:#94a3b8; text-transform:uppercase; letter-spacing:0.04em;">Unique Visitors</div>
              <div id="vd-unique" style="font-size:1.85rem; font-weight:700; color:#34d399; margin-top:4px;">0</div>
            </div>
            <div style="background:#0f172a; padding:16px; border-radius:10px; border:1px solid #334155;">
              <div style="font-size:0.8rem; color:#94a3b8; text-transform:uppercase; letter-spacing:0.04em;">Mobile / QR Scans</div>
              <div id="vd-mobile" style="font-size:1.85rem; font-weight:700; color:#fbbf24; margin-top:4px;">0</div>
            </div>
            <div style="background:#0f172a; padding:16px; border-radius:10px; border:1px solid #334155;">
              <div style="font-size:0.8rem; color:#94a3b8; text-transform:uppercase; letter-spacing:0.04em;">Desktop Recruiters</div>
              <div id="vd-desktop" style="font-size:1.85rem; font-weight:700; color:#a78bfa; margin-top:4px;">0</div>
            </div>
          </div>

          <!-- Source Breakdown -->
          <div style="background:#0f172a; padding:18px; border-radius:10px; border:1px solid #334155; margin-bottom:20px;">
            <h3 style="margin:0 0 14px; font-size:0.95rem; color:#e2e8f0;">Traffic by Source (Naukri, Glassdoor, LinkedIn, Resume QR)</h3>
            <div id="vd-sources" style="display:flex; flex-direction:column; gap:12px;"></div>
          </div>

          <!-- Recent Visits Table -->
          <div style="background:#0f172a; padding:18px; border-radius:10px; border:1px solid #334155; overflow-x:auto;">
            <h3 style="margin:0 0 12px; font-size:0.95rem; color:#e2e8f0;">Recent Activity Log</h3>
            <table style="width:100%; border-collapse:collapse; font-size:0.85rem; text-align:left;">
              <thead>
                <tr style="border-bottom:1px solid #334155; color:#94a3b8;">
                  <th style="padding:10px 8px;">Timestamp (IST)</th>
                  <th style="padding:10px 8px;">Source</th>
                  <th style="padding:10px 8px;">Device</th>
                  <th style="padding:10px 8px;">Referrer</th>
                  <th style="padding:10px 8px;">Path</th>
                </tr>
              </thead>
              <tbody id="vd-table-body"></tbody>
            </table>
          </div>

        </div>
      </div>
    `;
    document.body.appendChild(wrapper.firstElementChild);

    document.getElementById('vd-close-btn').addEventListener('click', function () {
      document.getElementById('visit-dashboard-modal').style.display = 'none';
    });
    document.getElementById('vd-refresh-btn').addEventListener('click', openDashboard);
    document.getElementById('vd-export-btn').addEventListener('click', exportCSV);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderDashboard(data, isLive) {
    latestDashboardData = data;
    const badge = document.getElementById('vd-status-badge');
    if (badge) {
      badge.textContent = isLive ? 'Google Sheets Live' : 'Local Browser Fallback';
      badge.style.color = isLive ? '#34d399' : '#fbbf24';
    }

    document.getElementById('vd-total').textContent = data.totalVisits || 0;
    document.getElementById('vd-unique').textContent = data.uniqueVisitors || 0;
    document.getElementById('vd-mobile').textContent = (data.deviceCounts && data.deviceCounts.Mobile) || 0;
    document.getElementById('vd-desktop').textContent = (data.deviceCounts && data.deviceCounts.Desktop) || 0;

    const sourcesEl = document.getElementById('vd-sources');
    sourcesEl.innerHTML = '';
    const entries = Object.entries(data.sourceCounts || {}).sort(function (a, b) {
      return b[1] - a[1];
    });

    if (!entries.length) {
      sourcesEl.innerHTML = '<div style="color:#64748b; font-size:0.85rem;">No visits recorded yet.</div>';
    } else {
      const maxVal = entries[0][1] || 1;
      entries.forEach(function (pair) {
        const label = pair[0];
        const count = pair[1];
        const pct = Math.max(4, Math.round((count / maxVal) * 100));
        const row = document.createElement('div');
        row.innerHTML = `
          <div style="display:flex; justify-content:space-between; font-size:0.85rem; margin-bottom:4px;">
            <span style="font-weight:500; color:#f1f5f9;">${escapeHtml(label)}</span>
            <span style="color:#38bdf8; font-weight:700;">${count}</span>
          </div>
          <div style="background:#1e293b; height:8px; border-radius:4px; overflow:hidden;">
            <div style="width:${pct}%; background:linear-gradient(90deg,#0284c7,#38bdf8); height:100%;"></div>
          </div>
        `;
        sourcesEl.appendChild(row);
      });
    }

    const tbody = document.getElementById('vd-table-body');
    const recent = data.recent || [];
    if (!recent.length) {
      tbody.innerHTML = '<tr><td colspan="5" style="padding:12px 8px; color:#64748b;">No recent activity rows available.</td></tr>';
    } else {
      tbody.innerHTML = recent.map(function (r) {
        return `
          <tr style="border-bottom:1px solid #1e293b;">
            <td style="padding:10px 8px; white-space:nowrap;">${escapeHtml(r.timestamp)}</td>
            <td style="padding:10px 8px; color:#38bdf8; font-weight:600;">${escapeHtml(r.source)}</td>
            <td style="padding:10px 8px;">${escapeHtml(r.device)}</td>
            <td style="padding:10px 8px; color:#94a3b8; max-width:240px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(r.referrer)}</td>
            <td style="padding:10px 8px; color:#cbd5e1;">${escapeHtml(r.path || '/')}</td>
          </tr>
        `;
      }).join('');
    }
  }

  function getLocalFallbackData() {
    const local = JSON.parse(localStorage.getItem('pn_local_visits') || '[]');
    const sourceCounts = {};
    const deviceCounts = { Mobile: 0, Desktop: 0 };
    local.forEach(function (r) {
      sourceCounts[r.source] = (sourceCounts[r.source] || 0) + 1;
      if (r.device === 'Mobile') deviceCounts.Mobile++;
      else deviceCounts.Desktop++;
    });
    return {
      totalVisits: local.length,
      uniqueVisitors: new Set(local.map(function (r) { return r.visitorId; })).size,
      sourceCounts: sourceCounts,
      deviceCounts: deviceCounts,
      recent: local.slice(-20).reverse()
    };
  }

  async function openDashboard() {
    injectDashboardModal();
    document.getElementById('visit-dashboard-modal').style.display = 'block';

    if (TRACKER_URL && TRACKER_URL.startsWith('http')) {
      try {
        const res = await fetch(TRACKER_URL);
        const data = await res.json();
        renderDashboard(data, true);
        return;
      } catch (e) {}
    }
    renderDashboard(getLocalFallbackData(), false);
  }

  function exportCSV() {
    if (!latestDashboardData || !latestDashboardData.recent) return;
    const rows = [['Timestamp (IST)', 'VisitorID', 'Source', 'Device', 'Referrer', 'Path']];
    latestDashboardData.recent.forEach(function (r) {
      rows.push([
        r.timestamp || '',
        r.visitorId || '',
        r.source || '',
        r.device || '',
        r.referrer || '',
        r.path || '/'
      ]);
    });
    const csvContent = rows.map(function (row) {
      return row.map(function (cell) {
        return '"' + String(cell).replace(/"/g, '""') + '"';
      }).join(',');
    }).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'portfolio_visits_' + new Date().toISOString().slice(0, 10) + '.csv';
    link.click();
  }

  function init() {
    if (isDashboardView) {
      openDashboard();
    }
    document.addEventListener('keydown', function (e) {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        openDashboard();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
