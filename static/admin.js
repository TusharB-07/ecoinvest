document.addEventListener('DOMContentLoaded', () => {
    const grid = document.getElementById('pending-projects-grid');

    const formatCurrency = (num) => {
        const n = parseFloat(num);
        if (isNaN(n)) return "0.00";
        if (n >= 10000000) return (n / 10000000).toFixed(2) + ' Cr';
        if (n >= 100000) return (n / 100000).toFixed(2) + ' L';
        if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
        return n.toFixed(2);
    };

    const fetchPending = async () => {
        try {
            const res = await fetch('/admin/projects/pending');
            if (res.status === 403) {
                grid.innerHTML = '<p style="color: #ef4444; font-family: Syncopate;">ACCESS DENIED: UNAUTHORIZED ROLE</p>';
                return;
            }
            const projects = await res.json();
            
            if (projects.length === 0) {
                grid.innerHTML = '<p style="color: #555; font-family: Syncopate;">NO PENDING VENTURES FOUND</p>';
                return;
            }

            grid.innerHTML = '';
            projects.forEach((p, i) => {
                const card = document.createElement('div');
                card.className = 'project-card';
                card.style.cursor = 'pointer';
                
                // Card Click for Full Details
                card.addEventListener('click', (e) => {
                    if(!e.target.closest('button')) {
                        if(window.showVentureDetails) window.showVentureDetails(p);
                    }
                });

                // Image Selection (consistent with script.js)
                const trackImages = {
                    'Solar': ['https://images.unsplash.com/photo-1509391366360-2e959784a276?q=80&w=2072'],
                    'Wind': ['https://images.unsplash.com/photo-1466611653911-95282fc3656b?q=80&w=2070'],
                    'EV': ['https://images.unsplash.com/photo-1593941707882-a5bba14938c7?q=80&w=2072'],
                    'Carbon': ['https://images.unsplash.com/photo-1532601224476-15c79f2f7a51?q=80&w=2070'],
                    'Default': ['https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?q=80&w=1948']
                };
                let displayImage = p.image;
                if (!displayImage) { 
                    const track = p.solutionType || 'Default'; 
                    const pool = trackImages[track] || trackImages['Default']; 
                    displayImage = pool[0]; 
                }

                const aiScore = p.aiScore || 75;
                const recommendation = p.aiScore >= 80 ? '<span class="delta-positive">✓ AI: APPROVE</span>' : p.aiScore <= 60 ? '<span class="delta-negative">✗ AI: REJECT</span>' : '<span style="color: #c5a059;">? AI: REVIEW</span>';

                card.innerHTML = `
                    <img src="${displayImage}" alt="${p.startupName}" loading="lazy" style="opacity: 0.7;">
                    <div class="card-content">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                            <span class="card-tag">${p.solutionType || 'CLIMATE TECH'}</span>
                            <div style="display: flex; align-items: center; gap: 5px;">
                                <span class="badge-ai" id="ai-score-${p._id}" style="background: ${aiScore >= 80 ? '#1de9b6' : aiScore <= 60 ? '#ef4444' : '#c5a059'}; color: #000;">SCORE: ${aiScore}</span>
                            </div>
                        </div>
                        <h3 class="card-title" style="margin-bottom: 5px;">${p.startupName}</h3>
                        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 10px;">
                            <img src="${p.founderAvatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(p.founderName || 'Innovator')}&background=c5a059&color=fff`}" 
                                 style="width: 24px; height: 24px; border-radius: 50%; border: 1px solid var(--accent-gold); object-fit: cover;">
                            <p style="font-size: 0.75rem; color: #fff; opacity: 0.8; margin: 0;">By ${p.founderName || 'Innovator'}</p>
                        </div>
                        
                        <div style="background: rgba(255,255,255,0.03); padding: 10px; border-radius: 8px; margin-bottom: 15px; border-left: 2px solid var(--accent-gold);">
                            <p style="font-size: 0.65rem; color: #888; margin-bottom: 5px; text-transform: uppercase; font-family: 'Syncopate';">AI Assessment</p>
                            <p style="font-size: 0.75rem; color: #ccc; line-height: 1.4;">${p.recommendation || "Pending deep analysis..."}</p>
                        </div>

                        <div style="margin-bottom: 15px; display: flex; justify-content: space-between; align-items: center;">
                            <div>
                                <span class="card-tag" style="font-size: 0.55rem; color: #888;">TARGET CAPITAL</span>
                                <h4 style="color: #fff; font-family: Syncopate; font-size: 1rem;">₹${formatCurrency(p.fundingRequired)}</h4>
                            </div>
                            <div id="ai-rec-${p._id}" style="text-align: right; font-family: 'Syncopate'; font-size: 0.55rem;">
                                ${recommendation}
                            </div>
                        </div>

                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                            <button class="primary-btn approve-btn" data-id="${p._id}" style="padding: 10px; font-size: 0.65rem; background: #1de9b6; color: #000; border-radius: 4px;">APPROVE</button>
                            <button class="primary-btn reject-btn" data-id="${p._id}" style="padding: 10px; font-size: 0.65rem; background: #ef4444; color: #fff; border-radius: 4px;">REJECT</button>
                        </div>
                    </div>
                `;
                grid.appendChild(card);
            });

            addListeners();
        } catch (err) {
            console.error(err);
            grid.innerHTML = '<p style="color: #ef4444;">ERROR INITIALIZING TERMINAL</p>';
        }
    };

    const updateStatus = async (id, status) => {
        try {
            const res = await fetch(`/admin/projects/${id}/status`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status })
            });
            if (res.ok) fetchPending();
            else window.showCustomAlert("Error updating status.", { title: "System Error" });
        } catch (err) {
            console.error(err);
            window.showCustomAlert("Terminal connection error.", { title: "System Error" });
        }
    };

    const addListeners = () => {
        document.querySelectorAll('.approve-btn').forEach(b => {
            b.addEventListener('click', () => updateStatus(b.dataset.id, 'approved'));
        });
        document.querySelectorAll('.reject-btn').forEach(b => {
            b.addEventListener('click', () => updateStatus(b.dataset.id, 'rejected'));
        });
    };

    fetchPending();
});
