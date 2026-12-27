function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

window.myNotifications = [];

function initNotifications() {
    fetchRealNotifications();
    listenRealtimeNotifications();
}

function cevirSupabaseHatasi(hataMesaji) {
    if (!hataMesaji) return "Bilinmeyen bir hata oluştu.";

    const msg = String(hataMesaji).toLowerCase();
    const saniyeEslesmesi = msg.match(/after (\d+) seconds/i);
    if (saniyeEslesmesi) return `Güvenlik gereği, yeni bir istek yapmadan önce ${saniyeEslesmesi[1]} saniye beklemelisiniz.`;

    if (msg.includes("invalid login credentials")) return "E-posta adresi veya şifre hatalı.";
    if (msg.includes("email not confirmed")) return "Giriş yapmadan önce e-postanızı onaylamalısınız.";
    if (msg.includes("user already registered")) return "Bu e-posta adresi zaten kayıtlı.";
    if (msg.includes("too many requests") || msg.includes("rate limit")) return "Çok fazla deneme yaptınız. Lütfen biraz bekleyin.";
    if (msg.includes("captcha")) return "Güvenlik doğrulaması başarısız oldu. Lütfen tekrar deneyin.";
    if (msg.includes("network error") || msg.includes("failed to fetch")) return "Bağlantı hatası oluştu. İnternetinizi kontrol edin.";
    if (msg.includes("uq_active_team_tournament_app") || msg.includes("duplicate key")) return "Bu turnuvaya zaten aktif bir başvurunuz bulunuyor.";

    return String(hataMesaji).replace(/^Hata:\s*/i, '').replace(/^Error:\s*/i, '');
}

function getOrCreateToastContainer() {
    let container = document.getElementById('toast-container');
    if (!container && document.body) {
        container = document.createElement('div');
        container.id = 'toast-container';
        document.body.appendChild(container);
    }
    return container;
}

window.showNotification = function(message, type = 'info') {
    const container = getOrCreateToastContainer();
    if (!container) return;

    let gosterilecekMesaj = String(message ?? '').trim();
    if (!gosterilecekMesaj) return;

    // Yalnızca hata toast'larında bilinen İngilizce Supabase mesajlarını Türkçeleştir;
    // başarı/bilgi ve zaten Türkçe yazılmış uyarı mesajlarına asla dokunma.
    if (type === 'error') {
        const lower = gosterilecekMesaj.toLowerCase();
        const isKnownRawSupabaseError =
            lower.includes('invalid login credentials') ||
            lower.includes('email not confirmed') ||
            lower.includes('user already registered') ||
            lower.includes('too many requests') ||
            lower.includes('network error') ||
            lower.includes('failed to fetch') ||
            lower.includes('uq_active_team_tournament_app') ||
            lower.includes('duplicate key') ||
            /after \d+ seconds/i.test(lower);

        if (isKnownRawSupabaseError) {
            gosterilecekMesaj = cevirSupabaseHatasi(gosterilecekMesaj);
        }
    }

    const toast = document.createElement('div');
    toast.className = `custom-toast toast-${type}`;
    const iconClass = type === 'success'
        ? 'fas fa-check-circle'
        : type === 'error'
            ? 'fas fa-exclamation-circle'
            : 'fas fa-info-circle';

    toast.innerHTML = `<i class="${iconClass} toast-icon"></i><span>${escapeHtml(gosterilecekMesaj)}</span>`;
    container.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add('show'));
    setTimeout(() => {
        toast.classList.replace('show', 'hide');
        setTimeout(() => { if (toast.parentElement) toast.remove(); }, 400);
    }, 4000);
};

function getIconForType(tip) {
    switch (tip) {
        case 'onay': return { icon: 'fa-check-circle', color: '#34d399' };
        case 'red': return { icon: 'fa-times-circle', color: '#f87171' };
        case 'sistem': return { icon: 'fa-bullhorn', color: '#9d86ff' };
        case 'davet': return { icon: 'fa-envelope-open-text', color: '#fbbf24' };
        default: return { icon: 'fa-bell', color: '#38bdf8' };
    }
}

window.fetchRealNotifications = async function() {
    try {
        const { data: { user } } = await window.supabaseClient.auth.getUser();
        if (!user) return;

        const { data: kisiselData } = await window.supabaseClient
            .from('bildirimler')
            .select('*')
            .eq('kullanici_id', user.id);

        let harmanlanmisList = [];
        if (kisiselData) {
            kisiselData.forEach(item => {
                if (item.baslik && item.baslik.toLowerCase().includes("davet")) return;

                harmanlanmisList.push({
                    id: item.id,
                    tablo: 'bildirimler',
                    tip: item.tip,
                    title: item.baslik,
                    text: item.mesaj,
                    created_at: item.created_at
                });
            });
        }
        initGlobalInviteSystem(user.id, harmanlanmisList);
    } catch (err) {
        console.error("Bildirim çekilemedi:", err);
    }
};

