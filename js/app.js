window.WAO_DEFAULT_TEAM_LOGO = 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">' +
    '<defs>' +
    '<radialGradient id="bg" cx="50%" cy="35%" r="70%">' +
    '<stop offset="0%" stop-color="#271952"/>' +
    '<stop offset="100%" stop-color="#090614"/>' +
    '</radialGradient>' +
    '<linearGradient id="shield" x1="0%" y1="0%" x2="100%" y2="100%">' +
    '<stop offset="0%" stop-color="#00f0ff"/>' +
    '<stop offset="55%" stop-color="#7456f1"/>' +
    '<stop offset="100%" stop-color="#392667"/>' +
    '</linearGradient>' +
    '</defs>' +
    '<rect width="128" height="128" fill="url(#bg)"/>' +
    '<path d="M12 24V12h12M116 24V12h-12M12 104v12h12M116 104v12h-12" fill="none" stroke="#00f0ff" stroke-opacity="0.38" stroke-width="2.5" stroke-linecap="round"/>' +
    '<path d="M64 22 L98 35 L98 63 C98 85 83.5 101.5 64 108 C44.5 101.5 30 85 30 63 L30 35 Z" fill="#130c29" stroke="url(#shield)" stroke-width="3.5"/>' +
    '<path d="M53 53 C53 45 58 42 64.5 42 C71 42 75 46 75 51.5 C75 56.5 71 59 67.5 61 C65 62.5 64 64 64 67.5 L64 69" fill="none" stroke="#f8f9fc" stroke-width="5" stroke-linecap="round"/>' +
    '<circle cx="64" cy="79" r="3.5" fill="#00f0ff"/>' +
    '</svg>'
);

window.WAO_DEFAULT_PLAYER_AVATAR = 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">' +
    '<defs>' +
    '<radialGradient id="pbg" cx="50%" cy="30%" r="75%">' +
    '<stop offset="0%" stop-color="#2b1b59"/>' +
    '<stop offset="100%" stop-color="#0a0716"/>' +
    '</radialGradient>' +
    '</defs>' +
    '<rect width="96" height="96" fill="url(#pbg)"/>' +
    '<circle cx="48" cy="36" r="15" fill="#cbd0e0" fill-opacity="0.88" stroke="#00f0ff" stroke-opacity="0.35" stroke-width="1.5"/>' +
    '<path d="M20 84 C20 65 32 56 48 56 C64 56 76 65 76 84" fill="#cbd0e0" fill-opacity="0.88"/>' +
    '</svg>'
);

