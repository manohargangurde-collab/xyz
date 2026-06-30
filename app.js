/* ===== Sai Ashirwad Fabrication ERP — Application Logic ===== */

const app = {
    currentPage: 'dashboard',
    currentModal: null,
    editingId: null,
    chartInstances: { revenue: null, leads: null },
    data: {
        leads: [],
        quotations: [],
        orders: [],
        designs: [],
        purchaseOrders: [],
        jobCards: [],
        qualityChecks: [],
        dispatches: [],
        invoices: [],
        serviceTickets: [],
        activities: []
    },

    // ===== INIT =====
    init() {
        this.loadData();
        this.bindEvents();
        this.renderAll();
        this.updateDashboard();
        this.setDate();
        this.loadTheme();
        // Seed demo data if empty
        if (this.data.leads.length === 0) this.seedDemoData();
    },

    // ===== PERSISTENCE =====
    saveData() {
        localStorage.setItem('saiErpData', JSON.stringify(this.data));
    },
    loadData() {
        const d = localStorage.getItem('saiErpData');
        if (d) this.data = JSON.parse(d);
    },

    // ===== EVENTS =====
    bindEvents() {
        // Navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', e => {
                e.preventDefault();
                this.navigate(link.dataset.page);
            });
        });
        // Sidebar toggle
        document.getElementById('sidebarToggle').addEventListener('click', () => {
            document.getElementById('sidebar').classList.toggle('collapsed');
        });
        // Mobile toggle
        document.getElementById('mobileToggle').addEventListener('click', () => {
            document.getElementById('sidebar').classList.toggle('mobile-open');
        });
        // Theme toggle
        document.getElementById('themeToggle').addEventListener('click', () => this.toggleTheme());
        // Modal close on overlay click
        document.getElementById('modalOverlay').addEventListener('click', e => {
            if (e.target === e.currentTarget) this.closeModal();
        });
        // Escape key
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape') this.closeModal();
        });
        // Pipeline stage clicks
        document.querySelectorAll('.pipeline-stage').forEach(s => {
            s.addEventListener('click', () => this.navigate(s.dataset.stage));
        });
        // Global search
        document.getElementById('globalSearch').addEventListener('input', e => {
            this.globalSearch(e.target.value);
        });
    },

    // ===== NAVIGATION =====
    navigate(page) {
        this.currentPage = page;
        document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
        document.getElementById('page-' + page).classList.add('active');
        document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
        document.querySelector(`.nav-link[data-page="${page}"]`).classList.add('active');
        document.getElementById('sidebar').classList.remove('mobile-open');
    },

    // ===== DATE =====
    setDate() {
        const now = new Date();
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        document.getElementById('currentDate').textContent = now.toLocaleDateString('en-IN', options);
    },

    // ===== THEME =====
    toggleTheme() {
        const isDark = !document.body.hasAttribute('data-theme');
        if (isDark) {
            document.body.setAttribute('data-theme', 'light');
            localStorage.setItem('saiErpTheme', 'light');
        } else {
            document.body.removeAttribute('data-theme');
            localStorage.setItem('saiErpTheme', 'dark');
        }
        const icon = document.querySelector('#themeToggle .material-icons-round');
        icon.textContent = isDark ? 'light_mode' : 'dark_mode';
        this.updateCharts();
    },
    loadTheme() {
        const t = localStorage.getItem('saiErpTheme');
        if (t === 'light') {
            document.body.setAttribute('data-theme', 'light');
            document.querySelector('#themeToggle .material-icons-round').textContent = 'light_mode';
        }
    },

    // ===== ID GENERATORS =====
    genId(prefix) {
        return prefix + '-' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substring(2, 5).toUpperCase();
    },

    // ===== TOAST =====
    toast(message, type = 'success') {
        const icons = { success: 'check_circle', error: 'error', info: 'info' };
        const container = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `<span class="material-icons-round">${icons[type]}</span><span>${message}</span>`;
        container.appendChild(toast);
        setTimeout(() => { toast.classList.add('toast-out'); setTimeout(() => toast.remove(), 300); }, 3000);
    },

    // ===== ACTIVITY LOG =====
    addActivity(text, color = 'blue') {
        this.data.activities.unshift({ text, color, time: new Date().toISOString() });
        if (this.data.activities.length > 50) this.data.activities.length = 50;
        this.saveData();
        this.renderActivities();
    },

    renderActivities() {
        const container = document.getElementById('recentActivity');
        if (this.data.activities.length === 0) {
            container.innerHTML = '<div class="empty-state"><span class="material-icons-round">inbox</span><p>No recent activity</p></div>';
            return;
        }
        container.innerHTML = this.data.activities.slice(0, 10).map(a => {
            const time = this.timeAgo(a.time);
            return `<div class="activity-item"><div class="activity-dot ${a.color}"></div><div><div class="activity-text">${a.text}</div><span class="activity-time">${time}</span></div></div>`;
        }).join('');
    },

    timeAgo(iso) {
        const diff = Date.now() - new Date(iso).getTime();
        const mins = Math.floor(diff / 60000);
        if (mins < 1) return 'Just now';
        if (mins < 60) return mins + 'm ago';
        const hrs = Math.floor(mins / 60);
        if (hrs < 24) return hrs + 'h ago';
        return Math.floor(hrs / 24) + 'd ago';
    },

    // ===== GLOBAL SEARCH =====
    globalSearch(query) {
        if (!query.trim()) { this.renderAll(); return; }
        const q = query.toLowerCase();
        // Simple: highlight matching items in each module
        // For now just filter the current page table
    },

    // ===== DASHBOARD =====
    updateDashboard() {
        const d = this.data;
        document.getElementById('kpi-leads').textContent = d.leads.filter(l => l.status !== 'Converted' && l.status !== 'Lost').length;
        document.getElementById('kpi-orders').textContent = d.orders.filter(o => o.status !== 'Completed' && o.status !== 'Cancelled').length;
        document.getElementById('kpi-production').textContent = d.jobCards.filter(j => j.status === 'In Progress').length;

        const totalRevenue = d.invoices.reduce((sum, inv) => sum + (parseFloat(inv.paid) || 0), 0);
        document.getElementById('kpi-revenue').textContent = '₹' + this.formatNum(totalRevenue);

        // Pipeline counts
        document.getElementById('pipe-leads').textContent = d.leads.length;
        document.getElementById('pipe-quotation').textContent = d.quotations.length;
        document.getElementById('pipe-orders').textContent = d.orders.length;
        document.getElementById('pipe-design').textContent = d.designs.length;
        document.getElementById('pipe-purchase').textContent = d.purchaseOrders.length;
        document.getElementById('pipe-production').textContent = d.jobCards.length;
        document.getElementById('pipe-quality').textContent = d.qualityChecks.length;
        document.getElementById('pipe-dispatch').textContent = d.dispatches.length;
        document.getElementById('pipe-billing').textContent = d.invoices.length;

        // Badge
        const badgeLeads = document.getElementById('badge-leads');
        if (badgeLeads) badgeLeads.textContent = d.leads.filter(l => l.status === 'New').length;

        this.renderActivities();
        this.updateCharts();
    },

    updateCharts() {
        if (typeof Chart === 'undefined') return;

        const isDark = !document.body.hasAttribute('data-theme');
        const textColor = isDark ? '#e8eaed' : '#5a6072';
        const gridColor = isDark ? '#2a344a' : '#e2e5ea';

        // Revenue Chart (Line)
        const revCtx = document.getElementById('revenueChart');
        if (revCtx) {
            if (this.chartInstances.revenue) this.chartInstances.revenue.destroy();

            // Mock historical data + current total
            const months = ['Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'];
            const currentTotal = this.data.invoices.reduce((sum, inv) => sum + parseFloat(inv.amount || 0), 0);
            const revData = [120000, 150000, 135000, 180000, 210000, currentTotal > 0 ? currentTotal : 250000];

            this.chartInstances.revenue = new Chart(revCtx, {
                type: 'line',
                data: {
                    labels: months,
                    datasets: [{
                        label: 'Revenue (₹)',
                        data: revData,
                        borderColor: '#6c5ce7',
                        backgroundColor: 'rgba(108, 92, 231, 0.15)',
                        borderWidth: 3,
                        pointBackgroundColor: '#a29bfe',
                        fill: true,
                        tension: 0.4
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: {
                        y: { 
                            beginAtZero: true, 
                            grid: { color: gridColor },
                            ticks: { color: textColor, callback: (val) => '₹' + this.formatNum(val) }
                        },
                        x: {
                            grid: { display: false },
                            ticks: { color: textColor }
                        }
                    }
                }
            });
        }

        // Leads Chart (Doughnut)
        const leadsCtx = document.getElementById('leadsChart');
        if (leadsCtx) {
            if (this.chartInstances.leads) this.chartInstances.leads.destroy();

            const prodCounts = {};
            this.data.leads.forEach(l => {
                const type = l.productType || 'Other';
                prodCounts[type] = (prodCounts[type] || 0) + 1;
            });
            const labels = Object.keys(prodCounts);
            const data = Object.values(prodCounts);

            this.chartInstances.leads = new Chart(leadsCtx, {
                type: 'doughnut',
                data: {
                    labels: labels.length ? labels : ['No Data'],
                    datasets: [{
                        data: data.length ? data : [1],
                        backgroundColor: ['#6c5ce7', '#00cec9', '#fdcb6e', '#ff6b6b', '#74b9ff', '#e17055'],
                        borderWidth: 0,
                        hoverOffset: 4
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { position: 'right', labels: { color: textColor, padding: 20, usePointStyle: true, boxWidth: 8 } }
                    },
                    cutout: '70%'
                }
            });
        }
    },

    formatNum(n) {
        if (n >= 100000) return (n / 100000).toFixed(1) + 'L';
        if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
        return n.toLocaleString('en-IN');
    },

    // ===== RENDER ALL =====
    renderAll() {
        this.renderLeads();
        this.renderQuotations();
        this.renderOrders();
        this.renderDesigns();
        this.renderPurchaseOrders();
        this.renderProduction();
        this.renderQuality();
        this.renderDispatches();
        this.renderBilling();
        this.renderService();
        this.renderReports();
        this.updateDashboard();
    },

    // ===== STATUS HELPER =====
    statusBadge(status) {
        const cls = 'status-' + status.toLowerCase().replace(/\s+/g, '');
        return `<span class="status ${cls}">${status}</span>`;
    },

    actionBtns(type, id, extra = '') {
        return `<div class="action-btns">
            ${extra}
            <button class="btn-icon" title="Edit" onclick="app.editItem('${type}','${id}')"><span class="material-icons-round">edit</span></button>
            <button class="btn-icon" title="Delete" onclick="app.deleteItem('${type}','${id}')"><span class="material-icons-round">delete</span></button>
        </div>`;
    },

    // ===== LEADS =====
    renderLeads() {
        const statusF = document.getElementById('leadStatusFilter')?.value || '';
        const productF = document.getElementById('leadProductFilter')?.value || '';
        let items = this.data.leads;
        if (statusF) items = items.filter(l => l.status === statusF);
        if (productF) items = items.filter(l => l.productType === productF);

        const tbody = document.querySelector('#leadsTable tbody');
        if (items.length === 0) { tbody.innerHTML = '<tr><td colspan="7" class="empty-state">No leads found</td></tr>'; return; }
        tbody.innerHTML = items.map(l => `<tr>
            <td><strong>${l.id}</strong></td><td>${l.clientName || l.customerName || '—'}</td><td>${l.siteLocation || '—'}</td>
            <td>${l.businessType || '—'}</td><td>${l.requirementType || l.productType || '—'}</td><td>${l.enquiryDate || l.inquiryDate || '—'}</td>
            <td>${l.generator || '—'}</td><td>${l.revisionNo || '0'}</td><td>${this.statusBadge(l.status)}</td>
            <td>${this.actionBtns('lead', l.id, `<button class="btn-icon" title="Print Enquiry" onclick="app.printLead('${l.id}')"><span class="material-icons-round">print</span></button>`)}</td>
        </tr>`).join('');
    },

    // ===== QUOTATIONS =====
    renderQuotations() {
        const statusF = document.getElementById('quotationStatusFilter')?.value || '';
        let items = this.data.quotations;
        if (statusF) items = items.filter(q => q.status === statusF);

        const tbody = document.querySelector('#quotationsTable tbody');
        if (items.length === 0) { tbody.innerHTML = '<tr><td colspan="8" class="empty-state">No quotations found</td></tr>'; return; }
        tbody.innerHTML = items.map(q => `<tr>
            <td><strong>${q.id}</strong></td><td>${q.customer}</td><td>${q.product}</td>
            <td>₹${parseFloat(q.materialCost).toLocaleString('en-IN')}</td>
            <td>₹${parseFloat(q.labourCost).toLocaleString('en-IN')}</td>
            <td><strong>₹${parseFloat(q.total).toLocaleString('en-IN')}</strong></td>
            <td>${this.statusBadge(q.status)}</td>
            <td>${this.actionBtns('quotation', q.id, `<button class="btn-icon" title="Print Estimate" onclick="app.printQuotation('${q.id}')"><span class="material-icons-round">print</span></button>`)}</td>
        </tr>`).join('');
    },

    // ===== ORDERS =====
    renderOrders() {
        const statusF = document.getElementById('orderStatusFilter')?.value || '';
        let items = this.data.orders;
        if (statusF) items = items.filter(o => o.status === statusF);

        const tbody = document.querySelector('#ordersTable tbody');
        if (items.length === 0) { tbody.innerHTML = '<tr><td colspan="9" class="empty-state">No orders found</td></tr>'; return; }
        tbody.innerHTML = items.map(o => `<tr>
            <td><strong>${o.id}</strong></td><td>${o.customer}</td><td>${o.product}</td>
            <td>₹${parseFloat(o.orderValue).toLocaleString('en-IN')}</td>
            <td>₹${parseFloat(o.advance).toLocaleString('en-IN')}</td>
            <td>${o.paymentTerms}</td><td>${o.deliveryDate}</td>
            <td>${this.statusBadge(o.status)}</td>
            <td>${this.actionBtns('order', o.id)}</td>
        </tr>`).join('');
    },

    // ===== DESIGNS =====
    renderDesigns() {
        const tbody = document.querySelector('#designsTable tbody');
        const items = this.data.designs;
        if (items.length === 0) { tbody.innerHTML = '<tr><td colspan="7" class="empty-state">No design entries found</td></tr>'; return; }
        tbody.innerHTML = items.map(d => `<tr>
            <td><strong>${d.id}</strong></td><td>${d.orderId}</td>
            <td>${this.statusBadge(d.drawingStatus)}</td>
            <td>${this.statusBadge(d.bomStatus)}</td>
            <td>${d.planDate}</td><td>${this.statusBadge(d.status)}</td>
            <td>${this.actionBtns('design', d.id)}</td>
        </tr>`).join('');
    },

    // ===== PURCHASE ORDERS =====
    renderPurchaseOrders() {
        const statusF = document.getElementById('poStatusFilter')?.value || '';
        let items = this.data.purchaseOrders;
        if (statusF) items = items.filter(p => p.status === statusF);

        const tbody = document.querySelector('#purchaseTable tbody');
        if (items.length === 0) { tbody.innerHTML = '<tr><td colspan="9" class="empty-state">No purchase orders found</td></tr>'; return; }
        tbody.innerHTML = items.map(p => `<tr>
            <td><strong>${p.id}</strong></td><td>${p.supplier}</td><td>${p.material}</td>
            <td>${p.qty}</td><td>₹${parseFloat(p.rate).toLocaleString('en-IN')}</td>
            <td>₹${(p.qty * p.rate).toLocaleString('en-IN')}</td>
            <td>${p.grn || '—'}</td><td>${this.statusBadge(p.status)}</td>
            <td>${this.actionBtns('purchaseOrder', p.id)}</td>
        </tr>`).join('');
    },

    // ===== PRODUCTION =====
    renderProduction() {
        const tbody = document.querySelector('#productionTable tbody');
        const items = this.data.jobCards;
        if (items.length === 0) { tbody.innerHTML = '<tr><td colspan="8" class="empty-state">No job cards found</td></tr>'; return; }
        const stages = ['Raw Material Issue','Cutting','Bending','Welding','Grinding','Painting','Assembly'];
        tbody.innerHTML = items.map(j => {
            const stageIdx = stages.indexOf(j.currentStage);
            const pct = Math.round(((stageIdx + 1) / stages.length) * 100);
            return `<tr>
                <td><strong>${j.id}</strong></td><td>${j.orderId}</td><td>${j.product}</td>
                <td>${j.worker}</td><td>${j.currentStage}</td>
                <td><div class="progress-bar"><div class="fill" style="width:${pct}%"></div></div></td>
                <td>${this.statusBadge(j.status)}</td>
                <td>${this.actionBtns('jobcard', j.id)}</td>
            </tr>`;
        }).join('');
    },

    // ===== QUALITY =====
    renderQuality() {
        const tbody = document.querySelector('#qualityTable tbody');
        const items = this.data.qualityChecks;
        if (items.length === 0) { tbody.innerHTML = '<tr><td colspan="9" class="empty-state">No QC entries found</td></tr>'; return; }
        tbody.innerHTML = items.map(q => `<tr>
            <td><strong>${q.id}</strong></td><td>${q.jobCardId}</td>
            <td>${this.statusBadge(q.dimension)}</td>
            <td>${this.statusBadge(q.welding)}</td>
            <td>${this.statusBadge(q.surface)}</td>
            <td>${this.statusBadge(q.result)}</td>
            <td>${q.rework ? 'Yes' : 'No'}</td>
            <td>${this.statusBadge(q.status)}</td>
            <td>${this.actionBtns('qcEntry', q.id)}</td>
        </tr>`).join('');
    },

    // ===== DISPATCHES =====
    renderDispatches() {
        const tbody = document.querySelector('#dispatchTable tbody');
        const items = this.data.dispatches;
        if (items.length === 0) { tbody.innerHTML = '<tr><td colspan="8" class="empty-state">No dispatches found</td></tr>'; return; }
        tbody.innerHTML = items.map(d => `<tr>
            <td><strong>${d.id}</strong></td><td>${d.orderId}</td><td>${d.customer}</td>
            <td>${d.packDate}</td><td>${d.challanNo}</td><td>${d.transporter}</td>
            <td>${this.statusBadge(d.status)}</td>
            <td>${this.actionBtns('dispatch', d.id)}</td>
        </tr>`).join('');
    },

    // ===== BILLING =====
    renderBilling() {
        const tbody = document.querySelector('#billingTable tbody');
        const items = this.data.invoices;
        if (items.length === 0) { tbody.innerHTML = '<tr><td colspan="9" class="empty-state">No invoices found</td></tr>'; return; }
        tbody.innerHTML = items.map(inv => {
            const gst = parseFloat(inv.amount) * 0.18;
            const total = parseFloat(inv.amount) + gst;
            return `<tr>
                <td><strong>${inv.id}</strong></td><td>${inv.orderId}</td><td>${inv.customer}</td>
                <td>₹${parseFloat(inv.amount).toLocaleString('en-IN')}</td>
                <td>₹${gst.toLocaleString('en-IN')}</td>
                <td><strong>₹${total.toLocaleString('en-IN')}</strong></td>
                <td>₹${parseFloat(inv.paid).toLocaleString('en-IN')}</td>
                <td>${this.statusBadge(inv.status)}</td>
                <td>${this.actionBtns('invoice', inv.id)}</td>
            </tr>`;
        }).join('');

        // Summary
        const totalInv = items.reduce((s, i) => s + parseFloat(i.amount) * 1.18, 0);
        const totalRec = items.reduce((s, i) => s + parseFloat(i.paid || 0), 0);
        const totalGst = items.reduce((s, i) => s + parseFloat(i.amount) * 0.18, 0);
        document.getElementById('totalInvoiced').textContent = '₹' + Math.round(totalInv).toLocaleString('en-IN');
        document.getElementById('totalReceived').textContent = '₹' + Math.round(totalRec).toLocaleString('en-IN');
        document.getElementById('totalPending').textContent = '₹' + Math.round(totalInv - totalRec).toLocaleString('en-IN');
        document.getElementById('totalGST').textContent = '₹' + Math.round(totalGst).toLocaleString('en-IN');
    },

    // ===== SERVICE =====
    renderService() {
        const tbody = document.querySelector('#serviceTable tbody');
        const items = this.data.serviceTickets;
        if (items.length === 0) { tbody.innerHTML = '<tr><td colspan="8" class="empty-state">No service tickets found</td></tr>'; return; }
        tbody.innerHTML = items.map(s => `<tr>
            <td><strong>${s.id}</strong></td><td>${s.customer}</td><td>${s.type}</td>
            <td>${s.description}</td><td>${this.statusBadge(s.priority)}</td>
            <td>${s.resolution || '—'}</td><td>${this.statusBadge(s.status)}</td>
            <td>${this.actionBtns('serviceTicket', s.id)}</td>
        </tr>`).join('');
    },

    // ===== REPORTS =====
    currentReportTab: 'summary',
    
    switchReportTab(tab) {
        this.currentReportTab = tab;
        document.querySelectorAll('#page-reports .tab-btn').forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('onclick').includes(`('${tab}')`));
        });
        this.renderReports();
    },

    renderReports() {
        const area = document.getElementById('reportContentArea');
        if (!area) return;
        const d = this.data;

        // Apply filters (basic mock implementation)
        const cFilter = document.getElementById('repClientFilter')?.value.toLowerCase() || '';
        const filterData = (arr, clientField='customer') => {
            if (!cFilter) return arr;
            return arr.filter(x => (x[clientField]||'').toLowerCase().includes(cFilter));
        };

        if (this.currentReportTab === 'summary') {
            const totalRev = d.invoices.reduce((s, i) => s + (parseFloat(i.amount) || 0), 0);
            const openLeads = d.leads.filter(l => l.status !== 'Converted' && l.status !== 'Lost').length;
            
            area.innerHTML = `
                <div class="kpi-grid">
                    <div class="kpi-card"><span class="material-icons-round kpi-icon text-primary">request_quote</span><div class="kpi-info"><h3>Total Revenue</h3><p>₹${this.formatNum(totalRev)}</p></div></div>
                    <div class="kpi-card"><span class="material-icons-round kpi-icon text-success">shopping_cart</span><div class="kpi-info"><h3>Confirmed Orders</h3><p>${d.orders.length}</p></div></div>
                    <div class="kpi-card"><span class="material-icons-round kpi-icon text-warning">people_alt</span><div class="kpi-info"><h3>Active Enquiries</h3><p>${openLeads}</p></div></div>
                    <div class="kpi-card"><span class="material-icons-round kpi-icon text-danger">support_agent</span><div class="kpi-info"><h3>Pending Tickets</h3><p>${d.serviceTickets.length}</p></div></div>
                </div>
                <div class="card" style="margin-top: 20px;">
                    <div class="card-header"><h3>Recent System Activity</h3></div>
                    <div class="table-wrap"><table class="data-table">
                        <thead><tr><th>Module</th><th>Description</th><th>Timestamp</th></tr></thead>
                        <tbody>
                            ${(this.activities||[]).slice(-10).reverse().map(act => `<tr><td><span class="status bg-${act.color}">${act.color.toUpperCase()} Module</span></td><td>${act.text}</td><td>${this.timeAgo(act.time)}</td></tr>`).join('') || '<tr><td colspan="3">No activity logged</td></tr>'}
                        </tbody>
                    </table></div>
                </div>
            `;
        } else if (this.currentReportTab === 'leads') {
            const items = filterData(d.leads, 'clientName');
            
            // Calculate KPI metrics
            const total = items.length;
            const newLeads = items.filter(l => l.status === 'New').length;
            const converted = items.filter(l => l.status === 'Converted').length;
            const lost = items.filter(l => l.status === 'Lost').length;
            const pending = total - converted - lost;
            const convRate = total ? Math.round((converted / total) * 100) : 0;

            // Group by Generator (Salesperson/Source)
            const gens = {};
            items.forEach(l => {
                const g = l.generator || 'Direct/Website';
                if(!gens[g]) gens[g] = {total:0, conv:0, pending:0};
                gens[g].total++;
                if(l.status === 'Converted') gens[g].conv++;
                else if(l.status !== 'Lost') gens[g].pending++;
            });

            // Group by Business Type
            const bTypes = {};
            items.forEach(l => {
                const t = l.businessType || 'Other';
                bTypes[t] = (bTypes[t]||0) + 1;
            });

            // Status Breakdown
            const statuses = { New:0, Contacted:0, Qualified:0, 'Proposal Sent':0, Converted:0, Lost:0 };
            items.forEach(l => {
                const s = l.status || 'New';
                if(statuses[s] !== undefined) statuses[s]++;
                else statuses[s] = 1;
            });
            
            const topSource = Object.keys(gens).length ? Object.keys(gens).reduce((a,b)=>gens[a].total > gens[b].total ? a : b) : 'N/A';
            const topIndustry = Object.keys(bTypes).length ? Object.keys(bTypes).reduce((a,b)=>bTypes[a] > bTypes[b] ? a : b) : 'N/A';
            const bestConvSource = Object.keys(gens).length ? Object.keys(gens).reduce((a,b)=>(gens[a].conv/(gens[a].total||1)) > (gens[b].conv/(gens[b].total||1)) ? a : b) : 'N/A';

            area.innerHTML = `
                <div class="kpi-grid">
                    <div class="kpi-card"><div class="kpi-info"><h3>Total Leads</h3><p>${total}</p></div></div>
                    <div class="kpi-card"><div class="kpi-info"><h3>New Leads</h3><p>${newLeads}</p></div></div>
                    <div class="kpi-card"><div class="kpi-info"><h3>Converted</h3><p class="text-success" style="color:var(--success)">${converted}</p></div></div>
                    <div class="kpi-card"><div class="kpi-info"><h3>Pending</h3><p class="text-warning" style="color:var(--warning)">${pending}</p></div></div>
                    <div class="kpi-card"><div class="kpi-info"><h3>Lost/Rejected</h3><p class="text-danger" style="color:var(--danger)">${lost}</p></div></div>
                    <div class="kpi-card"><div class="kpi-info"><h3>Conversion Rate</h3><p style="color:var(--info)">${convRate}%</p></div></div>
                </div>

                <div style="display:grid; grid-template-columns:1fr 1fr; gap:20px; margin-top:20px;">
                    <div class="card">
                        <div class="card-header"><h3>Lead Pipeline (Funnel)</h3></div>
                        <div class="table-wrap"><table class="data-table">
                            <thead><tr><th>Status Category</th><th>Total Count</th><th>% of Total Base</th></tr></thead>
                            <tbody>
                                ${Object.keys(statuses).filter(s => statuses[s] > 0).map(s => `<tr><td><strong>${s}</strong></td><td>${statuses[s]}</td><td>${total ? Math.round((statuses[s]/total)*100) : 0}%</td></tr>`).join('') || '<tr><td colspan="3">No records</td></tr>'}
                            </tbody>
                        </table></div>
                    </div>
                    
                    <div class="card">
                        <div class="card-header"><h3>Salesperson & Source Analysis</h3></div>
                        <div class="table-wrap"><table class="data-table">
                            <thead><tr><th>Source / Salesperson</th><th>Total Assigned</th><th>Converted</th><th>Win Rate</th></tr></thead>
                            <tbody>
                                ${Object.keys(gens).sort((a,b)=>gens[b].total - gens[a].total).map(g => `<tr><td>${g}</td><td>${gens[g].total}</td><td>${gens[g].conv}</td><td>${Math.round((gens[g].conv/gens[g].total)*100)}%</td></tr>`).join('') || '<tr><td colspan="4">No assignment records</td></tr>'}
                            </tbody>
                        </table></div>
                    </div>
                </div>

                <div style="display:grid; grid-template-columns:1fr 1fr; gap:20px; margin-top:20px;">
                    <div class="card">
                        <div class="card-header"><h3>Top Analytics Intelligence</h3></div>
                        <div style="padding:24px; font-size:15px; line-height: 1.8;">
                            <div style="display:flex; justify-content:space-between; border-bottom:1px solid var(--border); padding-bottom:10px; margin-bottom:10px;">
                                <span style="color:var(--text-muted); font-weight:500;">Highest Volume Source/Person:</span>
                                <span style="font-weight:bold; color:var(--text-primary); text-align:right;">${topSource}</span>
                            </div>
                            <div style="display:flex; justify-content:space-between; border-bottom:1px solid var(--border); padding-bottom:10px; margin-bottom:10px;">
                                <span style="color:var(--text-muted); font-weight:500;">Most Efficient Converter (Salesperson):</span>
                                <span style="font-weight:bold; color:var(--success); text-align:right;">${bestConvSource}</span>
                            </div>
                            <div style="display:flex; justify-content:space-between; border-bottom:1px solid var(--border); padding-bottom:10px; margin-bottom:10px;">
                                <span style="color:var(--text-muted); font-weight:500;">Dominant Market / Business Type:</span>
                                <span style="font-weight:bold; color:var(--accent); text-align:right;">${topIndustry}</span>
                            </div>
                            <div style="display:flex; justify-content:space-between; padding-top:5px;">
                                <span style="color:var(--text-muted); font-weight:500;">Average Conversion Success Rate:</span>
                                <span style="font-weight:bold; color:var(--info); font-size: 18px; text-align:right;">${convRate}%</span>
                            </div>
                        </div>
                    </div>
                    
                    <div class="card">
                        <div class="card-header"><h3>Client / Business Type Breakdown</h3></div>
                        <div class="table-wrap"><table class="data-table">
                            <thead><tr><th>Business Industry / Type</th><th>Audience Size</th></tr></thead>
                            <tbody>
                                ${Object.keys(bTypes).sort((a,b)=>bTypes[b]-bTypes[a]).map(b => `<tr><td>${b}</td><td>${bTypes[b]} Leads</td></tr>`).join('') || '<tr><td colspan="2">No industry categorization</td></tr>'}
                            </tbody>
                        </table></div>
                    </div>
                </div>

                <div class="card" style="margin-top: 20px;">
                    <div class="card-header" style="background-color: rgba(255, 107, 107, 0.05);">
                        <h3>Lead Aging Report (Pending action > 5 days)</h3>
                    </div>
                    <div class="table-wrap"><table class="data-table">
                        <thead><tr><th>Lead ID</th><th>Client Profile</th><th>Date Logged</th><th>Days Aging</th><th>Primary Handler</th><th>Status Stage</th></tr></thead>
                        <tbody>${items.filter(l=>l.status!=='Converted'&&l.status!=='Lost').map(l => {
                            const enqStr = l.enquiryDate || l.inquiryDate;
                            const days = enqStr ? Math.floor((new Date() - new Date(enqStr)) / (1000 * 60 * 60 * 24)) : 0;
                            return days > 5 ? `<tr><td><strong>${l.id}</strong></td><td>${l.clientName || l.customerName || '—'}</td><td>${enqStr}</td><td><span style="color:var(--danger); font-weight:bold;">${days} Days Overdue</span></td><td>${l.generator||'—'}</td><td><span class="status bg-warning">${l.status}</span></td></tr>` : '';
                        }).join('') || '<tr><td colspan="6" style="padding:30px; text-align:center; color:var(--success); font-weight:bold;">No severely aged leads currently pending action. Excellent workflow!</td></tr>'}</tbody>
                    </table></div>
                </div>
            `;
        } else if (this.currentReportTab === 'quotations') {
            const items = filterData(d.quotations, 'customer');
            area.innerHTML = `
                <div class="kpi-grid">
                    <div class="kpi-card"><div class="kpi-info"><h3>Total Estimates</h3><p>${items.length}</p></div></div>
                    <div class="kpi-card"><div class="kpi-info"><h3>Total Value</h3><p>₹${this.formatNum(items.reduce((s,i)=>s+(i.total||0),0))}</p></div></div>
                    <div class="kpi-card"><div class="kpi-info"><h3>Approved</h3><p>${items.filter(i=>i.status==='Approved').length}</p></div></div>
                </div>
                <div class="card" style="margin-top: 20px;"><div class="table-wrap"><table class="data-table">
                    <thead><tr><th>Estimate ID</th><th>Client</th><th>Value (₹)</th><th>Status</th></tr></thead>
                    <tbody>${items.map(i => `<tr><td>${i.id}</td><td>${i.customer}</td><td>₹${(i.total||0).toLocaleString('en-IN')}</td><td>${i.status}</td></tr>`).join('') || '<tr><td colspan="4">No data matching filters</td></tr>'}</tbody>
                </table></div></div>
            `;
        } else if (this.currentReportTab === 'orders') {
            const items = filterData(d.orders, 'customer');
            area.innerHTML = `
                <div class="kpi-grid">
                    <div class="kpi-card"><div class="kpi-info"><h3>Total Orders</h3><p>${items.length}</p></div></div>
                    <div class="kpi-card"><div class="kpi-info"><h3>Total Order Value</h3><p>₹${this.formatNum(items.reduce((s,i)=>s+(parseFloat(i.orderValue)||0),0))}</p></div></div>
                    <div class="kpi-card"><div class="kpi-info"><h3>Pending Delivery</h3><p>${items.filter(i=>i.status==='Pending').length}</p></div></div>
                </div>
                <div class="card" style="margin-top: 20px;"><div class="table-wrap"><table class="data-table">
                    <thead><tr><th>Order ID</th><th>Client</th><th>Value (₹)</th><th>Delivery Date</th><th>Status</th></tr></thead>
                    <tbody>${items.map(i => `<tr><td>${i.id}</td><td>${i.customer}</td><td>₹${parseFloat(i.orderValue||0).toLocaleString('en-IN')}</td><td>${i.deliveryDate}</td><td>${i.status}</td></tr>`).join('') || '<tr><td colspan="5">No data matching filters</td></tr>'}</tbody>
                </table></div></div>
            `;
        } else if (this.currentReportTab === 'production') {
            const items = filterData(d.jobCards, 'worker'); // Mock filter for production
            area.innerHTML = `
                <div class="kpi-grid">
                    <div class="kpi-card"><div class="kpi-info"><h3>Total Job Cards</h3><p>${items.length}</p></div></div>
                    <div class="kpi-card"><div class="kpi-info"><h3>WIP (In Progress)</h3><p>${items.filter(i=>i.status==='In Progress').length}</p></div></div>
                    <div class="kpi-card"><div class="kpi-info"><h3>QC Pending</h3><p>${d.qualityChecks.filter(q=>q.status==='Pending').length}</p></div></div>
                </div>
                <div class="card" style="margin-top: 20px;"><div class="table-wrap"><table class="data-table">
                    <thead><tr><th>Job Card</th><th>Order ID</th><th>Current Stage</th><th>Status</th></tr></thead>
                    <tbody>${items.map(i => `<tr><td>${i.id}</td><td>${i.orderId}</td><td>${i.currentStage}</td><td>${i.status}</td></tr>`).join('') || '<tr><td colspan="4">No data matching filters</td></tr>'}</tbody>
                </table></div></div>
            `;
        } else if (this.currentReportTab === 'purchase') {
            const items = filterData(d.purchaseOrders, 'supplier');
            area.innerHTML = `
                <div class="kpi-grid">
                    <div class="kpi-card"><div class="kpi-info"><h3>Total POs</h3><p>${items.length}</p></div></div>
                    <div class="kpi-card"><div class="kpi-info"><h3>Received</h3><p>${items.filter(i=>i.status==='Received').length}</p></div></div>
                    <div class="kpi-card"><div class="kpi-info"><h3>Total PO Value</h3><p>₹${this.formatNum(items.reduce((s,i)=>s+(i.qty * i.rate),0))}</p></div></div>
                </div>
                <div class="card" style="margin-top: 20px;"><div class="table-wrap"><table class="data-table">
                    <thead><tr><th>PO ID</th><th>Supplier</th><th>Material</th><th>Amount (₹)</th><th>Status</th></tr></thead>
                    <tbody>${items.map(i => `<tr><td>${i.id}</td><td>${i.supplier}</td><td>${i.material}</td><td>₹${(i.qty * i.rate).toLocaleString('en-IN')}</td><td>${i.status}</td></tr>`).join('') || '<tr><td colspan="5">No data...</td></tr>'}</tbody>
                </table></div></div>
            `;
        } else if (this.currentReportTab === 'billing') {
            const items = filterData(d.invoices, 'customer');
            area.innerHTML = `
                <div class="kpi-grid">
                    <div class="kpi-card"><div class="kpi-info"><h3>Total Invoiced</h3><p>₹${this.formatNum(items.reduce((s,i)=>s+parseFloat(i.amount||0),0))}</p></div></div>
                    <div class="kpi-card"><div class="kpi-info"><h3>Total Received</h3><p>₹${this.formatNum(items.reduce((s,i)=>s+parseFloat(i.paid||0),0))}</p></div></div>
                    <div class="kpi-card"><div class="kpi-info"><h3>Outstanding</h3><p>₹${this.formatNum(items.reduce((s,i)=>s+(parseFloat(i.amount||0)-parseFloat(i.paid||0)),0))}</p></div></div>
                </div>
                <div class="card" style="margin-top: 20px;"><div class="table-wrap"><table class="data-table">
                    <thead><tr><th>Invoice ID</th><th>Customer</th><th>Amount (₹)</th><th>Pending (₹)</th><th>Status</th></tr></thead>
                    <tbody>${items.map(i => `<tr><td>${i.id}</td><td>${i.customer}</td><td>₹${parseFloat(i.amount||0).toLocaleString('en-IN')}</td><td style="color:var(--danger)">₹${(parseFloat(i.amount||0)-parseFloat(i.paid||0)).toLocaleString('en-IN')}</td><td>${i.status}</td></tr>`).join('') || '<tr><td colspan="5">No data...</td></tr>'}</tbody>
                </table></div></div>
            `;
        } else if (this.currentReportTab === 'service') {
            const items = filterData(d.serviceTickets, 'customer');
            area.innerHTML = `
                <div class="kpi-grid">
                    <div class="kpi-card"><div class="kpi-info"><h3>Total Tickets</h3><p>${items.length}</p></div></div>
                    <div class="kpi-card"><div class="kpi-info"><h3>Open / Pending</h3><p>${items.filter(i=>i.status!=='Resolved').length}</p></div></div>
                    <div class="kpi-card"><div class="kpi-info"><h3>Resolved</h3><p>${items.filter(i=>i.status==='Resolved').length}</p></div></div>
                </div>
                <div class="card" style="margin-top: 20px;"><div class="table-wrap"><table class="data-table">
                    <thead><tr><th>Ticket ID</th><th>Customer</th><th>Type</th><th>Priority</th><th>Status</th></tr></thead>
                    <tbody>${items.map(i => `<tr><td>${i.id}</td><td>${i.customer}</td><td>${i.type}</td><td>${i.priority}</td><td>${i.status}</td></tr>`).join('') || '<tr><td colspan="5">No data...</td></tr>'}</tbody>
                </table></div></div>
            `;
        }
    },

    // ===== MODAL SYSTEM =====
    openModal(type, data = null) {
        this.currentModal = type;
        this.editingId = data ? data.id : null;
        const title = data ? 'Edit ' : 'Add New ';
        const titles = {
            lead: 'Lead', quotation: 'Quotation', order: 'Sales Order',
            design: 'Design Entry', purchaseOrder: 'Purchase Order',
            jobcard: 'Job Card', qcEntry: 'QC Entry', dispatch: 'Dispatch',
            invoice: 'Invoice', serviceTicket: 'Service Ticket'
        };
        document.getElementById('modalTitle').textContent = title + (titles[type] || '');
        document.getElementById('modalBody').innerHTML = this.getModalForm(type, data);
        document.getElementById('modalOverlay').classList.add('active');

        const printBtn = document.getElementById('modalPrintBtn');
        if (printBtn) {
            if (type === 'lead' || (type === 'quotation' && this.editingId)) {
                printBtn.style.display = 'inline-flex';
            } else {
                printBtn.style.display = 'none';
            }
        }
    },

    closeModal() {
        document.getElementById('modalOverlay').classList.remove('active');
        this.currentModal = null;
        this.editingId = null;
    },

    getModalForm(type, d) {
        const v = (field) => d ? (d[field] || '') : '';
        const today = new Date().toISOString().split('T')[0];

        const forms = {
            lead: `<div class="form-grid">
                <div class="form-group full"><h4 style="margin:0; border-bottom:1px solid var(--border); padding-bottom:5px; color:var(--accent);">Basic Details</h4></div>
                <div class="form-group"><label>Client Name</label><input id="f-clientName" value="${v('clientName') || v('customerName')}" placeholder="Enter client name"></div>
                <div class="form-group"><label>Contact Number</label><input id="f-contact" value="${v('contact')}" placeholder="Phone / Email"></div>
                <div class="form-group"><label>Site Location</label><input id="f-siteLocation" value="${v('siteLocation')}" placeholder="Address / Location"></div>
                <div class="form-group"><label>Business Type</label><input id="f-businessType" value="${v('businessType')}" placeholder="e.g. Retail, Industrial"></div>
                <div class="form-group"><label>Requirement Type</label><select id="f-requirementType">
                    <option value="">Select Requirement</option>
                    ${['MS Fabrication','SS Fabrication','Aluminium Work','Sheet Metal','Structural Steel','Custom Fabrication'].map(p => `<option ${v('requirementType')===p || v('productType')===p ?'selected':''}>${p}</option>`).join('')}
                </select></div>
                <div class="form-group"><label>Enquiry Date</label><input type="date" id="f-enquiryDate" value="${v('enquiryDate') || v('inquiryDate') || today}"></div>
                <div class="form-group"><label>Generator Name</label><input id="f-generator" value="${v('generator')}" placeholder="Who generated this?"></div>
                <div class="form-group"><label>Revision No.</label><input type="number" id="f-revisionNo" value="${v('revisionNo') || '0'}" placeholder="0"></div>
                <div class="form-group"><label>Client Status</label><select id="f-status">
                    ${['New','Contacted','Qualified','Converted','Lost'].map(s => `<option ${v('status')===s?'selected':''}>${s}</option>`).join('')}
                </select></div>
                
                <div class="form-group full"><h4 style="margin:5px 0 0; border-bottom:1px solid var(--border); padding-bottom:5px; color:var(--accent);">Requirement Specifications</h4></div>
                <div class="form-group"><label>Item Description</label><input id="f-itemDescription" value="${v('itemDescription')}" placeholder="Brief item description"></div>
                <div class="form-group"><label>Length (mm)</label><input type="number" id="f-lengthMm" value="${v('lengthMm')}" placeholder="0"></div>
                <div class="form-group"><label>Width (mm)</label><input type="number" id="f-widthMm" value="${v('widthMm')}" placeholder="0"></div>
                <div class="form-group"><label>Height (mm)</label><input type="number" id="f-heightMm" value="${v('heightMm')}" placeholder="0"></div>
                <div class="form-group"><label>Unit</label><input id="f-unit" value="${v('unit') || 'Nos'}" placeholder="e.g. Nos, Kg, SqFt"></div>
                <div class="form-group"><label>Quantity (Qty)</label><input type="number" id="f-qty" value="${v('qty')}" placeholder="0"></div>
                <div class="form-group"><label>Material Type</label><input id="f-materialType" value="${v('materialType')}" placeholder="e.g. MS, SS-304"></div>
                <div class="form-group"><label>Finish Type</label><input id="f-finishType" value="${v('finishType')}" placeholder="e.g. Powder Coated"></div>
                <div class="form-group"><label>Colour Preference</label><input id="f-colorPreference" value="${v('colorPreference')}" placeholder="e.g. Matte Black"></div>
                <div class="form-group"><label>Branding Details</label><input id="f-brandingDetails" value="${v('brandingDetails')}" placeholder="Logos, Text, etc."></div>
                <div class="form-group full"><label>Reference Image</label><input id="f-refImage" value="${v('refImage') || v('drawingFile')}" placeholder="Filename or Reference URL"></div>
                <div class="form-group full"><label>Special Instruction / Max Space Req</label><textarea id="f-specialInstruction" placeholder="Maximum space requirements, special notes...">${v('specialInstruction')}</textarea></div>
                <div class="form-group full"><label>Remark / Description</label><textarea id="f-notes" placeholder="General descriptions and remarks...">${v('requirementDescription') || v('notes') || v('remark')}</textarea></div>
            </div>`,

            quotation: `<div class="form-grid">
                <div class="form-group"><label>Customer</label><input id="f-customer" value="${v('customer')}" placeholder="Customer name"></div>
                <div class="form-group"><label>Product</label><input id="f-product" value="${v('product')}" placeholder="Product description"></div>
                <div class="form-group"><label>Material Cost (₹)</label><input type="number" id="f-materialCost" value="${v('materialCost')}" placeholder="0"></div>
                <div class="form-group"><label>Labour Cost (₹)</label><input type="number" id="f-labourCost" value="${v('labourCost')}" placeholder="0"></div>
                <div class="form-group"><label>Overhead (₹)</label><input type="number" id="f-overhead" value="${v('overhead') || 0}" placeholder="0"></div>
                <div class="form-group"><label>Profit Margin (%)</label><input type="number" id="f-margin" value="${v('margin') || 15}" placeholder="15"></div>
                <div class="form-group"><label>Status</label><select id="f-status">
                    ${['Draft','Sent','Approved','Rejected'].map(s => `<option ${v('status')===s?'selected':''}>${s}</option>`).join('')}
                </select></div>
            </div>`,

            order: `<div class="form-grid">
                <div class="form-group"><label>Customer</label><input id="f-customer" value="${v('customer')}" placeholder="Customer name"></div>
                <div class="form-group"><label>Product</label><input id="f-product" value="${v('product')}" placeholder="Product description"></div>
                <div class="form-group"><label>Order Value (₹)</label><input type="number" id="f-orderValue" value="${v('orderValue')}" placeholder="0"></div>
                <div class="form-group"><label>Advance Payment (₹)</label><input type="number" id="f-advance" value="${v('advance')}" placeholder="0"></div>
                <div class="form-group"><label>Payment Terms</label><select id="f-paymentTerms">
                    ${['50% Advance','100% Advance','30-60-10','On Delivery','Net 30'].map(s => `<option ${v('paymentTerms')===s?'selected':''}>${s}</option>`).join('')}
                </select></div>
                <div class="form-group"><label>Delivery Date</label><input type="date" id="f-deliveryDate" value="${v('deliveryDate')}"></div>
                <div class="form-group"><label>Status</label><select id="f-status">
                    ${['Confirmed','In Progress','Completed','Cancelled'].map(s => `<option ${v('status')===s?'selected':''}>${s}</option>`).join('')}
                </select></div>
            </div>`,

            design: `<div class="form-grid">
                <div class="form-group"><label>Order ID</label><input id="f-orderId" value="${v('orderId')}" placeholder="Order reference"></div>
                <div class="form-group"><label>Drawing Status</label><select id="f-drawingStatus">
                    ${['Pending','In Progress','Completed','Approved'].map(s => `<option ${v('drawingStatus')===s?'selected':''}>${s}</option>`).join('')}
                </select></div>
                <div class="form-group"><label>BOM Status</label><select id="f-bomStatus">
                    ${['Pending','In Progress','Completed'].map(s => `<option ${v('bomStatus')===s?'selected':''}>${s}</option>`).join('')}
                </select></div>
                <div class="form-group"><label>Plan Date</label><input type="date" id="f-planDate" value="${v('planDate') || today}"></div>
                <div class="form-group"><label>Status</label><select id="f-status">
                    ${['Pending','In Progress','Completed'].map(s => `<option ${v('status')===s?'selected':''}>${s}</option>`).join('')}
                </select></div>
            </div>`,

            purchaseOrder: `<div class="form-grid">
                <div class="form-group"><label>Supplier</label><input id="f-supplier" value="${v('supplier')}" placeholder="Supplier name"></div>
                <div class="form-group"><label>Material</label><input id="f-material" value="${v('material')}" placeholder="Material description"></div>
                <div class="form-group"><label>Quantity</label><input type="number" id="f-qty" value="${v('qty')}" placeholder="0"></div>
                <div class="form-group"><label>Rate (₹)</label><input type="number" id="f-rate" value="${v('rate')}" placeholder="0"></div>
                <div class="form-group"><label>GRN No.</label><input id="f-grn" value="${v('grn')}" placeholder="Goods Receipt Note"></div>
                <div class="form-group"><label>Status</label><select id="f-status">
                    ${['Pending','Ordered','Partial','Received'].map(s => `<option ${v('status')===s?'selected':''}>${s}</option>`).join('')}
                </select></div>
            </div>`,

            jobcard: `<div class="form-grid">
                <div class="form-group"><label>Order ID</label><input id="f-orderId" value="${v('orderId')}" placeholder="Order reference"></div>
                <div class="form-group"><label>Product</label><input id="f-product" value="${v('product')}" placeholder="Product name"></div>
                <div class="form-group"><label>Assigned Worker</label><input id="f-worker" value="${v('worker')}" placeholder="Worker name"></div>
                <div class="form-group"><label>Current Stage</label><select id="f-currentStage">
                    ${['Raw Material Issue','Cutting','Bending','Welding','Grinding','Painting','Assembly'].map(s => `<option ${v('currentStage')===s?'selected':''}>${s}</option>`).join('')}
                </select></div>
                <div class="form-group"><label>Status</label><select id="f-status">
                    ${['Pending','In Progress','Completed'].map(s => `<option ${v('status')===s?'selected':''}>${s}</option>`).join('')}
                </select></div>
            </div>`,

            qcEntry: `<div class="form-grid">
                <div class="form-group"><label>Job Card ID</label><input id="f-jobCardId" value="${v('jobCardId')}" placeholder="Job Card reference"></div>
                <div class="form-group"><label>Dimension Check</label><select id="f-dimension">
                    ${['Passed','Failed'].map(s => `<option ${v('dimension')===s?'selected':''}>${s}</option>`).join('')}
                </select></div>
                <div class="form-group"><label>Welding Quality</label><select id="f-welding">
                    ${['Passed','Failed'].map(s => `<option ${v('welding')===s?'selected':''}>${s}</option>`).join('')}
                </select></div>
                <div class="form-group"><label>Surface Finish</label><select id="f-surface">
                    ${['Passed','Failed'].map(s => `<option ${v('surface')===s?'selected':''}>${s}</option>`).join('')}
                </select></div>
                <div class="form-group"><label>Result</label><select id="f-result">
                    ${['Passed','Failed','Rework'].map(s => `<option ${v('result')===s?'selected':''}>${s}</option>`).join('')}
                </select></div>
                <div class="form-group"><label>Rework Required</label><select id="f-rework">
                    <option value="false" ${!v('rework')?'selected':''}>No</option>
                    <option value="true" ${v('rework')?'selected':''}>Yes</option>
                </select></div>
                <div class="form-group"><label>Status</label><select id="f-status">
                    ${['Pending','Completed','Approved'].map(s => `<option ${v('status')===s?'selected':''}>${s}</option>`).join('')}
                </select></div>
            </div>`,

            dispatch: `<div class="form-grid">
                <div class="form-group"><label>Order ID</label><input id="f-orderId" value="${v('orderId')}" placeholder="Order reference"></div>
                <div class="form-group"><label>Customer</label><input id="f-customer" value="${v('customer')}" placeholder="Customer name"></div>
                <div class="form-group"><label>Pack Date</label><input type="date" id="f-packDate" value="${v('packDate') || today}"></div>
                <div class="form-group"><label>Challan No.</label><input id="f-challanNo" value="${v('challanNo')}" placeholder="Delivery challan number"></div>
                <div class="form-group"><label>Transporter</label><input id="f-transporter" value="${v('transporter')}" placeholder="Transport company"></div>
                <div class="form-group"><label>Status</label><select id="f-status">
                    ${['Packing','Ready','Dispatched','Delivered'].map(s => `<option ${v('status')===s?'selected':''}>${s}</option>`).join('')}
                </select></div>
            </div>`,

            invoice: `<div class="form-grid">
                <div class="form-group"><label>Order ID</label><input id="f-orderId" value="${v('orderId')}" placeholder="Order reference"></div>
                <div class="form-group"><label>Customer</label><input id="f-customer" value="${v('customer')}" placeholder="Customer name"></div>
                <div class="form-group"><label>Amount (₹)</label><input type="number" id="f-amount" value="${v('amount')}" placeholder="0"></div>
                <div class="form-group"><label>Paid (₹)</label><input type="number" id="f-paid" value="${v('paid') || 0}" placeholder="0"></div>
                <div class="form-group"><label>Status</label><select id="f-status">
                    ${['Pending','Partial','Paid','Overdue'].map(s => `<option ${v('status')===s?'selected':''}>${s}</option>`).join('')}
                </select></div>
            </div>`,

            serviceTicket: `<div class="form-grid">
                <div class="form-group"><label>Customer</label><input id="f-customer" value="${v('customer')}" placeholder="Customer name"></div>
                <div class="form-group"><label>Type</label><select id="f-type">
                    ${['Feedback','Complaint','Service Request'].map(s => `<option ${v('type')===s?'selected':''}>${s}</option>`).join('')}
                </select></div>
                <div class="form-group full"><label>Description</label><textarea id="f-description" placeholder="Describe the issue...">${v('description')}</textarea></div>
                <div class="form-group"><label>Priority</label><select id="f-priority">
                    ${['Low','Medium','High','Critical'].map(s => `<option ${v('priority')===s?'selected':''}>${s}</option>`).join('')}
                </select></div>
                <div class="form-group"><label>Resolution</label><input id="f-resolution" value="${v('resolution')}" placeholder="Resolution details"></div>
                <div class="form-group"><label>Status</label><select id="f-status">
                    ${['Open','In Progress','Resolved','Closed'].map(s => `<option ${v('status')===s?'selected':''}>${s}</option>`).join('')}
                </select></div>
            </div>`
        };
        return forms[type] || '';
    },

    // ===== SAVE MODAL =====
    saveModal() {
        const getVal = (id) => { const el = document.getElementById(id); return el ? el.value.trim() : ''; };

        const handlers = {
            lead: () => {
                const item = {
                    id: this.editingId || this.genId('LD'),
                    clientName: getVal('f-clientName'),
                    customerName: getVal('f-clientName'), // fallback
                    contact: getVal('f-contact'),
                    siteLocation: getVal('f-siteLocation'),
                    businessType: getVal('f-businessType'),
                    requirementType: getVal('f-requirementType'),
                    productType: getVal('f-requirementType'), // fallback
                    enquiryDate: getVal('f-enquiryDate'),
                    inquiryDate: getVal('f-enquiryDate'), // fallback
                    generator: getVal('f-generator'),
                    revisionNo: getVal('f-revisionNo') || '0',
                    status: getVal('f-status'),
                    itemDescription: getVal('f-itemDescription'),
                    lengthMm: getVal('f-lengthMm'),
                    widthMm: getVal('f-widthMm'),
                    heightMm: getVal('f-heightMm'),
                    unit: getVal('f-unit'),
                    qty: getVal('f-qty'),
                    materialType: getVal('f-materialType'),
                    finishType: getVal('f-finishType'),
                    colorPreference: getVal('f-colorPreference'),
                    brandingDetails: getVal('f-brandingDetails'),
                    refImage: getVal('f-refImage'),
                    drawingFile: getVal('f-refImage'), // fallback
                    specialInstruction: getVal('f-specialInstruction'),
                    remark: getVal('f-notes'),
                    requirementDescription: getVal('f-notes'),
                    notes: getVal('f-notes') // fallback
                };
                if (!item.clientName) { this.toast('Client name is required', 'error'); return false; }
                this.upsert('leads', item);
                this.addActivity(`Enquiry <strong>${item.clientName}</strong> ${this.editingId ? 'updated' : 'created'}`, 'purple');
                return true;
            },
            quotation: () => {
                const matCost = parseFloat(getVal('f-materialCost')) || 0;
                const labCost = parseFloat(getVal('f-labourCost')) || 0;
                const overhead = parseFloat(getVal('f-overhead')) || 0;
                const margin = parseFloat(getVal('f-margin')) || 15;
                const subtotal = matCost + labCost + overhead;
                const total = subtotal * (1 + margin / 100);
                const item = {
                    id: this.editingId || this.genId('QT'),
                    customer: getVal('f-customer'),
                    product: getVal('f-product'),
                    materialCost: matCost, labourCost: labCost,
                    overhead, margin, total: Math.round(total),
                    status: getVal('f-status')
                };
                if (!item.customer) { this.toast('Customer is required', 'error'); return false; }
                this.upsert('quotations', item);
                this.addActivity(`Quotation <strong>${item.id}</strong> — ₹${total.toLocaleString('en-IN')}`, 'blue');
                return true;
            },
            order: () => {
                const item = {
                    id: this.editingId || this.genId('ORD'),
                    customer: getVal('f-customer'), product: getVal('f-product'),
                    orderValue: getVal('f-orderValue'), advance: getVal('f-advance'),
                    paymentTerms: getVal('f-paymentTerms'), deliveryDate: getVal('f-deliveryDate'),
                    status: getVal('f-status')
                };
                if (!item.customer) { this.toast('Customer is required', 'error'); return false; }
                this.upsert('orders', item);
                this.addActivity(`Order <strong>${item.id}</strong> — ${item.customer}`, 'green');
                return true;
            },
            design: () => {
                const item = {
                    id: this.editingId || this.genId('DSN'),
                    orderId: getVal('f-orderId'),
                    drawingStatus: getVal('f-drawingStatus'),
                    bomStatus: getVal('f-bomStatus'),
                    planDate: getVal('f-planDate'),
                    status: getVal('f-status')
                };
                this.upsert('designs', item);
                this.addActivity(`Design <strong>${item.id}</strong> updated`, 'blue');
                return true;
            },
            purchaseOrder: () => {
                const item = {
                    id: this.editingId || this.genId('PO'),
                    supplier: getVal('f-supplier'), material: getVal('f-material'),
                    qty: parseFloat(getVal('f-qty')) || 0, rate: parseFloat(getVal('f-rate')) || 0,
                    grn: getVal('f-grn'), status: getVal('f-status')
                };
                if (!item.supplier) { this.toast('Supplier is required', 'error'); return false; }
                this.upsert('purchaseOrders', item);
                this.addActivity(`PO <strong>${item.id}</strong> — ${item.supplier}`, 'orange');
                return true;
            },
            jobcard: () => {
                const item = {
                    id: this.editingId || this.genId('JC'),
                    orderId: getVal('f-orderId'), product: getVal('f-product'),
                    worker: getVal('f-worker'), currentStage: getVal('f-currentStage'),
                    status: getVal('f-status')
                };
                this.upsert('jobCards', item);
                this.addActivity(`Job Card <strong>${item.id}</strong> — ${item.currentStage}`, 'orange');
                return true;
            },
            qcEntry: () => {
                const item = {
                    id: this.editingId || this.genId('QC'),
                    jobCardId: getVal('f-jobCardId'),
                    dimension: getVal('f-dimension'), welding: getVal('f-welding'),
                    surface: getVal('f-surface'), result: getVal('f-result'),
                    rework: getVal('f-rework') === 'true',
                    status: getVal('f-status')
                };
                this.upsert('qualityChecks', item);
                this.addActivity(`QC <strong>${item.id}</strong> — ${item.result}`, item.result === 'Passed' ? 'green' : 'orange');
                return true;
            },
            dispatch: () => {
                const item = {
                    id: this.editingId || this.genId('DSP'),
                    orderId: getVal('f-orderId'), customer: getVal('f-customer'),
                    packDate: getVal('f-packDate'), challanNo: getVal('f-challanNo'),
                    transporter: getVal('f-transporter'), status: getVal('f-status')
                };
                this.upsert('dispatches', item);
                this.addActivity(`Dispatch <strong>${item.id}</strong> — ${item.customer}`, 'green');
                return true;
            },
            invoice: () => {
                const item = {
                    id: this.editingId || this.genId('INV'),
                    orderId: getVal('f-orderId'), customer: getVal('f-customer'),
                    amount: getVal('f-amount'), paid: getVal('f-paid'),
                    status: getVal('f-status')
                };
                if (!item.customer) { this.toast('Customer is required', 'error'); return false; }
                this.upsert('invoices', item);
                this.addActivity(`Invoice <strong>${item.id}</strong> — ₹${parseFloat(item.amount).toLocaleString('en-IN')}`, 'green');
                return true;
            },
            serviceTicket: () => {
                const item = {
                    id: this.editingId || this.genId('SRV'),
                    customer: getVal('f-customer'), type: getVal('f-type'),
                    description: getVal('f-description'), priority: getVal('f-priority'),
                    resolution: getVal('f-resolution'), status: getVal('f-status')
                };
                this.upsert('serviceTickets', item);
                this.addActivity(`Ticket <strong>${item.id}</strong> — ${item.type}`, 'blue');
                return true;
            }
        };

        const handler = handlers[this.currentModal];
        if (handler && handler()) {
            this.toast(this.editingId ? 'Record updated successfully!' : 'Record created successfully!');
            this.closeModal();
            this.renderAll();
        }
    },

    upsert(collection, item) {
        const idx = this.data[collection].findIndex(x => x.id === item.id);
        if (idx >= 0) this.data[collection][idx] = item;
        else this.data[collection].push(item);
        this.saveData();
    },

    // ===== PRINTING =====
    printMasterReport() {
        const d = this.data;
        const printWindow = window.open('', '_blank');
        if (!printWindow) { this.toast('Please allow popups', 'error'); return; }
        
        const html = `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <title>Master Report - Sai Ashirwad</title>
            <style>
                body { font-family: 'Arial', sans-serif; padding: 30px; color: #333; }
                h1 { color: #2c3e50; border-bottom: 2px solid #2c3e50; padding-bottom: 10px; margin-bottom: 5px; }
                .subtitle { color: #555; text-transform: uppercase; font-size: 14px; margin-bottom: 30px; }
                h2 { color: #34495e; margin-top: 30px; font-size: 20px; background: #f9f9f9; padding: 10px; border-left: 4px solid #2c3e50; }
                table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 14px; }
                th, td { border: 1px solid #ddd; padding: 10px; text-align: left; }
                th { background-color: #f4f4f4; color: #2c3e50; }
                .totals { font-weight: bold; font-size: 18px; margin: 20px 0; padding: 15px; border: 2px dashed #2c3e50; display: inline-block; }
                @media print { body { padding: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
            </style>
        </head>
        <body>
            <h1>Sai Ashirwad Fabrication</h1>
            <div class="subtitle">Complete Master Report | Generated on: ${new Date().toLocaleString('en-IN')}</div>

            <h2>1. Enquiries Overview (${d.leads.length} Total)</h2>
            <table>
                <thead><tr><th>Enquiry ID</th><th>Client Name</th><th>Requirement</th><th>Status</th></tr></thead>
                <tbody>
                    ${d.leads.map(l => `<tr><td>${l.id}</td><td>${l.clientName || l.customerName || '—'}</td><td>${l.requirementType || l.productType || '—'}</td><td>${l.status}</td></tr>`).join('') || '<tr><td colspan="4">No data available</td></tr>'}
                </tbody>
            </table>

            <h2>2. Order Summary (${d.orders.length} Total)</h2>
            <table>
                <thead><tr><th>Order ID</th><th>Customer</th><th>Product</th><th>Order Value</th><th>Status</th></tr></thead>
                <tbody>
                    ${d.orders.map(o => `<tr><td>${o.id}</td><td>${o.customer}</td><td>${o.product}</td><td>₹${parseFloat(o.orderValue).toLocaleString('en-IN')}</td><td>${o.status}</td></tr>`).join('') || '<tr><td colspan="5">No data available</td></tr>'}
                </tbody>
            </table>

            <h2>3. Billing & Invoices</h2>
            <div class="totals">
                Total Invoiced Amount: ₹${d.invoices.reduce((s,i) => s + parseFloat(i.amount||0), 0).toLocaleString('en-IN')}
            </div>
            <table>
                <thead><tr><th>Invoice ID</th><th>Customer</th><th>Amount</th><th>Status</th></tr></thead>
                <tbody>
                    ${d.invoices.map(i => `<tr><td>${i.id}</td><td>${i.customer}</td><td>₹${parseFloat(i.amount).toLocaleString('en-IN')}</td><td>${i.status}</td></tr>`).join('') || '<tr><td colspan="4">No data available</td></tr>'}
                </tbody>
            </table>

            <script>window.onload = function() { setTimeout(function(){ window.print(); }, 500); };</script>
        </body>
        </html>
        `;
        printWindow.document.write(html);
        printWindow.document.close();
    },

    printCurrentModal() {
        if (this.currentModal === 'lead') {
            this.printLead(null);
        } else if (this.currentModal === 'quotation' && this.editingId) {
            this.printQuotation(this.editingId);
        }
    },

    printLead(id = null) {
        let lead = null;
        if (id) {
            lead = this.data.leads.find(x => x.id === id);
        } else {
            const getVal = (fid) => { const el = document.getElementById(fid); return el ? el.value.trim() : ''; };
            lead = {
                id: this.editingId || 'Draft',
                clientName: getVal('f-clientName'),
                contact: getVal('f-contact'),
                siteLocation: getVal('f-siteLocation'),
                businessType: getVal('f-businessType'),
                requirementType: getVal('f-requirementType'),
                enquiryDate: getVal('f-enquiryDate'),
                generator: getVal('f-generator'),
                revisionNo: getVal('f-revisionNo') || '0',
                status: getVal('f-status'),
                itemDescription: getVal('f-itemDescription'),
                lengthMm: getVal('f-lengthMm'),
                widthMm: getVal('f-widthMm'),
                heightMm: getVal('f-heightMm'),
                unit: getVal('f-unit'),
                qty: getVal('f-qty'),
                materialType: getVal('f-materialType'),
                finishType: getVal('f-finishType'),
                colorPreference: getVal('f-colorPreference'),
                brandingDetails: getVal('f-brandingDetails'),
                refImage: getVal('f-refImage'),
                specialInstruction: getVal('f-specialInstruction'),
                requirementDescription: getVal('f-notes')
            };
        }
        if (!lead) return;

        const printWindow = window.open('', '_blank');
        if (!printWindow) {
            this.toast('Please allow popups for printing', 'error');
            return;
        }

        const l = lead;
        const html = `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <title>Client Enquiry - ${l.id}</title>
            <style>
                body { font-family: 'Arial', sans-serif; color: #333; line-height: 1.6; padding: 40px; margin: 0; }
                .header { border-bottom: 2px solid #2c3e50; padding-bottom: 20px; margin-bottom: 30px; display: flex; justify-content: space-between; align-items: flex-end; }
                .company-details h1 { margin: 0; color: #2c3e50; font-size: 28px; }
                .doc-details { text-align: right; }
                .doc-details h2 { margin: 0 0 10px; color: #2c3e50; font-size: 24px; text-transform: uppercase; }
                .section { margin-bottom: 20px; border: 1px solid #ddd; padding: 15px; border-radius: 5px; }
                .section h3 { margin-top: 0; border-bottom: 1px solid #eee; padding-bottom: 5px; color: #2c3e50; font-size: 18px; margin-bottom: 15px; }
                .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 20px; }
                .full-row { grid-column: 1 / -1; }
                .label { font-size: 12px; color: #777; text-transform: uppercase; font-weight: bold; margin-bottom: 2px; }
                .value { font-size: 16px; font-weight: bold; margin-bottom: 10px; }
                .desc-box { background: #f9f9f9; padding: 10px; border: 1px solid #eee; min-height: 60px; font-family: inherit; font-size: 14px; white-space: pre-wrap; font-weight: normal; }
                .footer { margin-top: 50px; border-top: 1px solid #ddd; padding-top: 20px; font-size: 12px; color: #777; text-align: center; }
                @media print {
                    body { padding: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                    .section { break-inside: avoid; border: 1px solid #bbb !important; }
                    .desc-box { background: transparent !important; border: 1px solid #bbb !important; }
                }
            </style>
        </head>
        <body>
            <div class="header">
                <div class="company-details">
                    <h1>Sai Ashirwad Fabrication</h1>
                </div>
                <div class="doc-details">
                    <h2>Client Enquiry Information</h2>
                    <div class="label">Enquiry No:</div>
                    <div class="value">${l.id}</div>
                </div>
            </div>

            <div class="section">
                <h3>Basic Details</h3>
                <div class="grid">
                    <div><div class="label">Client Name</div><div class="value">${l.clientName || l.customerName || '—'}</div></div>
                    <div><div class="label">Contact Number</div><div class="value">${l.contact || '—'}</div></div>
                    <div><div class="label">Site Location</div><div class="value">${l.siteLocation || '—'}</div></div>
                    <div><div class="label">Business Type</div><div class="value">${l.businessType || '—'}</div></div>
                    <div><div class="label">Enquiry Date</div><div class="value">${l.enquiryDate || l.inquiryDate || '—'}</div></div>
                    <div><div class="label">Generator Name</div><div class="value">${l.generator || '—'}</div></div>
                    <div><div class="label">Status</div><div class="value">${l.status || '—'}</div></div>
                    <div><div class="label">Revision No</div><div class="value">${l.revisionNo || '0'}</div></div>
                </div>
            </div>

            <div class="section">
                <h3>Requirement Specifications</h3>
                <div class="grid">
                    <div class="full-row"><div class="label">Requirement Type</div><div class="value">${l.requirementType || l.productType || '—'}</div></div>
                    <div class="full-row"><div class="label">Item Description</div><div class="value">${l.itemDescription || '—'}</div></div>
                    
                    <div><div class="label">Dimensions (L x W x H)</div><div class="value">${l.lengthMm || '0'} x ${l.widthMm || '0'} x ${l.heightMm || '0'} mm</div></div>
                    <div><div class="label">Qty & Unit</div><div class="value">${l.qty || '0'} ${l.unit || 'Nos'}</div></div>
                    
                    <div><div class="label">Material Type</div><div class="value">${l.materialType || '—'}</div></div>
                    <div><div class="label">Finish Type</div><div class="value">${l.finishType || '—'}</div></div>
                    
                    <div><div class="label">Colour Preference</div><div class="value">${l.colorPreference || '—'}</div></div>
                    <div><div class="label">Branding Details</div><div class="value">${l.brandingDetails || '—'}</div></div>
                </div>
            </div>

            <div class="section">
                <h3>Additional Notes</h3>
                <div class="grid">
                    <div class="full-row">
                        <div class="label">Special Instruction / Max Space Req</div>
                        <div class="value desc-box">${l.specialInstruction || '—'}</div>
                    </div>
                    <div class="full-row">
                        <div class="label">Requirement Description / Remarks</div>
                        <div class="value desc-box">${l.requirementDescription || l.notes || l.remark || '—'}</div>
                    </div>
                    <div class="full-row">
                        <div class="label">Reference Image / File</div>
                        <div class="value">${l.refImage || l.drawingFile || '—'}</div>
                    </div>
                </div>
            </div>

            <div class="footer">Printed on ${new Date().toLocaleString('en-IN')} | Sai Ashirwad Fabrication System</div>

            <script>
                window.onload = function() { setTimeout(function(){ window.print(); }, 500); };
            </script>
        </body>
        </html>`;

        printWindow.document.open();
        printWindow.document.write(html);
        printWindow.document.close();
    },

    printQuotation(id) {
        const q = this.data.quotations.find(x => x.id === id);
        if (!q) return;

        const printWindow = window.open('', '_blank');
        if (!printWindow) {
            this.toast('Please allow popups for printing', 'error');
            return;
        }

        const d = new Date().toLocaleDateString('en-IN');
        const subtotal = (q.materialCost || 0) + (q.labourCost || 0) + (q.overhead || 0);
        const total = q.total || subtotal;

        const html = `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <title>Quotation / Estimate - ${q.id}</title>
            <style>
                body { font-family: 'Arial', sans-serif; color: #333; line-height: 1.6; padding: 40px; margin: 0; }
                .header { border-bottom: 2px solid #2c3e50; padding-bottom: 20px; margin-bottom: 30px; display: flex; justify-content: space-between; align-items: flex-end; }
                .company-details h1 { margin: 0; color: #2c3e50; font-size: 28px; }
                .company-details p { margin: 5px 0 0; color: #555; }
                .doc-details { text-align: right; }
                .doc-details h2 { margin: 0 0 10px; color: #2c3e50; font-size: 24px; text-transform: uppercase; }
                .doc-details p { margin: 5px 0 0; font-weight: bold; }
                .customer-section { margin-bottom: 30px; background: #f9f9f9; padding: 15px; border-radius: 5px; border: 1px solid #eee; }
                .customer-section h3 { margin-top: 0; margin-bottom: 10px; color: #2c3e50; }
                .customer-section p { margin: 0; }
                table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
                th, td { padding: 12px; border: 1px solid #ddd; text-align: left; }
                th { background-color: #f4f4f4; color: #2c3e50; font-weight: bold; }
                .totals-container { display: flex; justify-content: flex-end; }
                .totals-table { width: 400px; border-collapse: collapse; margin-bottom: 0; }
                .totals-table th, .totals-table td { padding: 8px 12px; border: none; }
                .totals-table th { background: transparent; text-align: right; font-weight: normal; }
                .totals-table td { text-align: right; font-weight: bold; }
                .totals-table .subtotal td, .totals-table .subtotal th { border-top: 1px solid #ddd; font-weight: bold; }
                .totals-table .grand-total th, .totals-table .grand-total td { font-size: 18px; font-weight: bold; color: #2c3e50; border-top: 2px solid #2c3e50; padding-top: 15px; }
                .footer { margin-top: 50px; border-top: 1px solid #ddd; padding-top: 20px; font-size: 12px; color: #777; text-align: center; }
                .signature { margin-top: 60px; display: flex; justify-content: space-between; }
                .sig-box { border-top: 1px solid #333; width: 250px; text-align: center; padding-top: 5px; font-weight: bold; }
                @media print {
                    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; padding: 0; }
                    .customer-section { background: #f9f9f9 !important; }
                    th { background-color: #f4f4f4 !important; }
                }
            </style>
        </head>
        <body>
            <div class="header">
                <div class="company-details">
                    <h1>Sai Ashirwad Fabrication</h1>
                    <p>123 Industrial Area, Phase 1<br>City, State 400001<br>Phone: +91 98765 43210<br>Email: info@saiashirwad.com</p>
                </div>
                <div class="doc-details">
                    <h2>Estimate</h2>
                    <p>Ref No: ${q.id}</p>
                    <p>Date: ${d}</p>
                </div>
            </div>
            
            <div class="customer-section">
                <h3>Customer Details</h3>
                <p><strong>Name:</strong> ${q.customer}</p>
            </div>

            <table>
                <thead>
                    <tr>
                        <th style="width: 50px">Sl No</th>
                        <th>Description / Product Details</th>
                        <th style="text-align: right; width: 150px">Amount (₹)</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>1</td>
                        <td>${q.product}</td>
                        <td style="text-align: right;">${subtotal.toLocaleString('en-IN')}</td>
                    </tr>
                </tbody>
            </table>

            <div class="totals-container">
                <table class="totals-table">
                    <tr>
                        <th>Material Cost:</th>
                        <td>₹${(q.materialCost || 0).toLocaleString('en-IN')}</td>
                    </tr>
                    <tr>
                        <th>Labour Cost:</th>
                        <td>₹${(q.labourCost || 0).toLocaleString('en-IN')}</td>
                    </tr>
                    <tr>
                        <th>Other Overheads:</th>
                        <td>₹${(q.overhead || 0).toLocaleString('en-IN')}</td>
                    </tr>
                    <tr class="subtotal">
                        <th>Subtotal:</th>
                        <td>₹${subtotal.toLocaleString('en-IN')}</td>
                    </tr>
                    <tr>
                        <th>Margin / Markup (${q.margin}%):</th>
                        <td>₹${(total - subtotal).toLocaleString('en-IN')}</td>
                    </tr>
                    <tr class="grand-total">
                        <th>ESTIMATED TOTAL:</th>
                        <td>₹${total.toLocaleString('en-IN')}</td>
                    </tr>
                </table>
            </div>

            <div class="signature">
                <div class="sig-box">Customer Signature</div>
                <div class="sig-box">Authorized Signatory<br>Sai Ashirwad Fabrication</div>
            </div>

            <div class="footer">
                This is a system-generated estimate. Validity: 15 Days. Terms and conditions apply.
            </div>

            <script>
                window.onload = function() {
                    setTimeout(function() {
                        window.print();
                    }, 500);
                };
            </script>
        </body>
        </html>
        `;

        printWindow.document.open();
        printWindow.document.write(html);
        printWindow.document.close();
    },

    // ===== EDIT & DELETE =====
    editItem(type, id) {
        const collectionMap = {
            lead: 'leads', quotation: 'quotations', order: 'orders',
            design: 'designs', purchaseOrder: 'purchaseOrders',
            jobcard: 'jobCards', qcEntry: 'qualityChecks',
            dispatch: 'dispatches', invoice: 'invoices', serviceTicket: 'serviceTickets'
        };
        const item = this.data[collectionMap[type]].find(x => x.id === id);
        if (item) this.openModal(type, item);
    },

    deleteItem(type, id) {
        if (!confirm('Are you sure you want to delete this record?')) return;
        const collectionMap = {
            lead: 'leads', quotation: 'quotations', order: 'orders',
            design: 'designs', purchaseOrder: 'purchaseOrders',
            jobcard: 'jobCards', qcEntry: 'qualityChecks',
            dispatch: 'dispatches', invoice: 'invoices', serviceTicket: 'serviceTickets'
        };
        const col = collectionMap[type];
        this.data[col] = this.data[col].filter(x => x.id !== id);
        this.saveData();
        this.renderAll();
        this.toast('Record deleted', 'info');
    },

    // ===== DEMO DATA =====
    seedDemoData() {
        const today = new Date().toISOString().split('T')[0];
        const d = (days) => { const dt = new Date(); dt.setDate(dt.getDate() - days); return dt.toISOString().split('T')[0]; };
        const f = (days) => { const dt = new Date(); dt.setDate(dt.getDate() + days); return dt.toISOString().split('T')[0]; };

        this.data.leads = [
            { id: 'LD-001', customerName: 'Rohnnie Elevators', contact: '9876543210', productType: 'MS Fabrication', inquiryDate: d(5), status: 'Qualified', drawingFile: 'elevator_frame.dwg', notes: 'Elevator frame fabrication' },
            { id: 'LD-002', customerName: 'Metro Construction', contact: '9123456780', productType: 'Structural Steel', inquiryDate: d(3), status: 'New', drawingFile: '', notes: 'Building structural work' },
            { id: 'LD-003', customerName: 'Shree Industries', contact: '8567891234', productType: 'SS Fabrication', inquiryDate: d(1), status: 'Contacted', drawingFile: 'tank_design.pdf', notes: 'SS water tank' },
            { id: 'LD-004', customerName: 'Patil Engineering', contact: '7890123456', productType: 'Sheet Metal', inquiryDate: today, status: 'New', drawingFile: '', notes: 'Control panel enclosures' },
            { id: 'LD-005', customerName: 'VIP Furniture', contact: '9012345678', productType: 'Custom Fabrication', inquiryDate: d(7), status: 'Converted', drawingFile: 'display_rack.dwg', notes: 'Shop display racks' }
        ];

        this.data.quotations = [
            { id: 'QT-001', customer: 'Rohnnie Elevators', product: 'Elevator Frame Assembly', materialCost: 85000, labourCost: 35000, overhead: 5000, margin: 18, total: 147500, status: 'Approved' },
            { id: 'QT-002', customer: 'Metro Construction', product: 'Building Steel Structure', materialCost: 250000, labourCost: 80000, overhead: 15000, margin: 15, total: 396750, status: 'Sent' },
            { id: 'QT-003', customer: 'VIP Furniture', product: 'Display Rack Set (x10)', materialCost: 45000, labourCost: 20000, overhead: 3000, margin: 20, total: 81600, status: 'Approved' }
        ];

        this.data.orders = [
            { id: 'ORD-001', customer: 'Rohnnie Elevators', product: 'Elevator Frame Assembly', orderValue: 147500, advance: 73750, paymentTerms: '50% Advance', deliveryDate: f(15), status: 'In Progress' },
            { id: 'ORD-002', customer: 'VIP Furniture', product: 'Display Rack Set (x10)', orderValue: 81600, advance: 81600, paymentTerms: '100% Advance', deliveryDate: f(10), status: 'Confirmed' }
        ];

        this.data.designs = [
            { id: 'DSN-001', orderId: 'ORD-001', drawingStatus: 'Approved', bomStatus: 'Completed', planDate: d(3), status: 'Completed' },
            { id: 'DSN-002', orderId: 'ORD-002', drawingStatus: 'In Progress', bomStatus: 'Pending', planDate: today, status: 'In Progress' }
        ];

        this.data.purchaseOrders = [
            { id: 'PO-001', supplier: 'Tata Steel Dealers', material: 'MS Flat Bar 50x6mm', qty: 200, rate: 52, grn: 'GRN-0451', status: 'Received' },
            { id: 'PO-002', supplier: 'Sai Steel Traders', material: 'MS Angle 50x50x5', qty: 150, rate: 65, grn: '', status: 'Ordered' },
            { id: 'PO-003', supplier: 'National Paints', material: 'Primer + Enamel Paint', qty: 20, rate: 450, grn: '', status: 'Pending' }
        ];

        this.data.jobCards = [
            { id: 'JC-001', orderId: 'ORD-001', product: 'Elevator Frame', worker: 'Ramesh K.', currentStage: 'Welding', status: 'In Progress' },
            { id: 'JC-002', orderId: 'ORD-001', product: 'Elevator Door Frame', worker: 'Suresh P.', currentStage: 'Cutting', status: 'In Progress' }
        ];

        this.data.qualityChecks = [
            { id: 'QC-001', jobCardId: 'JC-001', dimension: 'Passed', welding: 'Passed', surface: 'Passed', result: 'Passed', rework: false, status: 'Approved' }
        ];

        this.data.dispatches = [];
        this.data.invoices = [
            { id: 'INV-001', orderId: 'ORD-001', customer: 'Rohnnie Elevators', amount: 147500, paid: 73750, status: 'Partial' }
        ];

        this.data.serviceTickets = [];

        this.data.activities = [
            { text: 'Job Card <strong>JC-001</strong> moved to Welding stage', color: 'orange', time: new Date(Date.now() - 3600000).toISOString() },
            { text: 'Purchase Order <strong>PO-001</strong> received — GRN generated', color: 'green', time: new Date(Date.now() - 7200000).toISOString() },
            { text: 'Quotation <strong>QT-001</strong> approved by Rohnnie Elevators', color: 'blue', time: new Date(Date.now() - 14400000).toISOString() },
            { text: 'New lead <strong>Patil Engineering</strong> added', color: 'purple', time: new Date(Date.now() - 28800000).toISOString() },
            { text: 'Order <strong>ORD-001</strong> confirmed — ₹73,750 advance received', color: 'green', time: new Date(Date.now() - 43200000).toISOString() },
            { text: 'Invoice <strong>INV-001</strong> generated for ₹1,47,500', color: 'green', time: new Date(Date.now() - 50400000).toISOString() }
        ];

        this.saveData();
        this.renderAll();
    }
};

// Boot
document.addEventListener('DOMContentLoaded', () => app.init());
