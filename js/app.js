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
    document.querySelectorAll('header.main-nav nav ul li a').forEach(link => {
        const href = link.getAttribute('href');
        if (href && href === currentPath) {
            link.classList.add('active-tab');
        }
    });
}

async function initCore() {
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
            let scrollTop = window.pageYOffset || document.documentElement.scrollTop;
            if (scrollTop > lastScrollTop && scrollTop > 100) header.classList.add("nav-hidden");
            else header.classList.remove("nav-hidden");
            lastScrollTop = scrollTop <= 0 ? 0 : scrollTop;
        }, false);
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