window.listenRealtimeNotifications = async function() {
    const { data: { user } } = await window.supabaseClient.auth.getUser();
    if (!user) return;

    if (window.personalNotifChannel) {
        window.supabaseClient.removeChannel(window.personalNotifChannel);
    }

    window.personalNotifChannel = window.supabaseClient.channel('kisisel-bildirimler-' + user.id)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'bildirimler', filter: `kullanici_id=eq.${user.id}` },
            (payload) => {
                const yeni = payload.new;
                if (yeni.baslik && yeni.baslik.toLowerCase().includes("davet")) return;

                const styleObj = getIconForType(yeni.tip);
                window.myNotifications.unshift({
                    id: yeni.id,
                    tablo: 'bildirimler',
                    tip: yeni.tip,
                    icon: styleObj.icon,
                    color: styleObj.color,
                    title: yeni.baslik,
                    text: yeni.mesaj,
                    created_at: yeni.created_at
                });
                window.myNotifications.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
                renderNotifications();
                showNotification(yeni.baslik, "info");
            }
        ).subscribe();
};

window.renderNotifications = function() {
    const deskList = document.getElementById("notif-list-desktop");
    const mobList = document.getElementById("notif-list-mobile");
    const deskBadge = document.getElementById("badge-desktop");
    const mobBadge = document.getElementById("badge-mobile");

    let htmlContent = window.myNotifications.length === 0
        ? `<div class="notif-empty">Şu an yeni bir bildiriminiz yok.</div>`
        : "";

    window.myNotifications.forEach(notif => {
        const targetUrl = (notif.tip === 'davet' || notif.tip === 'onay' || notif.tip === 'red') ? "takimim.html" : "javascript:void(0)";
        const onClickAttr = targetUrl !== "javascript:void(0)" ? `onclick="window.location.href='${targetUrl}'"` : "";

        htmlContent += `
            <div class="notif-item" ${onClickAttr} style="${targetUrl !== "javascript:void(0)" ? 'cursor:pointer' : 'cursor:default'}">
                <i class="fas ${notif.icon}" style="color: ${notif.color};"></i>
                <div class="notif-item-content">
                    <strong>${escapeHtml(notif.title)}</strong>
                    <span>${escapeHtml(notif.text)}</span>
                </div>
            </div>`;
    });

    if (deskList) deskList.innerHTML = htmlContent;
    if (mobList) mobList.innerHTML = htmlContent;

    [deskBadge, mobBadge].forEach(badge => {
        if (badge) {
            badge.style.display = window.myNotifications.length > 0 ? "flex" : "none";
            badge.innerText = window.myNotifications.length;
        }
    });
};

window.toggleNotifPanel = function(panelId, event) {
    if (event) { event.preventDefault(); event.stopPropagation(); }
    const panel = document.getElementById(panelId);
    if (!panel) return;
    const isActive = panel.classList.contains("active");
    document.querySelectorAll('.notif-panel').forEach(p => p.classList.remove('active'));
    if (!isActive) panel.classList.add("active");
};

window.clearNotifications = async function(event) {
    if (event) event.stopPropagation();
    try {
        const { data: { user } } = await window.supabaseClient.auth.getUser();
        if (!user) return;
        const { error } = await window.supabaseClient
            .from('bildirimler')
            .delete()
            .eq('kullanici_id', user.id);
        if (error) throw error;

        window.myNotifications = [];
        renderNotifications();
        showNotification("Tüm bildirimler temizlendi.", "success");
    } catch (err) {
        console.error("Temizleme hatası:", err);
        showNotification("Bildirimler temizlenemedi. Lütfen tekrar deneyin.", "error");
    }
};

