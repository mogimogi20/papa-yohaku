document.addEventListener('DOMContentLoaded', () => {
    let posts = [];
    let portfolio = [];
    let settings = {};

    const formatBrToSpan = (text) => {
        return text.split('\n').map(line => `<span class="inline-block">${line}</span>`).join('<br>');
    };

    const fetchData = async () => {
        try {
            // Rubyサーバー（API）経由での取得を試行
            const response = await fetch('api/all-data?v=' + Date.now());
            if (response.ok) {
                const data = await response.json();
                posts = data.logs;
                portfolio = data.portfolio;
                settings = data.settings;
            } else {
                // APIがない（GitHub Pagesなど）場合は各JSONファイルを直接読み込む
                throw new Error('API not available');
            }
        } catch (err) {
            console.log('Falling back to direct JSON file access...');
            try {
                const [logsRes, portRes, settRes] = await Promise.all([
                    fetch('logs.json?v=' + Date.now()),
                    fetch('portfolio.json?v=' + Date.now()),
                    fetch('settings.json?v=' + Date.now())
                ]);
                posts = await logsRes.json();
                portfolio = await portRes.json();
                settings = await settRes.json();
            } catch (fallbackErr) {
                console.error('Failed to load data:', fallbackErr);
            }
        }
        applySettings();
        renderLogs();
        renderPortfolio();
    };

    const applySettings = () => {
        if (!settings) return;
        const siteTitles = document.querySelectorAll('.header__title, title');
        siteTitles.forEach(el => {
            if (el.tagName === 'TITLE') {
                el.innerText = settings.siteTitle + ' | 32歳会社員パパの日常ログ';
            } else {
                el.innerText = settings.siteTitle;
            }
        });
        const heroH = document.querySelector('.hero__headline');
        if (heroH) heroH.innerHTML = formatBrToSpan(settings.heroHeadline);
        const heroS = document.querySelector('.hero__subtext');
        if (heroS) heroS.innerHTML = formatBrToSpan(settings.heroSubtext);
        const profT = document.querySelector('#profile .section-title__ja');
        if (profT) profT.innerText = settings.profileTitle;
        const profC = document.querySelector('#profile .about__text p');
        if (profC) profC.innerText = settings.profileContent;
    };

    const renderLogs = () => {
        const logGrid = document.getElementById('log-grid');
        if (logGrid) {
            logGrid.innerHTML = posts.map(post => `
                <article class="log-card" data-post-id="${post.id}">
                    <div class="log-card__image-wrapper">
                        <img src="${post.image}" alt="${post.title}" class="log-card__image">
                    </div>
                    <div class="log-card__content">
                        <time class="log-card__date">${post.date}</time>
                        <h3 class="log-card__title">${post.title}</h3>
                        <p class="log-card__excerpt">${post.excerpt}</p>
                        <span class="log-card__more">Read More</span>
                    </div>
                </article>
            `).join('');
        }
    };

    const renderPortfolio = () => {
        const portGrid = document.getElementById('portfolio-grid');
        if (portGrid) {
            portGrid.innerHTML = portfolio.map(item => `
                <a href="${item.link || '#'}" class="portfolio-card" ${item.link && item.link !== '#' ? 'target="_blank" rel="noopener"' : ''}>
                    <div class="portfolio-card__image-wrapper">
                        <img src="${item.image}" alt="${item.title}" class="portfolio-card__image">
                    </div>
                    <div class="portfolio-card__content">
                        <span class="portfolio-card__tag">${item.tag}</span>
                        <h3 class="portfolio-card__title">${item.title}</h3>
                        <p class="portfolio-card__description">${item.description}</p>
                    </div>
                </a>
            `).join('');
        }
    };

    // --- その他 (モーダル, ハンバーガー, アニメーション) ---
    const modal = document.getElementById('log-modal');
    const modalBody = document.getElementById('modal-body');
    const modalClose = document.querySelector('.modal__close');

    document.addEventListener('click', (e) => {
        const card = e.target.closest('.log-card');
        if (card) {
            const postId = card.getAttribute('data-post-id');
            const post = posts.find(p => p.id === postId);
            if (post) {
                modalBody.innerHTML = `
                    <div class="modal__image-wrapper" style="margin-bottom: var(--space-m); border-radius: 12px; overflow: hidden; height: 300px;">
                        <img src="${post.image}" alt="${post.title}" style="width: 100%; height: 100%; object-fit: cover;">
                    </div>
                    <time style="color: var(--color-main); font-weight: 600; font-size: 0.9rem;">${post.date}</time>
                    <h2 style="margin-bottom: var(--space-s); font-size: 1.8rem;">${post.title}</h2>
                    <div class="modal-text" style="font-size: 1.05rem; line-height: 1.8;">
                        ${post.content}
                    </div>
                `;
                modal.classList.add('active');
                document.body.style.overflow = 'hidden';
            }
        }
    });

    const closeModal = () => { modal.classList.remove('active'); document.body.style.overflow = ''; };
    if (modalClose) modalClose.addEventListener('click', closeModal);
    window.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

    const hamburger = document.getElementById('hamburger');
    const nav = document.querySelector('.header__nav');
    if (hamburger) {
        hamburger.addEventListener('click', () => {
            hamburger.classList.toggle('active');
            nav.classList.toggle('active');
        });
    }

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, { threshold: 0.1 });

    document.querySelectorAll('section').forEach(section => {
        section.style.opacity = '0';
        section.style.transform = 'translateY(20px)';
        section.style.transition = 'all 0.8s ease-out';
        observer.observe(section);
    });

    fetchData();
});
