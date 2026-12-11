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

window.getSafeTeamLogo = function(url) {
    if (!url || typeof url !== 'string') return window.WAO_DEFAULT_TEAM_LOGO;
    const trimmed = url.trim();
    if (!trimmed || /["'<>]/.test(trimmed) || /unknown\.webp|default-team/i.test(trimmed)) {
        return window.WAO_DEFAULT_TEAM_LOGO;
    }
    if (/^https:\/\//i.test(trimmed) || /^img\//i.test(trimmed)) return trimmed;
    return window.WAO_DEFAULT_TEAM_LOGO;
};

window.getSafePlayerAvatar = function(url) {
    if (!url || typeof url !== 'string') return window.WAO_DEFAULT_PLAYER_AVATAR;
    const trimmed = url.trim();
    if (!trimmed || /["'<>]/.test(trimmed) || /default-avatar|unknown\.webp|wao-logo\.png|ui-avatars\.com/i.test(trimmed)) {
        return window.WAO_DEFAULT_PLAYER_AVATAR;
    }
    if (/^https:\/\//i.test(trimmed) || /^img\//i.test(trimmed)) return trimmed;
    return window.WAO_DEFAULT_PLAYER_AVATAR;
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
        if (link.dataset.page === currentPath) {
            link.classList.add('active-tab');
        }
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