window.initGlobalInviteSystem = async function(userId, mevcutHarmanlanmisList = []) {
    const { data: pendingInvites } = await window.supabaseClient
        .from('team_members')
        .select('id, created_at, teams(name)')
        .eq('user_id', userId)
        .eq('status', 'pending');

    let alertedInvites = JSON.parse(sessionStorage.getItem('alertedInvites') || '[]');
    let newAlertsFound = false;

    if (pendingInvites) {
        pendingInvites.forEach(invite => {
            const teamName = invite.teams?.name || "Bir takım";
            if (!alertedInvites.includes(invite.id)) {
                showNotification(`${teamName} seni takıma çağırıyor!`, "info");
                alertedInvites.push(invite.id);
                newAlertsFound = true;
            }
            mevcutHarmanlanmisList.push({
                id: invite.id,
                tablo: 'team_members',
                tip: 'davet',
                title: 'Yeni Takım Daveti!',
                text: `${teamName} seni takıma çağırıyor.`,
                created_at: invite.created_at || new Date().toISOString()
            });
        });
        if (newAlertsFound) sessionStorage.setItem('alertedInvites', JSON.stringify(alertedInvites));
    }

    mevcutHarmanlanmisList.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    window.myNotifications = mevcutHarmanlanmisList.map(item => {
        const styleObj = getIconForType(item.tip);
        return { ...item, icon: styleObj.icon, color: styleObj.color };
    });
    renderNotifications();

    if (window.globalInviteChannel) {
        window.supabaseClient.removeChannel(window.globalInviteChannel);
    }

    window.globalInviteChannel = window.supabaseClient.channel('global-invite-' + userId);
    window.globalInviteChannel.on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'team_members', filter: `user_id=eq.${userId}` },
        async (payload) => {
            const tId = payload.new.team_id;
            const status = payload.new.status;

            const { data: teamData } = await window.supabaseClient.from('teams').select('name').eq('id', tId).single();
            const teamName = teamData ? teamData.name : "Bir takım";

            if (status === 'pending') {
                showNotification(`YENİ DAVET: ${teamName} seni takıma çağırıyor!`, "info");

                let alerted = JSON.parse(sessionStorage.getItem('alertedInvites') || '[]');
                alerted.push(payload.new.id);
                sessionStorage.setItem('alertedInvites', JSON.stringify(alerted));

                window.myNotifications.unshift({
                    id: payload.new.id,
                    tablo: 'team_members',
                    tip: 'davet',
                    icon: 'fa-envelope-open-text',
                    color: '#fbbf24',
                    title: 'Yeni Davet!',
                    text: `${teamName} seni takıma çağırıyor.`,
                    created_at: payload.new.created_at || new Date().toISOString()
                });
            } else if (status === 'accepted') {
                showNotification(`BAŞARILI: ${teamName} takımınız kuruldu!`, "success");

                window.myNotifications.unshift({
                    id: payload.new.id,
                    tablo: 'team_members',
                    tip: 'onay',
                    icon: 'fa-check-circle',
                    color: '#34d399',
                    title: 'Takım Kuruldu!',
                    text: `${teamName} takımınız başarıyla oluşturuldu.`,
                    created_at: payload.new.created_at || new Date().toISOString()
                });
            }

            window.myNotifications.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
            window.renderNotifications();
        }).subscribe();
};

// ==========================================
// WE ARE ONE — KVKK OPT-IN ÇEREZ YÖNETİMİ
// ==========================================

const cookiePolicyContent = `
    <h4>Çerez Nedir ve Hangi Amaçlarla Kullanıyoruz?</h4>
    <p>Çerezler, <strong>WE ARE ONE</strong> platformunu ziyaret ettiğinizde tarayıcınız aracılığıyla cihazınıza yerleştirilen küçük metin dosyalarıdır. Platformumuzda çerezleri; hesap güvenliğinizi sağlamak, site performansını ölçmek ve turnuva deneyiminizi kişiselleştirmek amacıyla kullanmaktayız.</p>

    <h4>Sitemizde Kullanılan Çerez Türleri ve Hukuki Sebepleri</h4>
    <ul>
        <li><strong>Kesinlikle Gerekli (Zorunlu) Çerezler:</strong> Güvenli oturum yönetimi, turnuva başvuru formlarının çalışması ve temel güvenlik mekanizmaları için zorunludur. KVKK m. 5/2-f kapsamında işlenir.</li>
        <li><strong>İşlevsellik Çerezleri:</strong> Tercihlerinizi ve arayüz ayarlarınızı hatırlayarak kişiselleştirilmiş bir deneyim sunar. Yalnızca açık rızanız halinde kullanılır.</li>
        <li><strong>Performans ve Analitik Çerezleri:</strong> Turnuva ve fikstür sayfalarındaki yoğunluğun analizi ve hata takibi için istatistiksel veri üretir. Yalnızca açık rızanız halinde kullanılır.</li>
    </ul>

    <h4>Çerez Tercihlerinin Yönetimi ve Haklarınız</h4>
    <p>Çerez tercihlerinizi profil ayarlarınızdan veya tarayıcınız üzerinden dilediğiniz zaman sıfırlayabilirsiniz. KVKK m. 11 kapsamındaki talepleriniz için <strong>info@weareone.gg</strong> adresinden bize ulaşabilirsiniz.</p>
`;

