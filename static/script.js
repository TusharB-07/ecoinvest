document.addEventListener('DOMContentLoaded', () => {
    console.log("EcoInvest AI: Terminal Initialized");

    // Selectors
    const elements = {
        projectsGrid: document.getElementById('projects-grid'),
        myProjectsGrid: document.getElementById('my-projects-grid'),
        signupForm: document.getElementById('signup-form'),
        loginForm: document.getElementById('login-form'),
        startupForm: document.getElementById('startup-form'),
        investorForm: document.getElementById('investor-form'),
        projectImage: document.getElementById('project-image'),
        navUl: document.querySelector('nav ul'),
        activeCount: document.getElementById('active-count'),
        listFormContainer: document.getElementById('list-form-container'),
        toggleListBtn: document.getElementById('toggle-list-form'),
        cancelFormBtn: document.getElementById('cancel-form'),
        formTitle: document.getElementById('form-title'),
        formSubmitBtn: document.getElementById('form-submit-btn'),
        profileName: document.getElementById('profile-name'),
        searchBar: null // Dynamic
    };

    let editingProjectId = null;
    let allMarketProjects = [];
    let currentUser = null;

    const trackImages = {
        'Solar': [
            'https://images.unsplash.com/photo-1509391366360-2e959784a276?q=80&w=2072',
            'https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?q=80&w=2072'
        ],
        'Wind': [
            'https://images.unsplash.com/photo-1466611653911-95282fc3656b?q=80&w=2070',
            'https://images.unsplash.com/photo-1534229070859-21c22fd84ce3?q=80&w=2070'
        ],
        'EV': [
            'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?q=80&w=2072',
            'https://images.unsplash.com/photo-1569003339405-ea396a5a8a90?q=80&w=2070'
        ],
        'Carbon': [
            'https://images.unsplash.com/photo-1532601224476-15c79f2f7a51?q=80&w=2070',
            'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?q=80&w=2071'
        ],
        'WaterWaste': [
            'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?q=80&w=2070',
            'https://images.unsplash.com/photo-1478131143081-80f7f84ca84d?q=80&w=2070'
        ],
        'BioAgri': [
            'https://images.unsplash.com/photo-1464226184884-fa280b87c399?q=80&w=2070',
            'https://images.unsplash.com/photo-1530507629858-e4977d30e9e0?q=80&w=2070'
        ],
        'Hydrogen': [
            'https://images.unsplash.com/photo-1558449028-b53a39d100fc?q=80&w=2070',
            'https://images.unsplash.com/photo-1614730321146-b6fa6a46bc46?q=80&w=2074'
        ],
        'Other': [
            'https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=2072',
            'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?q=80&w=1948'
        ],
        'Default': [
            'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?q=80&w=1948'
        ]
    };

    const isProfileComplete = (user) => {
        return user && user.name && user.contact_email && user.avatar;
    };

    const getRiskColor = (level) => level === 'Low' ? '#1de9b6' : level === 'Medium' ? '#c5a059' : '#ef4444';
    const formatCurrency = (num) => { 
        const n = parseFloat(num); 
        if (isNaN(n)) return "0.00"; 
        if (n >= 10000000) return (n / 10000000).toFixed(2) + ' Cr'; 
        if (n >= 100000) return (n / 100000).toFixed(2) + ' L'; 
        if (n >= 1000) return (n / 1000).toFixed(1) + 'K'; 
        return n.toFixed(2); 
    };

    const toBase64 = file => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result);
        reader.onerror = error => reject(error);
    });

    window.showCustomAlert = (message, options = {}) => {
        const {
            title = 'SYSTEM ALERT',
            icon = '⚠️',
            onConfirm = null,
            confirmText = 'Confirm',
            cancelText = 'Cancel',
            isConfirm = false,
            duration = 3000,
            type = 'modal' // 'modal' or 'toast'
        } = options;

        if (type === 'toast') {
            let toast = document.getElementById('custom-toast');
            if (!toast) {
                const toastHtml = `
                    <div id="custom-toast" style="position: fixed; top: 30px; right: 30px; z-index: 10001; display: none; align-items: center; gap: 15px; background: rgba(8, 10, 9, 0.95); backdrop-filter: blur(20px); border: 1px solid var(--accent-gold); padding: 15px 25px; border-radius: 12px; box-shadow: 0 10px 40px rgba(0,0,0,0.5); transform: translateX(120%); transition: transform 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275);">
                        <div id="toast-icon" style="font-size: 1.5rem;"></div>
                        <div style="text-align: left;">
                            <h4 id="toast-title" style="font-family: 'Syncopate'; color: var(--accent-gold); font-size: 0.6rem; margin-bottom: 4px; letter-spacing: 1px;"></h4>
                            <p id="toast-message" style="color: #ccc; font-size: 0.75rem; margin: 0;"></p>
                        </div>
                    </div>
                `;
                document.body.insertAdjacentHTML('beforeend', toastHtml);
                toast = document.getElementById('custom-toast');
            }

            document.getElementById('toast-icon').innerText = icon;
            document.getElementById('toast-title').innerText = title.toUpperCase();
            document.getElementById('toast-message').innerText = message;

            toast.style.display = 'flex';
            setTimeout(() => { toast.style.transform = 'translateX(0)'; }, 10);

            setTimeout(() => {
                toast.style.transform = 'translateX(120%)';
                setTimeout(() => { 
                    toast.style.display = 'none'; 
                    if (onConfirm) onConfirm();
                }, 500);
            }, duration);
            return;
        }

        let alertModal = document.getElementById('custom-alert-modal');
        if (!alertModal) {
            const alertHtml = `
                <div id="custom-alert-modal" class="modal-overlay" style="display:none; z-index: 10000; background: rgba(0,0,0,0.6); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);">
                    <div class="modal-content" style="max-width: 450px; text-align: center; padding: 40px; border: 1px solid var(--accent-gold); background: #080a09; border-radius: 20px; opacity: 1 !important; transform: none !important;">
                        <div id="custom-alert-icon" style="font-size: 3rem; margin-bottom: 20px;"></div>
                        <h3 id="custom-alert-title" style="font-family: 'Syncopate'; color: var(--accent-gold); font-size: 1.2rem; margin-bottom: 20px; letter-spacing: 2px;"></h3>
                        <p id="custom-alert-message" style="color: #ccc; line-height: 1.6; font-size: 0.9rem; margin-bottom: 30px;"></p>
                        <div style="display: flex; gap: 15px; justify-content: center;">
                            <button id="alert-cancel" class="primary-btn" style="background: transparent; border: 1px solid #444; color: #888; width: auto; padding: 12px 25px;">Later</button>
                            <button id="alert-confirm" class="primary-btn" style="width: auto; padding: 12px 25px;"></button>
                        </div>
                    </div>
                </div>
            `;
            document.body.insertAdjacentHTML('beforeend', alertHtml);
            alertModal = document.getElementById('custom-alert-modal');
        }

        document.getElementById('custom-alert-icon').innerText = icon;
        document.getElementById('custom-alert-title').innerText = title.toUpperCase();
        document.getElementById('custom-alert-message').innerText = message;
        
        const confirmBtn = document.getElementById('alert-confirm');
        const cancelBtn = document.getElementById('alert-cancel');
        
        confirmBtn.innerText = confirmText;
        cancelBtn.innerText = cancelText;
        cancelBtn.style.display = isConfirm ? 'block' : 'none';

        alertModal.style.display = 'flex';
        alertModal.style.opacity = '0';
        setTimeout(() => { alertModal.style.opacity = '1'; }, 10);

        const close = () => {
            alertModal.style.opacity = '0';
            setTimeout(() => { alertModal.style.display = 'none'; }, 300);
        };

        confirmBtn.onclick = () => {
            close();
            if (onConfirm) onConfirm();
        };

        cancelBtn.onclick = () => {
            close();
        };
    };

    const promptProfileCompletion = () => {
        showCustomAlert(
            "A profile photo, name, and public contact email are required to interact with the marketplace. Complete your profile now?",
            {
                title: "Profile Incomplete",
                isConfirm: true,
                confirmText: "Complete Now",
                cancelText: "Later",
                onConfirm: () => {
                    if (window.location.pathname.includes('startup.html') || window.location.pathname.includes('dashboard') || window.location.pathname.includes('investor.html')) {
                        if (typeof window.switchTab === 'function') {
                            window.switchTab('profile');
                        } else if (document.getElementById('tab-profile')) {
                            document.getElementById('tab-profile').click();
                        }
                    } else {
                        window.location.href = '/dashboard';
                    }
                }
            }
        );
    };

    // Modal Injection - REFINED SIDE-BY-SIDE STORY LAYOUT
    if (!document.getElementById('venture-modal')) {
        const modalHtml = `
            <div class="modal-overlay" id="venture-modal" style="display:none;">
                <div class="modal-content">
                    <button class="close-modal">&times;</button>
                    <div class="modal-hero">
                        <img id="modal-img" src="" alt="Hero">
                    </div>
                    <div class="modal-body">
                        <!-- Modal Header -->
                        <div style="display: flex; justify-content: space-between; align-items: start; gap: 20px;">
                            <div>
                                <span id="modal-tag" style="background: rgba(197,160,89,0.15); border: 1px solid var(--accent-gold); color: var(--accent-gold); padding: 5px 15px; border-radius: 20px; font-size: 0.6rem; font-weight: 800; letter-spacing: 2px; text-transform: uppercase; font-family: 'Syncopate';">Climate Tech</span>
                                <h2 id="modal-title" style="font-family: 'Syncopate'; font-size: 2.2rem; color: #fff; margin-top: 15px; line-height: 1.1;">Venture Name</h2>
                                <p style="color: #888; font-size: 0.85rem; margin-top: 10px; display: flex; align-items: center; gap: 8px;">
                                    <span style="color: var(--accent-gold); font-size: 1rem;">◆</span> 
                                    <span id="modal-loc" style="color: #aaa; letter-spacing: 1px;">Location</span>
                                </p>
                            </div>
                            <div id="modal-risk" style="padding: 10px 25px; font-size: 0.75rem; font-weight: 800; border-radius: 30px; letter-spacing: 2px; border: 1px solid; font-family: 'Syncopate'; text-align: center; min-width: 140px;">Low Risk</div>
                        </div>

                        <div class="modal-grid">
                            <!-- LEFT COLUMN: The Context & Action -->
                            <div style="display: flex; flex-direction: column; gap: 30px;">
                                <div>
                                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px; padding-bottom: 8px; border-bottom: 1px solid rgba(255,255,255,0.05);">
                                        <h4 style="font-family: 'Syncopate'; font-size: 0.65rem; color: var(--accent-gold); letter-spacing: 3px; text-transform: uppercase;">✦ Executive Summary</h4>
                                        <a id="modal-web" href="#" target="_blank" style="color: #38bdf8; font-size: 0.7rem; text-decoration: none; font-weight: 700; letter-spacing: 1px;">🔗 VENTURE WEBSITE</a>
                                    </div>
                                    <p id="modal-desc" style="color: #bbb; line-height: 1.9; font-size: 0.95rem; background: rgba(255,255,255,0.02); border-left: 3px solid var(--accent-gold); padding: 20px 25px; border-radius: 0 12px 12px 0;"></p>
                                </div>

                                <div style="background: rgba(197,160,89,0.05); border: 1px solid rgba(197,160,89,0.25); padding: 20px 25px; border-radius: 18px;">
                                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 15px;">
                                        <div>
                                            <span style="font-size: 0.5rem; color: var(--accent-gold); letter-spacing: 2px; font-weight: 800; text-transform: uppercase;">Capital Requested</span>
                                            <h3 id="modal-target" style="font-family: 'Syncopate'; font-size: 1.1rem; margin: 5px 0; color: #fff;">₹0.00</h3>
                                        </div>
                                        <div>
                                            <span style="font-size: 0.5rem; color: var(--accent-gold); letter-spacing: 2px; font-weight: 800; text-transform: uppercase;">Valuation</span>
                                            <h3 id="modal-valuation" style="font-family: 'Syncopate'; font-size: 1.1rem; margin: 5px 0; color: #fff;">₹0.00</h3>
                                        </div>
                                    </div>
                                    <p style="font-size: 0.55rem; color: #666; letter-spacing: 1px; text-transform: uppercase; margin-bottom: 15px;">Institutional Requirement</p>
                                    <button id="modal-close-btn-alt" class="primary-btn" style="padding: 12px; font-size: 0.75rem; border-radius: 30px; letter-spacing: 1.5px; width: 100%; background: #222; color: #fff; border: 1px solid #444;">Back to Market</button>
                                </div>
                            </div>

                            <!-- RIGHT COLUMN: Identity & Intelligence -->
                            <div style="display: flex; flex-direction: column; gap: 20px;">
                                <!-- Founder Box at the Top -->
                                <div class="founder-box-premium" id="modal-founder-trigger">
                                    <h4 style="font-family: 'Syncopate'; font-size: 0.55rem; color: var(--accent-gold); letter-spacing: 2px; text-transform: uppercase; margin-bottom: 15px;">Founder Profile</h4>
                                    <div style="display: flex; gap: 15px; align-items: center;">
                                        <img id="modal-founder-avatar" src="" style="width: 50px; height: 50px; border-radius: 50%; border: 2px solid var(--accent-gold); object-fit: cover;">
                                        <div>
                                            <p id="modal-founder" style="color: #fff; font-weight: 800; font-size: 1.1rem;"></p>
                                            <p id="view-identity-label" style="font-size: 0.55rem; color: var(--accent-gold); text-transform: uppercase; font-weight: 700; margin-top: 3px;">View Profile ↗</p>
                                        </div>
                                    </div>

                                    <div id="founder-deep-dive" class="identity-expanded">
                                        <div style="display: grid; grid-template-columns: 1fr; gap: 12px; margin-bottom: 20px;">
                                            <div style="display: flex; align-items: center; gap: 10px;">
                                                <span style="color: var(--accent-gold); font-size: 0.8rem;">✉</span>
                                                <p id="pub-email" style="color: #fff; font-weight: 700; font-size: 0.85rem; letter-spacing: 0.5px;"></p>
                                            </div>
                                            <div style="display: flex; align-items: center; gap: 10px;">
                                                <span style="color: var(--accent-gold); font-size: 0.8rem;">📍</span>
                                                <p id="pub-loc" style="color: #888; font-size: 0.75rem; font-weight: 500;"></p>
                                            </div>
                                        </div>

                                        <div id="bio-container" style="margin-bottom: 20px; display: none;">
                                            <p style="font-size: 0.55rem; color: var(--accent-gold); text-transform: uppercase; letter-spacing: 2px; margin-bottom: 8px; font-family: 'Syncopate';">Professional Bio</p>
                                            <p id="pub-bio" style="color: #ccc; line-height: 1.7; font-size: 0.85rem; padding: 12px; background: rgba(255,255,255,0.02); border-radius: 8px; border-left: 2px solid var(--accent-gold); font-style: italic;"></p>
                                        </div>

                                        <a id="pub-linkedin" href="#" target="_blank" class="primary-btn" style="text-decoration: none; display: none; padding: 12px; font-size: 0.6rem; text-align: center; border-radius: 8px; letter-spacing: 1px;">Verified LinkedIn Profile</a>
                                    </div>
                                </div>

                                <!-- AI Intelligence below Founder -->
                                <div class="ai-report-container" style="margin-bottom: 0;">
                                    <div class="ai-report-header">
                                        <span>AI INTELLIGENCE</span>
                                        <span class="badge-ai" style="background: rgba(197, 160, 89, 0.2); color: var(--accent-gold); font-size: 0.55rem;">VERIFIED: 94%</span>
                                    </div>
                                    <div class="ai-scores-grid">
                                        <div class="ai-score-item">
                                            <div class="circular-gauge" id="gauge-risk" style="--score-deg: 0deg;">
                                                <span id="score-risk">0</span>
                                            </div>
                                            <span class="gauge-label">Risk</span>
                                        </div>
                                        <div class="ai-score-item">
                                            <div class="circular-gauge" id="gauge-impact" style="--score-deg: 0deg;">
                                                <span id="score-impact">0</span>
                                            </div>
                                            <span class="gauge-label">Impact</span>
                                        </div>
                                        <div class="ai-score-item">
                                            <div class="circular-gauge" id="gauge-viability" style="--score-deg: 0deg;">
                                                <span id="score-viability">0</span>
                                            </div>
                                            <span class="gauge-label">Viability</span>
                                        </div>
                                    </div>
                                    <div class="ai-summary-box" id="modal-ai-summary" style="font-size: 0.8rem; line-height: 1.6;">
                                        Analyzing asset data...
                                    </div>
                                    
                                    <div class="simulator-container">
                                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 15px; border-bottom: 1px solid rgba(255,255,255,0.05); padding-bottom: 10px;">
                                            <div>
                                                <p style="font-size: 0.45rem; color: #555; text-transform: uppercase;">Est. ROI</p>
                                                <p id="stat-roi" style="font-family: 'Syncopate'; font-size: 0.75rem; color: #1de9b6;"></p>
                                            </div>
                                            <div>
                                                <p style="font-size: 0.45rem; color: #555; text-transform: uppercase;">Payback</p>
                                                <p id="stat-payback" style="font-family: 'Syncopate'; font-size: 0.75rem; color: #fff;"></p>
                                            </div>
                                        </div>
                                        <div class="simulator-label">
                                            <span>Simulate Capital Impact</span>
                                            <span id="sim-value" style="color: var(--accent-gold); font-weight: 800;">₹5.0 L</span>
                                        </div>
                                        <input type="range" id="impact-slider" min="100000" max="10000000" step="100000" value="500000">
                                        <p style="font-size: 0.65rem; color: #1de9b6; margin-top: 12px; text-align: right; font-weight: 600;">Projected Offset: <span id="projected-offset">120</span> Tons CO2</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHtml);
    }

    window.showPublicProfile = async (userId) => {
        if (!userId) return;
        const deepDive = document.getElementById('founder-deep-dive');
        const label = document.getElementById('view-identity-label');
        const bioContainer = document.getElementById('bio-container');
        
        // Prevent clicking inside the expanded area from closing the box
        deepDive.onclick = (e) => e.stopPropagation();

        // Toggle logic
        if (deepDive.classList.contains('active')) {
            deepDive.classList.remove('active');
            label.innerText = 'View Profile ↗';
            return;
        }

        deepDive.classList.add('active');
        label.innerText = 'Verifying Profile...';

        try {
            const res = await fetch(`/profile/${userId}`);
            if (!res.ok) {
                label.innerText = 'Profile Locked';
                return;
            }
            const data = await res.json();
            
            // Populate Data - Ensure visibility
            document.getElementById('pub-email').innerText = data.contact_email || 'Verified Institutional Member';
            document.getElementById('pub-loc').innerText = data.location || 'Global Operations';
            
            const bioEl = document.getElementById('pub-bio');
            if (data.bio) { 
                bioEl.innerText = data.bio; 
                bioContainer.style.display = 'block';
                bioContainer.style.opacity = '1'; 
            } else { 
                bioContainer.style.display = 'none'; 
            }

            const li = document.getElementById('pub-linkedin');
            if (data.linkedin) { 
                li.href = data.linkedin; 
                li.style.display = 'block';
                li.style.opacity = '1';
            } else { 
                li.style.display = 'none'; 
            }

            label.innerText = 'Hide Profile ↙';
        } catch (err) { 
            console.error("Profile Fetch Error:", err);
            label.innerText = 'Connection Error';
            deepDive.classList.remove('active');
        }
    };

    const modal = document.getElementById('venture-modal');
    const closeModal = () => { if(modal) modal.style.display = 'none'; };
    if(modal) {
        modal.querySelector('.close-modal').addEventListener('click', closeModal);
        modal.addEventListener('click', (e) => { if(e.target === modal) closeModal(); });
    }

    window.showVentureDetails = (project) => {
        if (!modal) return;
        
        // Instant Reset for Smooth Feel
        const deepDive = document.getElementById('founder-deep-dive');
        deepDive.classList.remove('active');
        document.getElementById('view-identity-label').innerText = 'View Profile ↗';
        
        // Data Mapping
        const track = project.solutionType || 'Default';
        const pool = trackImages[track] || trackImages['Default'];
        document.getElementById('modal-img').src = project.image || pool[0];
        document.getElementById('modal-title').innerText = project.startupName || 'Venture Name';
        document.getElementById('modal-tag').innerText = project.solutionType || 'Climate Tech';
        document.getElementById('modal-loc').innerText = project.location || 'India';
        document.getElementById('modal-desc').innerText = project.description || 'No description provided.';
        document.getElementById('modal-founder').innerText = project.founderName || 'Lead Innovator';
        
        document.getElementById('modal-founder-avatar').src = project.founderAvatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(project.founderName)}&background=c5a059&color=fff`;

        const trigger = document.getElementById('modal-founder-trigger');
        trigger.style.cursor = 'pointer';
        trigger.onclick = (e) => { 
            e.stopPropagation(); 
            showPublicProfile(project.userId); 
        };
        
        const riskEl = document.getElementById('modal-risk');
        const level = project.riskLevel || 'Medium';
        const riskColors = { Low: '#1de9b6', Medium: '#c5a059', High: '#ef4444' };
        riskEl.innerText = level + ' Risk';
        riskEl.style.color = riskColors[level];
        riskEl.style.borderColor = riskColors[level];
        riskEl.style.background = `${riskColors[level]}15`;

        document.getElementById('modal-target').innerText = `₹${formatCurrency(project.fundingRequired)}`;
        document.getElementById('modal-valuation').innerText = `₹${formatCurrency(project.valuation || 0)}`;
        
        // AI Integration - Mapping from scoreBreakdown (0-20 each) to percentages
        const breakdown = project.scoreBreakdown || { impact: 15, innovation: 15, feasibility: 15, scalability: 15, market_fit: 15 };
        const rScore = project.aiScore || 75; // Overall AI Score
        
        const impactPct = (breakdown.impact / 20) * 100;
        const viabilityPct = ((breakdown.feasibility + (breakdown.market_fit || 0)) / 40) * 100;
        
        const scoreRiskEl = document.getElementById('score-risk');
        if(scoreRiskEl) {
            scoreRiskEl.innerText = rScore;
            document.getElementById('gauge-risk').style.setProperty('--score-deg', `${(rScore/100)*360}deg`);
            document.getElementById('score-impact').innerText = Math.round(impactPct);
            document.getElementById('gauge-impact').style.setProperty('--score-deg', `${(impactPct/100)*360}deg`);
            document.getElementById('score-viability').innerText = Math.round(viabilityPct);
            document.getElementById('gauge-viability').style.setProperty('--score-deg', `${(viabilityPct/100)*360}deg`);
            
            document.getElementById('modal-ai-summary').innerHTML = `
                <div style="background: rgba(197,160,89,0.08); padding: 15px; border-radius: 12px; border-left: 3px solid var(--accent-gold); margin-bottom: 15px;">
                    <p style="font-size: 0.6rem; color: var(--accent-gold); font-family: 'Syncopate'; margin-bottom: 8px;">AI THESIS</p>
                    <p style="color: #fff; line-height: 1.5; font-style: italic;">"${project.investmentThesis || project.recommendation || "Venture aligns with high-impact climate goals."}"</p>
                </div>
                <div style="font-size: 0.65rem; color: #888; display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
                    ${project.riskFactors ? project.riskFactors.map(f => `<span style="display:flex; align-items:center; gap:5px;"><span style="color:${riskColors[level]}">●</span> ${f}</span>`).join('') : ''}
                </div>
            `;

            // Populate Venture Audit
            const audit = project.ventureAudit || { marketAnalysis: "Pending", technicalFeasibility: "Pending", impactVerifiability: "Pending" };
            const auditMarket = document.getElementById('audit-market');
            if (auditMarket) auditMarket.innerText = audit.marketAnalysis;
            const auditTech = document.getElementById('audit-tech');
            if (auditTech) auditTech.innerText = audit.technicalFeasibility;
            const auditImpact = document.getElementById('audit-impact');
            if (auditImpact) auditImpact.innerText = audit.impactVerifiability;

            // Populate Stats
            const stats = project.projectedStats || { roi: "—", paybackPeriod: "—" };
            document.getElementById('stat-roi').innerText = stats.roi;
            document.getElementById('stat-payback').innerText = stats.paybackPeriod;

            const slider = document.getElementById('impact-slider');
            const simValue = document.getElementById('sim-value');
            const projOffset = document.getElementById('projected-offset');
            slider.oninput = (e) => {
                const val = parseInt(e.target.value);
                simValue.innerText = `₹${formatCurrency(val)}`;
                projOffset.innerText = Math.floor((val / 100000) * (impactPct / 10));
            };
            slider.value = 500000;
            slider.dispatchEvent(new Event('input'));
        }

        const webLink = document.getElementById('modal-web');
        if (project.website) { 
            webLink.href = project.website; 
            webLink.innerText = `🔗 ${project.website.replace(/^https?:\/\//, '').replace(/\/$/, '')}`;
            webLink.style.display = 'block'; 
        } else { 
            webLink.style.display = 'none'; 
        }
        
        const closeBtnAlt = document.getElementById('modal-close-btn-alt');
        if (closeBtnAlt) {
            closeBtnAlt.onclick = (e) => { e.stopPropagation(); closeModal(); };
        }

        // Show Modal with smooth transition
        modal.style.opacity = '0';
        modal.style.display = 'flex';
        setTimeout(() => { modal.style.opacity = '1'; }, 10);
    };

    const createProjectCard = (project, isOwner = false, index = 0) => {
        try {
            const card = document.createElement('div');
            card.className = 'project-card glass-card';
            card.style.cursor = 'pointer';
            card.style.height = 'auto';
            card.style.flexDirection = 'column';
            card.style.width = '100%';

            card.addEventListener('click', (e) => {
                if(!e.target.closest('button') && !e.target.closest('.action-icon') && !e.target.closest('.action-icon-del') && !e.target.closest('.pub-profile-trigger')) {
                    showVentureDetails(project);
                }
            });

            let displayImage = project.image;
            if (!displayImage) { 
                const track = project.solutionType || 'Default'; 
                const pool = trackImages[track] || trackImages['Default']; 
                const seed = project._id ? project._id.charCodeAt(0) : index;
                displayImage = pool[seed % pool.length]; 
            }
            
            const status = project.status || 'approved';
            const statusLabel = status === 'pending' ? 'PENDING REVIEW' : status.toUpperCase();
            const statusColor = status === 'approved' ? '#1de9b6' 
                : status === 'ai_scored' ? '#3b82f6' 
                : status === 'pending' ? '#f59e0b' 
                : '#ef4444';
            
            card.innerHTML = `
                <div style="position:relative; height:220px; overflow:hidden; border-radius:16px 16px 0 0;">
                    <img src="${displayImage}" style="width:100%; height:100%; object-fit:cover; filter:saturate(0.8) brightness(0.75); transition:transform 0.5s ease;" onerror="this.src='https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?q=80&w=1948'">
                    <div style="position:absolute; bottom:0; left:0; width:100%; height:60%; background:linear-gradient(transparent, rgba(8,10,9,0.97));"></div>
                    <div style="position:absolute; top:12px; left:12px; background:rgba(197,160,89,0.15); backdrop-filter:blur(8px); border:1px solid rgba(197,160,89,0.5); color:var(--accent-gold); padding:4px 12px; border-radius:20px; font-size:0.58rem; font-weight:800; letter-spacing:1.5px; font-family:'Syncopate';">
                        ${project.solutionType || 'Climate'}
                    </div>
                    <div style="position:absolute; top:12px; right:12px; background:rgba(0,0,0,0.5); backdrop-filter:blur(8px); border:1px solid rgba(197,160,89,0.4); color:var(--accent-gold); padding:4px 10px; border-radius:20px; font-size:0.58rem; font-family:'Syncopate'; display:flex; align-items:center; gap:5px;">
                        <span style="width:5px;height:5px;border-radius:50%;background:var(--accent-gold);box-shadow:0 0 6px var(--accent-gold);animation:pulse-ai 2s infinite;"></span>
                        AI ${project.aiScore || 82}
                    </div>
                    ${isOwner ? `
                        <div class="action-btn-group">
                            <div class="action-btn edit-trigger" title="Edit Listing">
                                <svg viewBox="0 0 24 24"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>
                            </div>
                            <div class="action-btn del del-trigger" title="Delete Venture">
                                <svg viewBox="0 0 24 24"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>
                            </div>
                        </div>
                        <div style="position: absolute; top: 12px; left: 12px; z-index: 10;">
                            <span class="badge-ai" style="background: ${statusColor}; color: #000; font-size: 0.5rem; padding: 4px 8px; border-radius: 4px; border: 1px solid rgba(0,0,0,0.1);">${statusLabel}</span>
                        </div>
                    ` : ''}
                    <div style="position:absolute; bottom:14px; left:16px; right:16px;">
                        <h3 style="font-family:'Syncopate'; font-size:1rem; font-weight:700; color:#fff; line-height:1.2; text-shadow:0 2px 10px rgba(0,0,0,0.8);">${project.startupName}</h3>
                        <p style="font-size: 0.65rem; color: #ddd; margin-top: 5px; line-height: 1.3; font-style: italic; opacity: 0.9;">
                            ${project.shortPitch || (project.description ? project.description.substring(0, 60) + '...' : 'Innovating for a greener tomorrow.')}
                        </p>
                        <p class="pub-profile-trigger" style="font-size:0.6rem; color:var(--accent-gold); margin-top:8px; font-weight:700; letter-spacing:1px; text-transform:uppercase; display:flex; align-items:center; gap:6px; cursor: pointer;">
                            <span style="opacity:0.6; font-weight:400; font-size:0.5rem;">PROPOSED BY</span> 
                            <span style="border-bottom: 1px solid rgba(197, 160, 89, 0.4); padding-bottom: 1px; color: #fff;">${project.founderName || 'Innovator'}</span>
                        </p>
                    </div>
                </div>
                <div style="padding:16px; display:flex; flex-direction:column; gap:10px; background:#111410; border-radius:0 0 16px 16px; border:1px solid rgba(197,160,89,0.12); border-top:none; flex: 1;">
                    <div style="display:flex; justify-content:space-between; align-items:center; padding-bottom:10px; border-bottom:1px solid rgba(255,255,255,0.05);">
                        <div style="text-align:left;">
                            <p style="font-family:'Syncopate'; font-size:0.95rem; font-weight:700; color:#fff;">₹${formatCurrency(project.fundingRequired)}</p>
                            <p style="font-size:0.6rem; color:#666; text-transform:uppercase; letter-spacing:1px;">Capital Required</p>
                        </div>
                        <div style="width:1px; height:30px; background:rgba(255,255,255,0.08);"></div>
                        <div style="text-align:right;">
                            <p style="font-family:'Syncopate'; font-size:0.95rem; font-weight:700; color:#fff;">₹${formatCurrency(project.valuation || 0)}</p>
                            <p style="font-size:0.6rem; color:#666; text-transform:uppercase; letter-spacing:1px;">Valuation</p>
                        </div>
                    </div>
                    ${!isOwner ? `<button class="view-trigger" style="width:100%; background:linear-gradient(135deg,#c5a059,#e2c285); color:#000; border:none; padding:11px; border-radius:30px; font-weight:800; font-size:0.72rem; cursor:pointer; letter-spacing:2px; font-family:'Montserrat'; box-shadow:0 4px 16px rgba(197,160,89,0.25); transition:box-shadow 0.3s;">VIEW VENTURE</button>` : `<span style="text-align:center; font-size:0.6rem; color:#555; border:1px solid #222; padding:8px; border-radius:8px; letter-spacing:1px; margin-top: auto;">YOUR VENTURE</span>`}
                </div>
            `;

            if (isOwner) {
                const editBtn = card.querySelector('.edit-trigger');
                const delBtn = card.querySelector('.del-trigger');
                if(editBtn) editBtn.onclick = (e) => { e.stopPropagation(); handleEditProject(project); };
                if(delBtn) delBtn.onclick = (e) => { e.stopPropagation(); handleDeleteProject(project._id); };
            } else {
                const trigger = card.querySelector('.view-trigger');
                if(trigger) trigger.onclick = (e) => { e.stopPropagation(); showVentureDetails(project); };
            }

            const pubTrigger = card.querySelector('.pub-profile-trigger');
            if(pubTrigger) pubTrigger.onclick = (e) => { 
                e.stopPropagation(); 
                showVentureDetails(project);
                setTimeout(() => showPublicProfile(project.userId), 500);
            };

            return card;
        } catch (err) { console.error(err); return null; }
    };

    const renderProjectsGrid = (projects, container, isOwner = false) => {
        if (!container) return;
        container.innerHTML = '';
        if (!projects || projects.length === 0) { container.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 50px; color: #555; font-family: Syncopate;">No Active Ventures Found</div>'; return; }
        projects.forEach((p, i) => { const card = createProjectCard(p, isOwner, i); if(card) container.appendChild(card); });
    };

    const showSkeletons = (container, count = 3) => {
        if (!container) return;
        container.innerHTML = '';
        for (let i = 0; i < count; i++) {
            const skeleton = document.createElement('div');
            skeleton.className = 'project-card glass-card skeleton';
            skeleton.style.height = '400px';
            skeleton.style.border = 'none';
            container.appendChild(skeleton);
        }
    };

    const performSearch = async (query) => {
        if (!query) return;
        
        const overlay = document.getElementById('search-results-overlay');
        const grid = document.getElementById('search-results-grid');
        const title = document.getElementById('search-results-title');
        
        if (!overlay || !grid) return;
        
        overlay.style.display = 'block';
        title.innerHTML = `DATABASE EXPLORER <span>"${query.toUpperCase()}"</span>`;
        showSkeletons(grid, 3);
        
        try {
            const res = await fetch(`/search/results?q=${encodeURIComponent(query)}`);
            if (res.ok) {
                const projects = await res.json();
                renderProjectsGrid(projects, grid, false);
            }
        } catch (err) {
            console.error("Search error", err);
        }
    };

    const highlightText = (text, query) => {
        const index = text.toLowerCase().indexOf(query.toLowerCase());
        if (index === -1) return text;
        const before = text.substring(0, index);
        const match = text.substring(index, index + query.length);
        const after = text.substring(index + query.length);
        return `${before}<span style="font-weight: 700; color: var(--accent-gold);">${match}</span>${after}`;
    };

    const attachSearchListener = () => {
        const containers = document.querySelectorAll('.search-container');
        
        containers.forEach(container => {
            const bar = container.querySelector('.search-bar');
            const suggestionsList = container.querySelector('.search-suggestions');
            let debounceTimer;
            let activeIndex = -1;
            let currentSuggestions = [];

            const updateActiveItem = () => {
                const items = suggestionsList.querySelectorAll('.suggestion-item');
                items.forEach((item, i) => {
                    if (i === activeIndex) {
                        item.classList.add('active');
                        item.scrollIntoView({ block: 'nearest' });
                    } else {
                        item.classList.remove('active');
                    }
                });
            };

            bar.addEventListener('input', (e) => {
                const term = e.target.value.trim();
                clearTimeout(debounceTimer);
                activeIndex = -1;
                
                if (term.length < 2) {
                    suggestionsList.style.display = 'none';
                    return;
                }

                debounceTimer = setTimeout(async () => {
                    try {
                        const res = await fetch(`/search/suggestions?q=${encodeURIComponent(term)}`);
                        if (res.ok) {
                            currentSuggestions = await res.json();
                            if (currentSuggestions.length > 0) {
                                suggestionsList.innerHTML = currentSuggestions.map((s, i) => `
                                    <div class="suggestion-item" data-text="${s.text}" data-index="${i}">
                                        <span class="icon">${s.type === 'project' ? '🚀' : s.type === 'founder' ? '👤' : '🏷️'}</span>
                                        <span class="text">${highlightText(s.text, term)}</span>
                                        <span class="type">${s.type}</span>
                                    </div>
                                `).join('');
                                suggestionsList.style.display = 'block';

                                suggestionsList.querySelectorAll('.suggestion-item').forEach(item => {
                                    item.addEventListener('click', () => {
                                        bar.value = item.dataset.text;
                                        suggestionsList.style.display = 'none';
                                        performSearch(bar.value);
                                    });
                                    item.addEventListener('mouseenter', () => {
                                        activeIndex = parseInt(item.dataset.index);
                                        updateActiveItem();
                                    });
                                });
                            } else {
                                suggestionsList.style.display = 'none';
                            }
                        }
                    } catch (err) {
                        console.error("Suggestions error", err);
                    }
                }, 300);
            });

            bar.addEventListener('keydown', (e) => {
                const items = suggestionsList.querySelectorAll('.suggestion-item');
                
                if (suggestionsList.style.display === 'block' && items.length > 0) {
                    if (e.key === 'ArrowDown') {
                        e.preventDefault();
                        activeIndex = (activeIndex + 1) % items.length;
                        updateActiveItem();
                    } else if (e.key === 'ArrowUp') {
                        e.preventDefault();
                        activeIndex = (activeIndex - 1 + items.length) % items.length;
                        updateActiveItem();
                    } else if (e.key === 'Enter' && activeIndex > -1) {
                        e.preventDefault();
                        const selectedItem = items[activeIndex];
                        bar.value = selectedItem.dataset.text;
                        suggestionsList.style.display = 'none';
                        performSearch(bar.value);
                    } else if (e.key === 'Escape') {
                        suggestionsList.style.display = 'none';
                        activeIndex = -1;
                    }
                } else if (e.key === 'Enter') {
                    performSearch(bar.value.trim());
                }
            });

            // Close suggestions when clicking outside
            document.addEventListener('click', (e) => {
                if (!container.contains(e.target)) {
                    suggestionsList.style.display = 'none';
                }
            });
        });
    };

    const updateNav = (user) => {
        if (!elements.navUl) return;
        const searchHtml = `
            <li class="search-container">
                <input type="text" class="search-bar" placeholder="Search listings...">
                <div class="search-suggestions"></div>
            </li>
        `;
        if (user && user.user_id) {
            elements.navUl.innerHTML = `
                ${searchHtml}
                <li><a href="/#projects">Marketplace</a></li>
                <li><a href="/dashboard">My Dashboard</a></li>
                ${user.role === 'admin' ? '<li><a href="/admin">Admin Terminal</a></li>' : ''}
                <li style="display: flex; align-items: center; gap: 10px; margin-left: 15px; padding-left: 15px; border-left: 1px solid rgba(255,255,255,0.1);">
                    <a href="/logout" class="login-btn" style="padding: 8px 15px; font-size: 0.6rem;">Logout</a>
                </li>
            `;
        } else {
            elements.navUl.innerHTML = `
                ${searchHtml}
                <li><a href="/#projects">Marketplace</a></li>
                <li><a href="/signup">Create Account</a></li>
                <li><a href="/login" class="login-btn">Login</a></li>
            `;
        }
        
        if (!document.getElementById('search-results-overlay')) {
            const overlayHtml = `
                <div id="search-results-overlay" class="search-results-overlay">
                    <div class="search-results-header">
                        <h2 id="search-results-title" style="font-family: 'Syncopate'; color: var(--accent-gold); letter-spacing: 2px;">SEARCH RESULTS</h2>
                        <button id="close-search" class="primary-btn" style="width: auto; padding: 10px 25px;">Back to Home</button>
                    </div>
                    <div id="search-results-grid" class="search-results-grid"></div>
                </div>
            `;
            document.body.insertAdjacentHTML('beforeend', overlayHtml);
            document.getElementById('close-search').addEventListener('click', () => {
                document.getElementById('search-results-overlay').style.display = 'none';
            });
        }

        attachSearchListener();
        
        // Preserve search value if redirecting
        const urlParams = new URLSearchParams(window.location.search);
        const searchQuery = urlParams.get('search');
        if (searchQuery) {
            const bar = document.querySelector('.search-bar');
            if (bar) {
                bar.value = searchQuery;
                performSearch(searchQuery);
            }
        }
    };

    const renderInvestorChart = (projects) => {
        const ctx = document.getElementById('portfolioChart');
        if (!ctx) return;
        
        const counts = {};
        projects.forEach(p => {
            const type = p.solutionType || 'Other';
            counts[type] = (counts[type] || 0) + 1;
        });

        new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: Object.keys(counts),
                datasets: [{
                    data: Object.values(counts),
                    backgroundColor: ['#c5a059', '#1de9b6', '#3b82f6', '#8b5cf6', '#ef4444', '#f59e0b'],
                    borderWidth: 0,
                    hoverOffset: 10
                }]
            },
            options: {
                cutout: '70%',
                plugins: {
                    legend: { position: 'bottom', labels: { color: '#888', font: { family: 'Montserrat', size: 10 } } }
                }
            }
        });
    };

    const renderStartupChart = () => {
        const ctx = document.getElementById('growthChart');
        if (!ctx) return;

        const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN'];
        const randomData = months.map(() => Math.floor(Math.random() * 40 + 30));

        if (window.myGrowthChart) window.myGrowthChart.destroy();

        window.myGrowthChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: months,
                datasets: [{
                    label: 'Momentum',
                    data: randomData,
                    borderColor: '#c5a059',
                    backgroundColor: 'rgba(197, 160, 89, 0.1)',
                    fill: true,
                    tension: 0.4,
                    borderWidth: 3,
                    pointRadius: 0,
                    hoverPointRadius: 6
                }]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                scales: { y: { display: false }, x: { grid: { display: false }, ticks: { color: '#444', font: { family: 'Syncopate', size: 8 } } } },
                plugins: { legend: { display: false } }
            }
        });
    };

    const init = async () => {
        try {
            // Check for pending success messages
            const pendingMessage = sessionStorage.getItem('loginSuccess');
            if (pendingMessage) {
                const msgData = JSON.parse(pendingMessage);
                setTimeout(() => {
                    window.showCustomAlert(msgData.message, { 
                        title: msgData.title, 
                        icon: msgData.icon, 
                        type: "toast",
                        duration: 3000
                    });
                }, 500);
                sessionStorage.removeItem('loginSuccess');
            }

            if (elements.projectsGrid) showSkeletons(elements.projectsGrid, 3);
            if (elements.myProjectsGrid) showSkeletons(elements.myProjectsGrid, 1);

            const profileRes = await fetch('/profile');
            currentUser = (profileRes.ok) ? await profileRes.json() : null;
            updateNav(currentUser);
            
            if (currentUser) {
                const profileDisplayName = document.getElementById('profile-display-name');
                const fullName = currentUser.name || (currentUser.firstName ? `${currentUser.firstName} ${currentUser.lastName}` : "User Profile");
                if (profileDisplayName) {
                    profileDisplayName.innerText = fullName;
                    const profileDisplayEmail = document.getElementById('profile-display-email');
                    if (profileDisplayEmail) profileDisplayEmail.innerText = `USER ID: ${currentUser.user_id}`;
                    
                    const fName = document.getElementById('profile-firstName-input');
                    if (fName) fName.value = currentUser.firstName || '';
                    
                    const lName = document.getElementById('profile-lastName-input');
                    if (lName) lName.value = currentUser.lastName || '';
                    
                    const oldNameInput = document.getElementById('profile-name-input');
                    if (oldNameInput) oldNameInput.value = fullName;

                    const pEmailInput = document.getElementById('profile-display-email-input');
                    if (pEmailInput) pEmailInput.value = currentUser.account_email || '';
                    
                    const contactEmailInput = document.getElementById('profile-contact-email-input');
                    if (contactEmailInput) contactEmailInput.value = currentUser.contact_email || '';
                    
                    const bioInput = document.getElementById('profile-bio-input');
                    if (bioInput) bioInput.value = currentUser.bio || '';
                    
                    const linkedinInput = document.getElementById('profile-linkedin-input');
                    if (linkedinInput) linkedinInput.value = currentUser.linkedin || '';
                    
                    const locationInput = document.getElementById('profile-location-input');
                    if (locationInput) locationInput.value = currentUser.location || '';
                    
                    const companyInput = document.querySelector('[name="organization"]');
                    if (companyInput) companyInput.value = currentUser.company || '';

                    const focusInput = document.querySelector('[name="investmentFocus"]');
                    if (focusInput) focusInput.value = currentUser.investmentFocus || 'Solar';

                    const avatarPreview = document.getElementById('profile-avatar-preview');
                    if (currentUser.avatar && avatarPreview) avatarPreview.src = currentUser.avatar;
                }

                if (elements.myProjectsGrid) {
                    const res = await fetch(`/projects?user_id=${currentUser.user_id}`); 
                    if(res.ok) { 
                        const projects = await res.json(); 
                        if (elements.activeCount) elements.activeCount.innerText = projects.length; 
                        renderProjectsGrid(projects, elements.myProjectsGrid, true); 
                        renderStartupChart(projects);
                    } 
                }
            }

            if (elements.projectsGrid) { 
                const res = await fetch('/projects'); 
                if(res.ok) { 
                    allMarketProjects = await res.json(); 
                    
                    const urlParams = new URLSearchParams(window.location.search);
                    const searchQuery = urlParams.get('search');
                    if (searchQuery) {
                        const term = searchQuery.toLowerCase();
                        const filtered = allMarketProjects.filter(p => 
                            p.startupName.toLowerCase().includes(term) || 
                            (p.solutionType && p.solutionType.toLowerCase().includes(term)) || 
                            (p.description && p.description.toLowerCase().includes(term)) || 
                            (p.founderName && p.founderName.toLowerCase().includes(term))
                        );
                        renderProjectsGrid(filtered, elements.projectsGrid, false);
                        const projectsSection = document.getElementById('projects');
                        if (projectsSection) projectsSection.scrollIntoView({ behavior: 'smooth' });
                    } else {
                        renderProjectsGrid(allMarketProjects, elements.projectsGrid, false); 
                    }
                } 
            }

            document.querySelectorAll('.filter-tab').forEach(btn => {
                btn.addEventListener('click', () => {
                    if (btn.id && btn.id.startsWith('tab-')) return;
                    document.querySelectorAll('#filter-tabs .filter-tab').forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    const filter = btn.dataset.filter;
                    const filtered = filter === 'all' ? allMarketProjects 
                        : allMarketProjects.filter(p => p.solutionType === filter);
                    renderProjectsGrid(filtered, elements.projectsGrid, false);
                });
            });

        } catch (e) { console.error("Init error", e); updateNav(null); }
    };

    const profileForm = document.getElementById('profile-update-form');
    if (profileForm) {
        profileForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = profileForm.querySelector('button');
            const avatarPreview = document.getElementById('profile-avatar-preview');
            const isPlaceholder = avatarPreview.src.includes('ui-avatars.com');
            
            if (isPlaceholder) {
                window.showCustomAlert("PROFILE PHOTO REQUIRED: A verified avatar is mandatory for marketplace participation.", { title: "Verification Required", icon: "📸" });
                return;
            }

            btn.innerText = "UPDATING...";
            const data = Object.fromEntries(new FormData(profileForm).entries());
            const avatarInput = document.getElementById('avatar-input');
            if (avatarInput.files.length > 0) data.avatar = await toBase64(avatarInput.files[0]);

            const res = await fetch('/profile', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            if (res.ok) { 
                window.showCustomAlert("Neural profile data secured successfully.", { 
                    title: "Profile Updated", 
                    icon: "👤",
                    type: "toast"
                });
                btn.innerText = "PROFILE SECURED"; 
                setTimeout(() => location.reload(), 800); 
            }
            else { btn.innerText = "UPDATE FAILED"; }
        });
    }

    const avatarInput = document.getElementById('avatar-input');
    if (avatarInput) {
        avatarInput.onchange = (e) => {
            if (e.target.files[0]) {
                const reader = new FileReader();
                reader.onload = (re) => document.getElementById('profile-avatar-preview').src = re.target.result;
                reader.readAsDataURL(e.target.files[0]);
            }
        };
    }

    // Venture Submission Modal Injection
    if (!document.getElementById('submission-modal')) {
        const submissionModalHtml = `
            <div class="modal-overlay" id="submission-modal" style="display:none;">
                <div class="modal-content" style="max-width: 800px; text-align: left; padding: 0; background: #080a09;">
                    <button class="close-modal" id="close-submission-modal" style="top: 20px; right: 20px;">&times;</button>
                    <div style="padding: 40px; border-bottom: 1px solid rgba(197, 160, 89, 0.1); background: linear-gradient(to right, rgba(197, 160, 89, 0.05), transparent);">
                        <p style="color: var(--accent-gold); letter-spacing: 4px; font-weight: 700; font-size: 0.65rem; margin-bottom: 10px; font-family: 'Syncopate';">NEW VENTURE</p>
                        <h2 id="form-title" style="font-family: 'Syncopate'; font-size: 1.8rem; color: #fff; letter-spacing: -1px;">Add New Venture</h2>
                    </div>
                    
                    <div style="padding: 40px;">
                        <div class="pipeline-container" id="startup-pipeline" style="margin-bottom: 40px;">
                            <div class="pipeline-step active">1. Venture Data</div>
                            <div class="pipeline-step">2. AI Scoring</div>
                            <div class="pipeline-step">3. Admin Review</div>
                        </div>

                        <form id="startup-form-modal">
                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem;">
                                <div>
                                    <label class="card-tag">Venture Name *</label>
                                    <input type="text" name="startupName" required placeholder="TerraCharge">
                                </div>
                                <div>
                                    <label class="card-tag">Venture Type *</label>
                                    <select name="solutionType" required>
                                        <option value="" disabled selected>Select Venture Type</option>
                                        <option value="Solar">Solar</option>
                                        <option value="Wind">Wind</option>
                                        <option value="EV">EV & Mobility</option>
                                        <option value="Carbon">Carbon Tech</option>
                                        <option value="WaterWaste">Water & Waste</option>
                                        <option value="BioAgri">Bio & Agri</option>
                                        <option value="Hydrogen">Hydrogen</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>
                            </div>

                            <label class="card-tag">Venture Cover Photo</label>
                            <input type="file" id="project-image-modal" accept="image/*" style="padding: 10px 0; font-size: 0.8rem; color: #888;">
                            
                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem;">
                                <div>
                                    <label class="card-tag">Capital Target (₹) *</label>
                                    <input type="number" name="fundingRequired" required placeholder="50,00,000">
                                </div>
                                <div>
                                    <label class="card-tag">Venture Valuation (₹) *</label>
                                    <input type="number" name="valuation" required placeholder="2,50,00,000">
                                </div>
                            </div>

                            <div style="margin-bottom: 20px;">
                                <label class="card-tag">Venture Location *</label>
                                <input type="text" name="location" required placeholder="Mumbai, India">
                            </div>

                            <div style="margin-bottom: 20px;">
                                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                                    <label class="card-tag">One-liner Pitch *</label>
                                    <span style="font-size: 0.6rem; color: #555; font-weight: 700;">MAX 80 CHARACTERS</span>
                                </div>
                                <input type="text" name="shortPitch" required placeholder="e.g. Revolutionizing urban EV charging networks" maxlength="80" style="margin-bottom: 0;">
                            </div>

                            <div style="margin-bottom: 20px;">
                                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                                    <label class="card-tag">Executive Summary *</label>
                                    <span style="font-size: 0.6rem; color: #555; font-weight: 700;">MAX 500 CHARACTERS</span>
                                </div>
                                <textarea name="description" required placeholder="Describe your climate solution..." rows="3" maxlength="500" style="margin-bottom: 0;"></textarea>
                            </div>

                            <div style="margin-bottom: 20px;">
                                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                                    <label class="card-tag">Climate Impact Goal *</label>
                                    <span style="font-size: 0.6rem; color: #555; font-weight: 700;">MAX 100 CHARACTERS</span>
                                </div>
                                <input type="text" name="climateImpact" required placeholder="e.g. 500 Tons CO2 reduction per year" maxlength="100" style="margin-bottom: 0;">
                            </div>
                            
                            <label class="card-tag">Venture Website *</label>
                            <input type="url" name="website" placeholder="https://www.startup.com" required>
                            
                            <div style="display: flex; gap: 15px; margin-top: 20px;">
                                <button type="submit" class="primary-btn" id="form-submit-btn-modal">Register Venture</button>
                                <button type="button" id="cancel-form-modal" class="primary-btn" style="background: #333; width: auto; padding: 14px 40px;">Cancel</button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', submissionModalHtml);
    }

    const subModal = document.getElementById('submission-modal');
    const closeSubModal = () => { subModal.style.display = 'none'; };
    if (subModal) {
        document.getElementById('close-submission-modal').onclick = closeSubModal;
        document.getElementById('cancel-form-modal').onclick = closeSubModal;
        subModal.onclick = (e) => { if(e.target === subModal) closeSubModal(); };
    }

    if (elements.toggleListBtn) {
        elements.toggleListBtn.onclick = () => {
            if (!isProfileComplete(currentUser)) {
                promptProfileCompletion();
                return;
            }
            editingProjectId = null;
            const form = document.getElementById('startup-form-modal');
            if(form) form.reset();
            document.getElementById('form-title').innerText = "Add New Venture";
            document.getElementById('form-submit-btn-modal').innerText = "Add Venture";
            subModal.style.display = 'flex';
        };
    }

    const startupFormModal = document.getElementById('startup-form-modal');
    if (startupFormModal) {
        startupFormModal.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = document.getElementById('form-submit-btn-modal');
            const originalText = btn.innerText;
            
            // Phase 1: Smooth Loading
            btn.classList.add('loading');
            btn.disabled = true;
            
            const data = Object.fromEntries(new FormData(startupFormModal).entries());
            const fileInput = document.getElementById('project-image-modal');
            if (fileInput && fileInput.files.length > 0) data.image = await toBase64(fileInput.files[0]);
            
            const url = editingProjectId ? `/projects/${editingProjectId}` : '/projects';
            const method = editingProjectId ? 'PUT' : 'POST';
            
            try {
                const res = await fetch(url, { 
                    method: method, 
                    headers: { 'Content-Type': 'application/json' }, 
                    body: JSON.stringify(data) 
                });
                
                if(res.ok) { 
                    // Phase 2: Success State
                    btn.classList.remove('loading');
                    btn.classList.add('success');
                    btn.innerText = "SUCCESS ✅";
                    
                    // Phase 3: Graceful Exit
                    setTimeout(() => {
                        const subModal = document.getElementById('submission-modal');
                        subModal.classList.add('modal-closing');
                        
                        setTimeout(async () => {
                            subModal.style.display = 'none';
                            subModal.classList.remove('modal-closing');
                            btn.classList.remove('success');
                            btn.innerText = originalText;
                            btn.disabled = false;
                            
                            window.showCustomAlert(editingProjectId ? "Venture updates synchronized." : "New venture successfully listed.", { 
                                title: "Operation Complete", 
                                icon: "🚀", 
                                type: "toast",
                                duration: 3000
                            });
                            
                            // Phase 4: Smooth UI Refresh
                            await init();
                        }, 400);
                    }, 800);
                } else { 
                    btn.classList.remove('loading');
                    btn.innerText = originalText; 
                    btn.disabled = false; 
                }
            } catch (err) {
                console.error(err);
                btn.classList.remove('loading');
                btn.innerText = originalText;
                btn.disabled = false;
            }
        });
    }

    window.handleEditProject = (p) => {
        editingProjectId = p._id;
        const form = document.getElementById('startup-form-modal');
        if (!form) return;

        const setVal = (name, val) => {
            const el = form.querySelector(`[name="${name}"]`);
            if (el) el.value = val || '';
        };

        setVal('startupName', p.startupName);
        setVal('fundingRequired', p.fundingRequired);
        setVal('valuation', p.valuation);
        setVal('shortPitch', p.shortPitch);
        setVal('description', p.description);
        setVal('solutionType', p.solutionType || 'Solar');
        setVal('location', p.location);
        setVal('climateImpact', p.climateImpact);
        setVal('website', p.website);

        document.getElementById('form-title').innerText = "Update Venture Details";
        document.getElementById('form-submit-btn-modal').innerText = "Update Venture";
        subModal.style.display = 'flex';
    };

    window.handleDeleteProject = async (id) => { 
        window.showCustomAlert("Are you sure you want to delete this venture permanently? This action cannot be undone.", {
            title: "Confirm Deletion",
            icon: "🗑️",
            isConfirm: true,
            confirmText: "Delete",
            onConfirm: async () => {
                await fetch(`/projects/${id}`, { method: 'DELETE' }); 
                location.reload(); 
            }
        });
    };

    if (elements.signupForm) {
        elements.signupForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = elements.signupForm.querySelector('button');
            const originalText = btn.innerText;
            btn.innerText = "REGISTERING...";
            btn.disabled = true;

            const data = Object.fromEntries(new FormData(elements.signupForm).entries());
            try {
                const res = await fetch('/signup', { 
                    method: 'POST', 
                    headers: { 'Content-Type': 'application/json' }, 
                    body: JSON.stringify(data) 
                });
                const result = await res.json();
                
                if (res.ok) {
                    sessionStorage.setItem('loginSuccess', JSON.stringify({
                        message: "Welcome to EcoInvest! Your professional node is now active.",
                        title: "Registration Successful",
                        icon: "🌟"
                    }));
                    window.location.href = '/dashboard';
                } else {
                    window.showCustomAlert(result.message || 'Registration Error', { 
                        title: "Registration Failed",
                        confirmText: "Try again"
                    });
                    btn.innerText = originalText;
                    btn.disabled = false;
                }
            } catch (err) {
                window.showCustomAlert("Check your connection.", { title: "Network Error" });
                btn.innerText = originalText;
                btn.disabled = false;
            }
        });
    }

    if (elements.loginForm) {
        elements.loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = elements.loginForm.querySelector('button');
            const originalText = btn.innerText;
            btn.innerText = "LOGGING IN...";
            btn.disabled = true;

            const data = Object.fromEntries(new FormData(elements.loginForm).entries());
            try {
                const res = await fetch('/login', { 
                    method: 'POST', 
                    headers: { 'Content-Type': 'application/json' }, 
                    body: JSON.stringify(data) 
                });
                const result = await res.json();

                if (res.ok) {
                    sessionStorage.setItem('loginSuccess', JSON.stringify({
                        message: "Access granted. Initializing secure terminal...",
                        title: "Login Successful",
                        icon: "🔓"
                    }));
                    window.location.href = '/dashboard';
                } else {
                    window.showCustomAlert("Invalid email or password. Please verify your credentials.", { 
                        title: "Login Failed", 
                        icon: "🔒",
                        confirmText: "Try again"
                    });
                    btn.innerText = originalText;
                    btn.disabled = false;
                }
            } catch (err) {
                window.showCustomAlert("Database unreachable.", { title: "System Error", icon: "📡" });
                btn.innerText = originalText;
                btn.disabled = false;
            }
        });
    }
    if (elements.investorForm) {
        elements.investorForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = elements.investorForm.querySelector('button');
            const originalText = btn.innerText;
            btn.innerText = "SAVING...";
            
            const data = Object.fromEntries(new FormData(elements.investorForm).entries());
            if (data.organization) data.company = data.organization;

            const res = await fetch('/profile', { 
                method: 'POST', 
                headers: { 'Content-Type': 'application/json' }, 
                body: JSON.stringify(data) 
            });
            
            if (res.ok) {
                window.showCustomAlert("Climate preferences synchronized with neural database.", { 
                    title: "Preferences Saved", 
                    icon: "✅",
                    type: "toast"
                });
                btn.innerText = "PREFERENCES SAVED";
                setTimeout(() => location.reload(), 800);
            } else {
                btn.innerText = "UPDATE FAILED";
                setTimeout(() => btn.innerText = originalText, 2000);
            }
        });
    }

    init();

    // Password Visibility Toggle Logic
    document.addEventListener('click', (e) => {
        const toggle = e.target.closest('.password-toggle');
        if (toggle) {
            const input = toggle.parentElement.querySelector('input');
            const type = input.getAttribute('type') === 'password' ? 'text' : 'password';
            input.setAttribute('type', type);
            
            const svg = toggle.querySelector('svg');
            if (type === 'text') {
                // Professional Eye-Slash (Crossed Eye)
                svg.innerHTML = `
                    <path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88" />
                `;
                toggle.style.color = 'rgba(255, 255, 255, 0.9)';
            } else {
                // Professional Eye
                svg.innerHTML = `
                    <path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" />
                    <path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                `;
                toggle.style.color = 'rgba(255, 255, 255, 0.3)';
            }
        }
    });
});
