function escapeAuthHtml(val) {
    return String(val ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function cevirSupabaseHatasi(msg) {
    const m = (msg || '').toLowerCase();
    if (m.includes('already registered') || m.includes('already exists')) return 'Bu e-posta adresi zaten kayıtlı.';
    if (m.includes('invalid login')) return 'E-posta veya şifre hatalı.';
    if (m.includes('email not confirmed')) return 'Lütfen önce e-postanıza gelen doğrulama bağlantısına tıklayın.';
    if (m.includes('rate limit') || m.includes('too many requests')) return 'Çok fazla deneme yapıldı. Lütfen biraz bekleyin.';
    if (m.includes('password should be at least')) return 'Şifre en az 6 karakter olmalıdır.';
    return 'İşlem şu an gerçekleştirilemiyor. Lütfen tekrar deneyin.';
}

window.toggleUserToastMenu = function(e) {
    if (e) e.stopPropagation();
    const wrap = document.getElementById('userToastWrap');
    if (!wrap) return;
    if (typeof window.closeMobileSheet === 'function') window.closeMobileSheet();
    document.querySelectorAll('.notif-panel').forEach(p => p.classList.remove('active'));
    wrap.classList.toggle('open');
};

window.closeUserToastMenu = function() {
    const wrap = document.getElementById('userToastWrap');
    if (wrap) wrap.classList.remove('open');
};

window.logoutUser = async function() {
    try {
        localStorage.removeItem('obb_profile_cache');
        await window.supabaseClient.auth.signOut();
        window.location.href = 'index.html';
    } catch (err) {
        console.error('Çıkış hatası:', err);
        window.location.href = 'index.html';
    }
};

function renderLoggedInAuthMenu(container, displayName, avatarUrl, isAdmin) {
    const safeName = escapeAuthHtml(displayName || 'OYUNCU');
    const safeAvatar = typeof window.getSafePlayerAvatar === 'function'
        ? escapeAuthHtml(window.getSafePlayerAvatar(avatarUrl))
        : (avatarUrl || 'img/wao-logo.png');
    const currentPath = window.location.pathname.split('/').pop() || 'index.html';

    const adminSectionHtml = isAdmin ? `
        <div class="utm-admin-group">
            <div class="utm-admin-title"><i class="fas fa-shield-alt"></i> YÖNETİM PANELİ</div>
            <div class="utm-admin-grid">
                <a href="turnuva-yonetim.html" class="utm-admin-chip"><i class="fas fa-trophy"></i> Turnuvalar</a>
                <a href="onay.html" class="utm-admin-chip"><i class="fas fa-user-check"></i> Onay</a>
                <a href="admin.html" class="utm-admin-chip"><i class="fas fa-sitemap"></i> Fikstür</a>
                <a href="zarf.html" class="utm-admin-chip"><i class="fas fa-envelope"></i> Zarf</a>
                <a href="mac-yonetim.html" class="utm-admin-chip"><i class="fas fa-sliders"></i> Düzenle</a>
                <a href="takvim.html" class="utm-admin-chip"><i class="fas fa-calendar"></i> Takvim</a>
                <a href="adminteams.html" class="utm-admin-chip"><i class="fas fa-users"></i> Takımlar</a>
                <a href="yetki.html" class="utm-admin-chip"><i class="fas fa-key"></i> Yetki</a>
            </div>
        </div>
    ` : '';

    container.innerHTML = `
        <div class="user-toast-wrap" id="userToastWrap">
            <button type="button" class="user-menu-trigger" onclick="toggleUserToastMenu(event)">
                <img src="${safeAvatar}" class="user-trigger-avatar" onerror="if(window.applyDefaultAvatar) applyDefaultAvatar(this);" alt="">
                <span class="user-trigger-name">${safeName}</span>
                <i class="fas fa-chevron-down user-trigger-caret"></i>
            </button>
            <div class="user-toast-menu" role="menu">
                <div class="utm-header">
                    <strong>${safeName}</strong>
                    <span>${isAdmin ? 'Yönetici Hesabı' : 'Oyuncu Hesabı'}</span>
                </div>
                <a href="profil.html" class="utm-link ${currentPath === 'profil.html' ? 'active-sub' : ''}" role="menuitem">
                    <i class="fas fa-user"></i>
                    <span>Profilim</span>
                </a>
                <a href="takimim.html" class="utm-link ${currentPath === 'takimim.html' ? 'active-sub' : ''}" role="menuitem">
                    <i class="fas fa-shield-halved"></i>
                    <span>Takımım</span>
                </a>
                <a href="my-tournaments.html" class="utm-link ${currentPath === 'my-tournaments.html' ? 'active-sub' : ''}" role="menuitem">
                    <i class="fas fa-trophy"></i>
                    <span>Turnuvalarım</span>
                </a>
                ${adminSectionHtml}
                <div class="utm-logout">
                    <button type="button" class="utm-link" onclick="logoutUser()">
                        <i class="fas fa-right-from-bracket"></i>
                        <span>Çıkış Yap</span>
                    </button>
                </div>
            </div>
        </div>
    `;
}

function renderLoggedOutAuthBtn(container) {
    container.innerHTML = `
        <a href="kayit.html" class="nav-btn auth-entry-btn">
            <span class="auth-label-desktop">GİRİŞ / KAYIT</span>
            <span class="auth-label-mobile">GİRİŞ YAP</span>
        </a>
    `;
}

async function checkUserStatus() {
    const authContainer = document.getElementById('authAction');
    if (!authContainer || !window.supabaseClient) return;

    try {
        const { data: { session } } = await window.supabaseClient.auth.getSession();

        if (!session || !session.user) {
            renderLoggedOutAuthBtn(authContainer);
            return;
        }

        const cachedRaw = localStorage.getItem('obb_profile_cache');
        if (cachedRaw) {
            try {
                const c = JSON.parse(cachedRaw);
                if (c && c.username) {
                    renderLoggedInAuthMenu(authContainer, c.username, c.avatar_url, c.role === 'admin');
                }
            } catch (e) {}
        }

        const { data: profile } = await window.supabaseClient
            .from('profiles')
            .select('username, avatar_url, role')
            .eq('id', session.user.id)
            .maybeSingle();

        const username = profile?.username || session.user.user_metadata?.username || session.user.email?.split('@')[0] || 'OYUNCU';
        const avatarUrl = profile?.avatar_url || null;
        const isAdmin = profile?.role === 'admin';

        renderLoggedInAuthMenu(authContainer, username, avatarUrl, isAdmin);

        try {
            const existing = JSON.parse(localStorage.getItem('obb_profile_cache') || '{}');
            localStorage.setItem('obb_profile_cache', JSON.stringify({
                ...existing,
                username,
                avatar_url: avatarUrl,
                role: profile?.role || 'player'
            }));
        } catch (e) {}
    } catch (err) {
        console.error('Oturum kontrol hatası:', err);
        renderLoggedOutAuthBtn(authContainer);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    if (!document.getElementById('waoAmbientStage')) {
        const stage = document.createElement('div');
        stage.id = 'waoAmbientStage';
        stage.className = 'wao-ambient-stage';
        stage.setAttribute('aria-hidden', 'true');
        stage.innerHTML = '<div class="wao-ambient-orb orb-a"></div><div class="wao-ambient-orb orb-b"></div><div class="wao-ambient-orb orb-c"></div><div class="wao-ambient-grid"></div><div class="wao-ambient-sweep"></div>';
        document.body.prepend(stage);
    }

    document.addEventListener('click', (e) => {
        if (!e.target.closest('#userToastWrap')) {
            window.closeUserToastMenu();
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            window.closeUserToastMenu();
            if (typeof window.closeMobileSheet === 'function') window.closeMobileSheet();
        }
    });
});