function initCookieConsent() {
    const consentStatus = localStorage.getItem('obb_cookie_consent');

    if (consentStatus === 'accepted') {
        injectGoogleAnalytics();
    } else if (!consentStatus) {
        renderCookieBanner();
    }
}

function renderCookieBanner() {
    const style = document.createElement('style');
    style.innerHTML = `
        .cookie-banner-wrapper { position: fixed; bottom: 0; left: 0; width: 100%; background: rgba(11, 9, 20, 0.96); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border-top: 1px solid rgba(157, 134, 255, 0.32); z-index: 9999; padding: 20px 6%; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 18px; box-shadow: 0 -16px 45px rgba(0, 0, 0, 0.85); transform: translateY(100%); transition: transform 0.5s cubic-bezier(0.22, 1, 0.36, 1); }
        .cookie-banner-wrapper.show { transform: translateY(0); }
        .cookie-text { flex: 1; min-width: 280px; }
        .cookie-text h3 { font-family: var(--font-display, sans-serif); color: #f8f9fc; margin: 0 0 6px 0; font-size: 14px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; }
        .cookie-text p { color: #8b899c; font-size: 12.5px; margin: 0; line-height: 1.55; }
        .cookie-text a { color: #9d86ff; text-decoration: underline; cursor: pointer; font-weight: 700; }
        .cookie-actions { display: flex; gap: 10px; flex-shrink: 0; }
        .cookie-btn { padding: 11px 20px; border-radius: 999px; font-family: var(--font-display, sans-serif); font-weight: 700; font-size: 11.5px; letter-spacing: 1px; cursor: pointer; transition: 0.3s; text-transform: uppercase; border: 1px solid transparent; }
        .cookie-btn.accept { background: linear-gradient(135deg, #392667 0%, #7456f1 100%); border-color: rgba(255,255,255,0.2); color: #fff; box-shadow: 0 6px 20px rgba(116, 86, 241, 0.35); }
        .cookie-btn.accept:hover { transform: translateY(-1px); box-shadow: 0 10px 26px rgba(116, 86, 241, 0.5); }
        .cookie-btn.reject { background: rgba(255,255,255,0.04); color: #c9cad8; border-color: rgba(255,255,255,0.12); }
        .cookie-btn.reject:hover { background: rgba(255,255,255,0.1); color: #fff; }

        .cookie-modal-overlay { display: none; position: fixed; inset: 0; background: rgba(3, 2, 7, 0.86); z-index: 10000; justify-content: center; align-items: center; backdrop-filter: blur(12px); padding: 16px; }
        .cookie-modal-overlay.active { display: flex; }
        .cookie-modal { background: linear-gradient(180deg, #130f24 0%, #090712 100%); border: 1px solid rgba(116, 86, 241, 0.35); border-radius: 20px; width: 100%; max-width: 650px; max-height: 82vh; display: flex; flex-direction: column; position: relative; overflow: hidden; box-shadow: 0 28px 70px rgba(0,0,0,0.9); }
        .cookie-modal-close { position: absolute; top: 16px; right: 16px; width: 34px; height: 34px; border-radius: 50%; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1); display: flex; align-items: center; justify-content: center; font-size: 20px; color: #c9cad8; cursor: pointer; }
        .cookie-modal-header { padding: 20px 54px 18px 24px; border-bottom: 1px solid rgba(255,255,255,0.08); background: rgba(57, 38, 103, 0.2); }
        .cookie-modal-header h2 { font-family: var(--font-display, sans-serif); font-size: 16px; color: #f8f9fc; margin: 0; font-weight: 700; letter-spacing: 1px; }
        .cookie-modal-body { padding: 22px 24px; overflow-y: auto; font-size: 13.5px; color: #c9cad8; line-height: 1.7; }
        .cookie-modal-body h4 { font-family: var(--font-display, sans-serif); color: #9d86ff; margin: 18px 0 8px; font-size: 13.5px; border-left: 3px solid #9d86ff; padding-left: 10px; }
        .cookie-modal-body h4:first-child { margin-top: 0; }
        @media (max-width: 768px) { .cookie-actions { width: 100%; flex-direction: column; } .cookie-btn { width: 100%; text-align: center; } }
    `;
    document.head.appendChild(style);

    const banner = document.createElement('div');
    banner.id = 'obbCookieBanner';
    banner.className = 'cookie-banner-wrapper';
    banner.innerHTML = `
        <div class="cookie-text">
            <h3>Gizliliğinize Önem Veriyoruz</h3>
            <p>WE ARE ONE deneyiminizi geliştirmek ve site performansını analiz etmek için çerezler kullanıyoruz. Detaylar için <a onclick="openCookiePolicyModal()">Çerez Politikamızı</a> inceleyebilirsiniz.</p>
        </div>
        <div class="cookie-actions">
            <button class="cookie-btn reject" onclick="handleCookieConsent('rejected')">Sadece Zorunlu Çerezler</button>
            <button class="cookie-btn accept" onclick="handleCookieConsent('accepted')">Tümünü Kabul Et</button>
        </div>
    `;
    document.body.appendChild(banner);

    const modal = document.createElement('div');
    modal.id = 'obbCookieModal';
    modal.className = 'cookie-modal-overlay';
    modal.innerHTML = `
        <div class="cookie-modal" onclick="event.stopPropagation()">
            <span class="cookie-modal-close" onclick="closeCookiePolicyModal()">&times;</span>
            <div class="cookie-modal-header">
                <h2>WE ARE ONE — ÇEREZ POLİTİKASI</h2>
            </div>
            <div class="cookie-modal-body">${cookiePolicyContent}</div>
        </div>
    `;
    modal.onclick = closeCookiePolicyModal;
    document.body.appendChild(modal);

    setTimeout(() => { banner.classList.add('show'); }, 450);
}