window.waoEscapeHtml = function(val) {
    return String(val ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
};

window.waoGameShort = function(game) {
    const g = String(game || 'VALORANT').toUpperCase();
    if (g.includes('VALO')) return 'VAL';
    if (g.includes('CS')) return 'CS2';
    if (g.includes('FIFA') || g.includes('FC')) return 'FIFA';
    if (g.includes('LOL') || g.includes('LEAGUE')) return 'LOL';
    return g.slice(0, 6);
};

window.waoGameFull = function(game) {
    const g = String(game || 'VALORANT').toUpperCase();
    if (g.includes('VALO')) return 'Valorant';
    if (g.includes('CS')) return 'CS2';
    if (g.includes('FIFA') || g.includes('FC')) return 'FIFA';
    if (g.includes('LOL') || g.includes('LEAGUE')) return 'LoL';
    return game || 'Valorant';
};

window.waoBuildAchievementGroups = function(achievements, mvpAwards = []) {
    const groups = [];
    const mvpMap = {};
    (mvpAwards || []).forEach(m => {
        const key = window.waoGameFull(m.game);
        mvpMap[key] = (mvpMap[key] || 0) + 1;
    });
    Object.entries(mvpMap).forEach(([game, count]) => {
        groups.push({ type: 'mvp', game, short: window.waoGameShort(game), count, label: `${count}× ${game} MVP` });
    });

    const placeMap = {};
    (achievements || []).forEach(a => {
        const pl = Number(a.placement) || 0;
        if (pl < 1 || pl > 3) return;
        const game = window.waoGameFull(a.game);
        const key = `${pl}__${game}`;
        if (!placeMap[key]) placeMap[key] = { placement: pl, game, short: window.waoGameShort(game), count: 0 };
        placeMap[key].count++;
    });

    Object.values(placeMap)
        .sort((a, b) => a.placement - b.placement || b.count - a.count)
        .forEach(item => {
            groups.push({
                type: `p${item.placement}`,
                placement: item.placement,
                game: item.game,
                short: item.short,
                count: item.count,
                label: `${item.count}× ${item.game} ${item.placement}.lik`
            });
        });

    return groups;
};

window.getSafeTeamLogo = function(url) {
    if (!url || typeof url !== 'string') return window.WAO_DEFAULT_TEAM_LOGO;
    const trimmed = url.trim();
    if (!trimmed || /["'<>()]/.test(trimmed) || /unknown\.webp|default-team/i.test(trimmed)) {
        return window.WAO_DEFAULT_TEAM_LOGO;
    }
    if (/^https:\/\//i.test(trimmed) || /^img\//i.test(trimmed)) return trimmed;
    return window.WAO_DEFAULT_TEAM_LOGO;
};

window.getSafePlayerAvatar = function(url) {
    if (!url || typeof url !== 'string') return window.WAO_DEFAULT_PLAYER_AVATAR;
    const trimmed = url.trim();
    if (!trimmed || /["'<>()]/.test(trimmed) || /default-avatar|unknown\.webp|wao-logo\.png|ui-avatars\.com/i.test(trimmed)) {
        return window.WAO_DEFAULT_PLAYER_AVATAR;
    }
    if (/^https:\/\//i.test(trimmed) || /^img\//i.test(trimmed)) return trimmed;
    return window.WAO_DEFAULT_PLAYER_AVATAR;
};

window.getSafeBannerUrl = function(url) {
    if (!url || typeof url !== 'string') return 'img/banner1.webp';
    const trimmed = url.trim();
    if (!trimmed || /["'<>()]/.test(trimmed)) return 'img/banner1.webp';
    if (/^https:\/\//i.test(trimmed) || /^img\//i.test(trimmed)) return trimmed;
    return 'img/banner1.webp';
};

window.clearPlayerCardCache = function() {
    _playerCardCache.clear();
};

window.applyDefaultLogo = function(img) {
    if (!img) return;
    img.onerror = null;
    img.src = window.WAO_DEFAULT_TEAM_LOGO;
};

window.applyDefaultAvatar = function(img) {
    if (!img) return;
    img.onerror = null;
    img.src = window.WAO_DEFAULT_PLAYER_AVATAR;
};

const _playerCardCache = new Map();

function ensurePlayerCardModalDom() {
    let overlay = document.getElementById('waoPlayerCardOverlay');
    if (overlay) return overlay;

    overlay = document.createElement('div');
    overlay.id = 'waoPlayerCardOverlay';
    overlay.className = 'wao-pc-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.innerHTML = `
        <div class="wao-pc-modal">
            <button type="button" class="wao-pc-close" onclick="closePlayerCard()" aria-label="Kapat">&times;</button>
            <div id="waoPlayerCardContent"></div>
        </div>
    `;
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) window.closePlayerCard();
    });
    document.body.appendChild(overlay);
    return overlay;
}

window.copyPlayerNick = function(el, text) {
    if (!text) return;
    navigator.clipboard?.writeText(text).then(() => {
        if (typeof showNotification === 'function') {
            showNotification(`Kopyalandı: ${text}`, 'info');
        } else if (el) {
            const orig = el.style.borderColor;
            el.style.borderColor = '#10b981';
            setTimeout(() => { el.style.borderColor = orig; }, 900);
        }
    }).catch(() => {});
};

window.closePlayerCard = function() {
    const overlay = document.getElementById('waoPlayerCardOverlay');
    if (!overlay) return;
    overlay.classList.remove('open');
    const anyOtherModalOpen = document.querySelector('.modal-overlay.open, .modal.active, .modal.is-open');
    if (!anyOtherModalOpen) document.body.style.overflow = '';
};

window.waoSwitchGameStatTab = function(prefix, gameKey) {
    const root = document.querySelector(`[data-gs-root="${CSS.escape(prefix)}"]`);
    if (!root) return;
    root.querySelectorAll('.wao-gs-tab').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.gsGame === gameKey);
    });
    root.querySelectorAll('.wao-gs-panel').forEach(panel => {
        panel.classList.toggle('active', panel.dataset.gsPanel === gameKey);
    });
};

window.waoRenderGameStatsBlock = function(statsByGame, prefix = 'pc', showHeader = true) {
    const list = Array.isArray(statsByGame) ? statsByGame.filter(s => s && s.game_key) : [];
    if (list.length === 0) return '';

    const esc = window.waoEscapeHtml;
    const labels = { valorant: 'VALORANT', cs2: 'CS2', lol: 'LOL', fifa: 'FIFA' };

    const tabsHtml = list.length > 1
        ? `<div class="wao-gs-tabs">
               ${list.map((s, idx) => `
                   <button type="button" class="wao-gs-tab ${idx === 0 ? 'active' : ''}" data-gs-game="${esc(s.game_key)}" onclick="waoSwitchGameStatTab('${esc(prefix)}', '${esc(s.game_key)}')">
                       ${esc(labels[s.game_key] || s.game_key.toUpperCase())}
                   </button>`).join('')}
           </div>`
        : `<span class="wao-gs-tab active" style="cursor:default;">${esc(labels[list[0].game_key] || list[0].game_key.toUpperCase())}</span>`;

    const panelsHtml = list.map((s, idx) => {
        const gk = s.game_key;
        let cards = '';

        if (gk === 'fifa') {
            const gd = Number(s.goal_diff) || 0;
            cards = `
                <div class="wao-pc-stat"><strong>${Number(s.matches_played) || 0}</strong><span>Maç</span></div>
                <div class="wao-pc-stat"><strong>${Number(s.wins) || 0}G / ${Number(s.losses) || 0}M</strong><span>Skor</span></div>
                <div class="wao-pc-stat"><strong>${Number(s.goals_for) || 0}</strong><span>Gol</span></div>
                <div class="wao-pc-stat"><strong>${gd > 0 ? `+${gd}` : gd}</strong><span>Averaj</span></div>`;
        } else if (gk === 'lol') {
            cards = `
                <div class="wao-pc-stat"><strong>${Number(s.maps_played) || 0}</strong><span>Maç</span></div>
                <div class="wao-pc-stat"><strong>${s.kda_ratio ?? 0}</strong><span>KDA</span></div>
                <div class="wao-pc-stat"><strong>${Number(s.total_kills) || 0}</strong><span>Kill</span></div>
                <div class="wao-pc-stat"><strong>${Number(s.total_assists) || 0}</strong><span>Asist</span></div>`;
        } else if (gk === 'cs2') {
            cards = `
                <div class="wao-pc-stat"><strong>${Number(s.maps_played) || 0}</strong><span>Harita</span></div>
                <div class="wao-pc-stat"><strong>${s.kd_ratio ?? 0}</strong><span>K/D</span></div>
                <div class="wao-pc-stat"><strong>${Number(s.avg_acs) || 0}</strong><span>Ort. ADR</span></div>
                <div class="wao-pc-stat"><strong>${Number(s.total_kills) || 0}</strong><span>Kill</span></div>`;
        } else {
            cards = `
                <div class="wao-pc-stat"><strong>${Number(s.maps_played) || 0}</strong><span>Harita</span></div>
                <div class="wao-pc-stat"><strong>${Number(s.avg_acs) || 0}</strong><span>Ort. ACS</span></div>
                <div class="wao-pc-stat"><strong>${s.kd_ratio ?? 0}</strong><span>K/D</span></div>
                <div class="wao-pc-stat"><strong>${Number(s.total_kills) || 0}</strong><span>Kill</span></div>`;
        }

        return `<div class="wao-pc-stats wao-gs-panel ${idx === 0 ? 'active' : ''}" data-gs-panel="${esc(gk)}">${cards}</div>`;
    }).join('');

    return `
        <div data-gs-root="${esc(prefix)}">
            ${showHeader
                ? `<div class="wao-gs-head">
                       <h4 class="wao-pc-sec-title" style="margin:0;"><i class="fas fa-chart-line"></i> Performans İstatistikleri</h4>
                       ${tabsHtml}
                   </div>`
                : `<div class="wao-gs-head" style="justify-content:flex-end;">${tabsHtml}</div>`}
            ${panelsHtml}
        </div>`;
};

window.openPlayerCard = async function(params) {
    const userId = typeof params === 'string' ? params : (params?.userId || null);
    const username = typeof params === 'object' ? (params?.username || null) : null;
    if (!userId && !username) return;

    const overlay = ensurePlayerCardModalDom();
    const content = document.getElementById('waoPlayerCardContent');
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';

    const cacheKey = userId ? `id:${userId}` : `u:${String(username).toLowerCase()}`;
    const cached = _playerCardCache.get(cacheKey);
    if (cached && (Date.now() - cached.ts) < 60000) {
        renderPlayerCardModal(content, cached.data);
        return;
    }

    content.innerHTML = `
        <div style="text-align:center; padding:64px 20px; color:var(--wao-muted);">
            <i class="fas fa-circle-notch fa-spin fa-2x" style="color:var(--wao-cyan); margin-bottom:12px;"></i>
            <div style="font-family:var(--font-display); font-size:11px; letter-spacing:1.4px;">OYUNCU KÜNYESİ YÜKLENİYOR...</div>
        </div>`;

    try {
        const { data, error } = await window.supabaseClient.rpc('get_public_player_card', {
            p_user_id: userId || null,
            p_username: username || null
        });
        if (error) throw error;
        if (!data) {
            content.innerHTML = '<div style="text-align:center; padding:54px 20px; color:var(--wao-muted);">Oyuncu künyesi bulunamadı.</div>';
            return;
        }
        _playerCardCache.set(cacheKey, { ts: Date.now(), data });
        renderPlayerCardModal(content, data);
    } catch (err) {
        console.error('Oyuncu künyesi hatası:', err);
        content.innerHTML = '<div style="text-align:center; padding:54px 20px; color:#ff6b8b;">Oyuncu bilgileri şu an yüklenemedi.</div>';
    }
};

function renderPlayerCardModal(container, p) {
    const esc = window.waoEscapeHtml;
    const banner = esc(window.getSafeBannerUrl(p.banner_url));
    const avatar = esc(window.getSafePlayerAvatar(p.avatar_url));
    const uname = esc(p.username || 'Oyuncu');
    const bio = (p.bio || '').trim();

    const teamHtml = p.team
        ? `<div class="wao-pc-team-chip">
               <img src="${esc(window.getSafeTeamLogo(p.team.logo_url))}" onerror="applyDefaultLogo(this)" alt="">
               <span>${esc(p.team.name)}</span>
               <b>[${esc(p.team.tag)}]</b>
               ${p.team.is_captain ? '<i class="fas fa-crown" style="color:#fbbf24; font-size:10px;" title="Takım Kaptanı"></i>' : ''}
           </div>`
        : `<span style="font-size:12px; color:var(--wao-muted);">Serbest Oyuncu</span>`;

    const groups = window.waoBuildAchievementGroups(p.achievements, p.mvp_awards);
    const totalTourneys = Array.isArray(p.achievements) ? p.achievements.length : 0;

    let trophiesHtml = groups.map(g => {
        if (g.type === 'mvp') return `<span class="wao-trophy-pill wao-trophy-mvp"><i class="fas fa-star"></i> ${esc(g.label)}</span>`;
        if (g.placement === 1) return `<span class="wao-trophy-pill wao-trophy-1"><i class="fas fa-trophy"></i> ${esc(g.label)}</span>`;
        if (g.placement === 2) return `<span class="wao-trophy-pill wao-trophy-2"><i class="fas fa-medal"></i> ${esc(g.label)}</span>`;
        return `<span class="wao-trophy-pill wao-trophy-3"><i class="fas fa-award"></i> ${esc(g.label)}</span>`;
    }).join('');

    if (!trophiesHtml && totalTourneys > 0) {
        trophiesHtml = `<span class="wao-trophy-pill wao-trophy-part"><i class="fas fa-flag"></i> ${totalTourneys} Turnuva Katılımı</span>`;
    }

    const ga = p.game_accounts || {};
    const gameDefs = [
        { key: 'valorant', label: 'VALORANT' },
        { key: 'cs2', label: 'CS2' },
        { key: 'fifa', label: 'FIFA / EA FC' },
        { key: 'lol', label: 'LEAGUE OF LEGENDS' }
    ];
    const linkedGames = gameDefs.filter(g => ga[g.key] && String(ga[g.key]).trim() !== '');

    const accountsHtml = linkedGames.length > 0
        ? `<div class="wao-pc-accounts">
               ${linkedGames.map(g => {
                   const nick = String(ga[g.key]).trim();
                   return `
                       <div class="wao-pc-acc-item" title="Kopyalamak için tıklayın" data-copy-nick="${esc(nick)}" onclick="copyPlayerNick(this, this.dataset.copyNick)">
                           <div class="wao-pc-acc-left">
                               <span class="wao-pc-acc-game">${g.label}</span>
                               <span class="wao-pc-acc-nick">${esc(nick)}</span>
                           </div>
                           <i class="far fa-copy" style="color:var(--wao-muted); font-size:12px;"></i>
                       </div>`;
               }).join('')}
           </div>`
        : '<p style="font-size:12.5px; color:var(--wao-muted); margin:0 0 20px;">Bağlı oyun hesabı eklenmemiş.</p>';

    const statsHtml = window.waoRenderGameStatsBlock(p.stats_by_game, `pc_${p.user_id || 'u'}`, true);

    const histList = Array.isArray(p.achievements) ? p.achievements : [];
    const histHtml = histList.length > 0
        ? histList.map(a => {
            let pill = '<span class="wao-trophy-pill wao-trophy-part" style="padding:3px 9px; font-size:9px;">KATILDI</span>';
            if (a.placement === 1) pill = '<span class="wao-trophy-pill wao-trophy-1" style="padding:3px 9px; font-size:9px;">1.LİK</span>';
            else if (a.placement === 2) pill = '<span class="wao-trophy-pill wao-trophy-2" style="padding:3px 9px; font-size:9px;">2.LİK</span>';
            else if (a.placement === 3) pill = '<span class="wao-trophy-pill wao-trophy-3" style="padding:3px 9px; font-size:9px;">3.LİK</span>';
            const subTag = a.slot_type === 'sub' ? ' • Yedek' : '';

            return `
                <a href="bracket.html?tournament=${encodeURIComponent(a.tournament_id)}" class="wao-pc-hist-row">
                    <div class="wao-pc-hist-left">
                        ${pill}
                        <div style="min-width:0;">
                            <div class="wao-pc-hist-title">${esc(a.tournament_name)}</div>
                            <div class="wao-pc-hist-sub">${esc(window.waoGameFull(a.game))} • ${esc(a.team_name)}${subTag}</div>
                        </div>
                    </div>
                    <i class="fas fa-chevron-right" style="color:var(--wao-cyan); font-size:11px; flex-shrink:0;"></i>
                </a>`;
        }).join('')
        : '<div style="font-size:12.5px; color:var(--wao-muted); padding:10px 12px; background:rgba(5,3,10,0.45); border:1px solid var(--wao-border); border-radius:9px;">Henüz turnuva geçmişi bulunmuyor.</div>';

    container.innerHTML = `
        <div class="wao-pc-banner" style="background-image:url('${banner}');"></div>
        <div class="wao-pc-head">
            <img src="${avatar}" class="wao-pc-avatar" onerror="applyDefaultAvatar(this)" alt="${uname}">
            <div class="wao-pc-ident">
                <h2 class="wao-pc-username">${uname}</h2>
                ${teamHtml}
            </div>
        </div>
        <div class="wao-pc-body">
            ${bio ? `<p class="wao-pc-bio">${esc(bio)}</p>` : ''}
            ${trophiesHtml ? `<h4 class="wao-pc-sec-title"><i class="fas fa-trophy"></i> Başarımlar</h4><div class="wao-pc-trophies">${trophiesHtml}</div>` : ''}
            <h4 class="wao-pc-sec-title"><i class="fas fa-gamepad"></i> Oyun Hesapları</h4>
            ${accountsHtml}
            ${statsHtml}
            <h4 class="wao-pc-sec-title"><i class="fas fa-clock-rotate-left"></i> Turnuva Geçmişi</h4>
            <div class="wao-pc-history">${histHtml}</div>
        </div>`;
}

window.toggleMobileSheet = function() {
    const sheet = document.getElementById('mobileSheet');
    const backdrop = document.getElementById('mobileSheetBackdrop');
    const btn = document.getElementById('mobileMenuTrigger');
    if (!sheet || !backdrop) return;

    const willOpen = !sheet.classList.contains('open');
    if (willOpen && typeof window.closeUserToastMenu === 'function') {
        window.closeUserToastMenu();
    }
    sheet.classList.toggle('open', willOpen);
    backdrop.classList.toggle('open', willOpen);
    if (btn) btn.classList.toggle('sheet-open', willOpen);
};

window.closeMobileSheet = function() {
    const sheet = document.getElementById('mobileSheet');
    const backdrop = document.getElementById('mobileSheetBackdrop');
    const btn = document.getElementById('mobileMenuTrigger');
    if (sheet) sheet.classList.remove('open');
    if (backdrop) backdrop.classList.remove('open');
    if (btn) btn.classList.remove('sheet-open');
};

function mountAmbientStage() {
    if (document.getElementById('waoAmbientStage')) return;
    const stage = document.createElement('div');
    stage.id = 'waoAmbientStage';
    stage.className = 'wao-ambient-stage';
    stage.setAttribute('aria-hidden', 'true');
    stage.innerHTML = `
        <div class="wao-ambient-orb orb-a"></div>
        <div class="wao-ambient-orb orb-b"></div>
        <div class="wao-ambient-orb orb-c"></div>
        <div class="wao-ambient-grid"></div>
        <div class="wao-ambient-sweep"></div>
    `;
    document.body.prepend(stage);
}

async function loadComponent(id, url) {
    try {
        const el = document.getElementById(id);
        if (!el) return;
        const response = await fetch(url);
        if (!response.ok) throw new Error("Dosya bulunamadı: " + url);
        el.innerHTML = await response.text();
    } catch (error) {
        console.error(`Bileşen Yükleme Hatası (${id}):`, error);
    }
}

function highlightActiveNavLink() {
    const currentPath = window.location.pathname.split('/').pop() || 'index.html';
    const subPages = ['canli.html', 'leaderboard.html', 'bracket.html', 'basvuru.html'];

    document.querySelectorAll('header.main-nav .desktop-nav a[data-page]').forEach(link => {
        if (link.dataset.page === currentPath) {
            if (link.classList.contains('dd-link')) link.classList.add('active-sub');
            else link.classList.add('active-tab');
        }
    });

    if (subPages.includes(currentPath)) {
        const tourneyTrigger = document.querySelector('a[data-group="turnuva"]');
        if (tourneyTrigger) tourneyTrigger.classList.add('active-tab');
    }

    document.querySelectorAll('.mobile-bottom-nav a[data-page]').forEach(link => {
        if (link.dataset.page === currentPath) link.classList.add('active-tab');
    });

    document.querySelectorAll('.mobile-sheet a[data-page]').forEach(link => {
        if (link.dataset.page === currentPath) {
            link.classList.add('active-sub');
            const moreBtn = document.getElementById('mobileMenuTrigger');
            if (moreBtn) moreBtn.classList.add('active-tab');
        }
    });
}

async function initCore() {
    mountAmbientStage();

    await Promise.all([
        loadComponent("header-alani", "components/header.html"),
        loadComponent("footer-alani", "components/footer.html")
    ]);

    highlightActiveNavLink();
    initAnnouncement();

    let lastScrollTop = 0;
    const header = document.getElementById("mainHeader");
    if (header) {
        window.addEventListener("scroll", function() {
            const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
            const userMenuOpen = document.getElementById('userToastWrap')?.classList.contains('open');
            if (scrollTop > lastScrollTop && scrollTop > 100 && !userMenuOpen) {
                header.classList.add("nav-hidden");
            } else {
                header.classList.remove("nav-hidden");
            }
            lastScrollTop = scrollTop <= 0 ? 0 : scrollTop;
        }, { passive: true });
    }

    if (typeof checkUserStatus === "function") await checkUserStatus();
    if (typeof initNotifications === "function") initNotifications();

    document.addEventListener("click", function(event) {
        const isClickInsideBell = event.target.closest('.nav-bell') || event.target.closest('.floating-bell');
        const isClickInsidePanel = event.target.closest('.notif-panel');
        if (!isClickInsideBell && !isClickInsidePanel) {
            document.querySelectorAll('.notif-panel').forEach(p => p.classList.remove('active'));
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            const pc = document.getElementById('waoPlayerCardOverlay');
            if (pc && pc.classList.contains('open')) {
                e.stopImmediatePropagation();
                window.closePlayerCard();
            }
        }
    }, true);
}

document.addEventListener('DOMContentLoaded', initCore);

window.closeAnnouncement = function() {
    const banner = document.getElementById('global-announcement');
    if (banner) {
        banner.style.display = 'none';
        sessionStorage.setItem('obb_announcement_closed', 'true');
    }
};

function initAnnouncement() {
    const banner = document.getElementById('global-announcement');
    if (banner && !sessionStorage.getItem('obb_announcement_closed')) {
        banner.style.display = 'flex';
    }
}