window.handleCookieConsent = function(status) {
    localStorage.setItem('obb_cookie_consent', status);
    const banner = document.getElementById('obbCookieBanner');
    if (banner) {
        banner.classList.remove('show');
        setTimeout(() => { banner.remove(); }, 500);
    }
    if (status === 'accepted') {
        injectGoogleAnalytics();
    }
};

window.openCookiePolicyModal = function() {
    const modal = document.getElementById('obbCookieModal');
    if (modal) {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
};

window.closeCookiePolicyModal = function() {
    const modal = document.getElementById('obbCookieModal');
    if (modal) {
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }
};

function injectGoogleAnalytics() {
    if (document.getElementById('ga-script-inject')) return;

    const script1 = document.createElement('script');
    script1.id = 'ga-script-inject';
    script1.async = true;
    script1.src = 'https://www.googletagmanager.com/gtag/js?id=G-9VH0LHNCS3';
    document.head.appendChild(script1);

    const script2 = document.createElement('script');
    script2.innerHTML = `
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());
        gtag('config', 'G-9VH0LHNCS3');
    `;
    document.head.appendChild(script2);
}

window.addEventListener('DOMContentLoaded', () => {
    initCookieConsent();
    const urlParams = new URLSearchParams(window.location.search);
    const isVerified = urlParams.get('verified') === 'true';
    const hashParams = new URLSearchParams(window.location.hash.substring(1));
    const isSupabaseSignup = hashParams.get('type') === 'signup';
    const isPasswordRecovery = hashParams.get('type') === 'recovery';
    const errorDescription = hashParams.get('error_description');

    if (errorDescription) {
        setTimeout(() => {
            if (errorDescription.includes('expired')) {
                showNotification("Bu onay bağlantısının süresi dolmuş veya daha önce kullanılmış. Lütfen yeni bir bağlantı isteyin.", "error");
            } else {
                showNotification("Bir hata oluştu: " + decodeURIComponent(errorDescription).replace(/\+/g, ' '), "error");
            }
        }, 500);
        window.history.replaceState({}, document.title, window.location.pathname);
        if (window.location.pathname.includes('sifre-yenile')) {
            const authCard = document.querySelector('.auth-card');
            const form = document.querySelector('form');
            if (authCard) authCard.style.display = 'none';
            else if (form) form.style.display = 'none';
            setTimeout(() => { window.location.href = 'index.html'; }, 3000);
        }
        return;
    }

    if (isVerified || isSupabaseSignup) {
        setTimeout(() => {
            showNotification("E-postanız başarıyla onaylandı! Artık giriş yapabilirsiniz.", "success");
            window.history.replaceState({}, document.title, window.location.pathname);
        }, 800);
    }

    if (isPasswordRecovery) {
        setTimeout(() => {
            showNotification("Lütfen yeni şifrenizi belirleyin.", "success");
            window.history.replaceState({}, document.title, window.location.pathname);
        }, 1200);
    }
});
