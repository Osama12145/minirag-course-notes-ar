document.addEventListener('DOMContentLoaded', () => {

    // ── DOM refs ──────────────────────────────────────────────
    const navLinksContainer = document.getElementById('nav-links');
    const contentContainer  = document.getElementById('content-container');
    const pageToc           = document.getElementById('page-toc');
    const searchInput       = document.getElementById('search-input');
    const mobileMenuBtn     = document.getElementById('mobile-menu-btn');
    const themeToggle       = document.getElementById('theme-toggle');
    const sidebar           = document.getElementById('sidebar');
    const progressBar       = document.getElementById('progress-bar');
    const mainContent       = document.getElementById('main-content');
    const breadcrumb        = document.getElementById('breadcrumb');
    const sectionCounter    = document.getElementById('section-counter');
    const searchModeLabel   = document.querySelector('.search-mode-label');

    // ── State ─────────────────────────────────────────────────
    let sections        = [];
    let currentSectionId = null;
    let searchMode      = 'title';   // 'title' | 'content'
    let searchTimeout   = null;
    let activeTocId     = null;
    let tocObserver     = null;
    const stableSectionIds = [
        "section-overview",
        "section-introduction",
        "section-contributors-authors",
        "section-table-of-contents-course-playlist",
        "section-project-features-tech-stack",
        "section-video-1-about-the-course",
        "section-video-2-what-will-we-build",
        "section-video-3-setup-your-tools",
        "section-video-4-project-architecture",
        "section-video-5-welcome-to-fastapi",
        "section-video-6-nested-routes-env-values",
        "section-video-7-uploading-a-file",
        "section-video-8-file-processing",
        "section-video-9-docker-mongodb-motor",
        "section-video-10-mongo-schemas-models",
        "section-video-11-mongo-indexing",
        "section-video-12-data-pipeline-enhancements",
        "section-video-13-checkpoint-1",
        "section-video-14-llm-factory",
        "section-video-15-vector-db-factory",
        "section-video-16-semantic-search",
        "section-video-17-augmented-answers",
        "section-video-18-checkpoint-2-bug-fixes",
        "section-video-19-ollama-local-llm-server",
        "section-video-20-mongodb-postgresql-sqlalchemy-alembic",
        "section-video-21-the-way-to-pgvector",
        "section-video-22-app-deployment-1-2-monitoring-and-production-setup",
        "section-video-23-app-deployment-2-2-ci-cd-servers-and-production",
        "section-videos-24-25-celery-workers-1-2-2-2",
        "section-what-s-missing-topics-for-advanced-rag",
        "section-advanced-topic-1-advanced-retrieval-techniques",
        "section-advanced-topic-2-query-understanding-and-routing",
        "section-advanced-topic-3-advanced-document-processing",
        "section-advanced-topic-4-agentic-rag",
        "section-advanced-topic-5-evaluation-and-quality-measurement",
        "section-advanced-topic-6-production-safety-and-reliability",
        "section-advanced-topic-7-conversation-and-memory",
        "section-advanced-topic-8-performance-and-scaling",
        "section-advanced-topic-9-multi-modal-rag",
        "section-advanced-topic-10-embedding-models-deep-dive",
        "section-advanced-topic-11-chunking-strategies-deep-dive",
        "section-advanced-topic-12-graphrag-and-knowledge-graphs",
        "section-advanced-topic-13-prompt-engineering-for-rag",
        "section-advanced-topic-14-rag-for-arabic-and-rtl-languages",
        "section-advanced-topic-15-prompt-injection-and-rag-security",
        "section-advanced-topic-16-metadata-filtering",
        "section-advanced-topic-17-cost-optimization-and-token-management",
        "section-advanced-topic-18-testing-rag-systems",
        "section-advanced-topic-19-langchain-and-llamaindex-integration",
        "section-advanced-topic-20-rag-vs-fine-tuning-when-to-use-which",
        "section-advanced-topic-21-structured-output-with-pydantic",
        "section-advanced-topic-22-streaming-responses-in-fastapi",
        "section-advanced-topic-23-feedback-loops-learning-from-production",
        "section-production-rag-cheatsheet-build-steps-checklist-and-best-practices",
        "section-knowledge-base-complete-the-full-learning-journey",
        "section-disclaimer"
    ];

    // ── Theme ─────────────────────────────────────────────────
    const savedTheme = localStorage.getItem('minirag-theme') || 'light';
    applyTheme(savedTheme);

    themeToggle.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme') || 'light';
        applyTheme(current === 'dark' ? 'light' : 'dark');
    });

    function applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('minirag-theme', theme);
        themeToggle.textContent = theme === 'dark' ? '☀️' : '🌙';
        // Update highlight.js theme
        const hlLink = document.getElementById('hljs-theme');
        if (hlLink) {
            hlLink.href = theme === 'dark'
                ? 'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/github-dark.min.css'
                : 'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/github.min.css';
        }
    }

    // ── Configure marked.js ───────────────────────────────────
    marked.setOptions({
        highlight(code, lang) {
            const language = hljs.getLanguage(lang) ? lang : 'plaintext';
            return hljs.highlight(code, { language }).value;
        },
        langPrefix: 'hljs language-'
    });

    // ── Mobile menu ───────────────────────────────────────────
    mobileMenuBtn.addEventListener('click', () => sidebar.classList.toggle('open'));
    document.addEventListener('click', (e) => {
        if (window.innerWidth <= 768 &&
            !sidebar.contains(e.target) &&
            !mobileMenuBtn.contains(e.target) &&
            sidebar.classList.contains('open')) {
            sidebar.classList.remove('open');
        }
    });

    // ── Reading progress bar ──────────────────────────────────
    mainContent.addEventListener('scroll', () => {
        const el = mainContent;
        const scrolled = el.scrollTop;
        const total    = el.scrollHeight - el.clientHeight;
        const pct      = total > 0 ? Math.round((scrolled / total) * 100) : 0;
        progressBar.style.width = pct + '%';
    });

    // ── Fetch markdown ────────────────────────────────────────
    fetch('minirag_course_notes.md')
        .then(r => { if (!r.ok) throw new Error('fetch failed'); return r.text(); })
        .then(md => parseMarkdown(md))
        .catch(() => {
            navLinksContainer.innerHTML =
                '<li style="color:#cf222e;padding:12px 10px;font-size:.85rem">تعذر تحميل الملف — شغل start_viewer.bat أولًا.</li>';
            contentContainer.innerHTML = `
                <div style="background:var(--bg-card);border:1px solid var(--border);padding:32px;border-radius:12px;text-align:center;">
                    <h2 style="color:var(--text-main)">تعذر تحميل الملاحظات</h2>
                    <p style="color:var(--text-muted);margin-top:10px;">افتح index.html عبر السيرفر المحلي <strong>start_viewer.bat</strong> لأن المتصفحات تمنع تحميل الملفات مباشرة.</p>
                </div>`;
        });

    // ── Parse markdown into sections ──────────────────────────
    function parseMarkdown(markdown) {
        // Before splitting, blank out ## headings inside fenced code blocks
        // so they are never mistaken for real section boundaries.
        const sanitized = markdown.replace(/```[\s\S]*?```/g, match =>
            match.replace(/^## .+$/gm, '## [code-block-heading]')
        );

        // Split on ## headings (top-level sections)
        const rawSections = sanitized.split(/\n(?=## )/);

        sections = rawSections.map((raw, idx) => {
            const lines = raw.split('\n');
            const titleLine = lines[0];
            let title = titleLine.startsWith('##')
                ? titleLine.replace(/^##\s+/, '').trim()
                : 'نظرة عامة';
            if (idx === 0 && !titleLine.startsWith('##')) title = 'نظرة عامة';

            const fallbackId = 'section-' + title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
            // Strip markdown for plain-text content search
            const plainText = raw
                .replace(/```[\s\S]*?```/g, ' ')
                .replace(/`[^`]+`/g, ' ')
                .replace(/[#*_>~\[\]]/g, '')
                .replace(/\s+/g, ' ')
                .trim();

            return { id: fallbackId, title, content: raw, plainText };
        }).filter(s =>
            s.content.trim().length > 0 &&
            // drop headings that were inside code fences (sanitized placeholders)
            !/^\[code-block-heading\]$/i.test(s.title) &&
            // drop bare single-word sections with no emoji that are clearly README artifacts
            !/^(features|tech stack|setup|running the app)$/i.test(s.title)
        ).map((section, idx) => ({
            ...section,
            id: stableSectionIds[idx] || section.id || `section-${idx + 1}`
        }));

        renderSidebar();

        const hash = window.location.hash.slice(1);
        const target = sections.find(s => s.id === hash) || sections[0];
        if (target) renderContent(target.id);

        // Update section counter display
        updateCounter();
    }

    // ── Sidebar rendering with groups ─────────────────────────
    function renderSidebar(filterText = '') {
        navLinksContainer.innerHTML = '';

        const q = filterText.trim().toLowerCase();

        if (q) {
            // Flat filtered list
            const hits = sections.filter(s =>
                searchMode === 'content'
                    ? s.plainText.toLowerCase().includes(q)
                    : s.title.toLowerCase().includes(q)
            );

            if (hits.length === 0) {
                navLinksContainer.innerHTML =
                    '<li style="padding:12px 10px;color:var(--text-muted);font-size:.85rem">لا توجد نتائج.</li>';
                return;
            }

            hits.forEach(sec => navLinksContainer.appendChild(makeLinkLi(sec)));
            return;
        }

        // Grouped nav (no filter)
        const groups = [
            { label: 'البداية', key: 'start',    match: s => /overview|introduction|contributors-authors|table-of-contents|project-features/.test(s.id) },
            { label: 'فيديوهات الكورس',   key: 'videos',   match: s => /section-video|section-videos/.test(s.id) },
            { label: 'نقاط المراجعة',     key: 'check',    match: s => /checkpoint|knowledge-base-complete|what-s-missing/.test(s.id) },
            { label: 'مواضيع متقدمة', key: 'advanced', match: s => /advanced-topic/.test(s.id) },
            { label: 'أدلة مرجعية',key: 'ref',      match: s => /chatbot-production|rag-architectures|ai-design-patterns|generative-ai-interview|level-\d/.test(s.id) },
            { label: 'Production',      key: 'prod',     match: s => /cheatsheet|best-practices/.test(s.id) },
        ];

        const assigned = new Set();

        groups.forEach(({ label, key, match }) => {
            const items = sections.filter(s => match(s) && !assigned.has(s.id));
            items.forEach(s => assigned.add(s.id));
            if (items.length === 0) return;

            const collapseKey = `nav-group-${key}`;
            const isCollapsed = localStorage.getItem(collapseKey) === 'collapsed';

            const groupEl = document.createElement('div');
            groupEl.className = 'nav-group' + (isCollapsed ? ' collapsed' : '');

            const header = document.createElement('div');
            header.className = 'nav-group-header';
            header.innerHTML = `<span class="nav-group-label">${label}</span><span class="nav-group-toggle">▾</span>`;
            header.addEventListener('click', () => {
                groupEl.classList.toggle('collapsed');
                localStorage.setItem(collapseKey, groupEl.classList.contains('collapsed') ? 'collapsed' : 'open');
            });

            const itemsEl = document.createElement('div');
            itemsEl.className = 'nav-group-items';
            items.forEach(sec => itemsEl.appendChild(makeLinkLi(sec)));

            groupEl.appendChild(header);
            groupEl.appendChild(itemsEl);
            navLinksContainer.appendChild(groupEl);
        });

        // Anything not assigned
        const rest = sections.filter(s => !assigned.has(s.id));
        if (rest.length > 0) {
            const groupEl = document.createElement('div');
            groupEl.className = 'nav-group';
            const header = document.createElement('div');
            header.className = 'nav-group-header';
            header.innerHTML = `<span class="nav-group-label">أخرى</span><span class="nav-group-toggle">▾</span>`;
            const itemsEl = document.createElement('div');
            itemsEl.className = 'nav-group-items';
            rest.forEach(sec => itemsEl.appendChild(makeLinkLi(sec)));
            groupEl.appendChild(header);
            groupEl.appendChild(itemsEl);
            navLinksContainer.appendChild(groupEl);
        }
    }

    function makeLinkLi(sec) {
        const li = document.createElement('li');
        const a  = document.createElement('a');
        a.href      = `#${sec.id}`;
        a.className = `nav-link${sec.id === currentSectionId ? ' active' : ''}`;
        a.textContent = sec.title;
        a.title     = sec.title;
        a.addEventListener('click', e => {
            e.preventDefault();
            window.history.pushState(null, null, `#${sec.id}`);
            renderContent(sec.id);
            if (window.innerWidth <= 768) sidebar.classList.remove('open');
        });
        li.appendChild(a);
        return li;
    }

    // ── Render content ────────────────────────────────────────
    function renderContent(id) {
        const section = sections.find(s => s.id === id);
        if (!section) return;

        currentSectionId = id;

        // Update active nav link
        document.querySelectorAll('.nav-link').forEach(a => {
            a.classList.toggle('active', a.getAttribute('href') === `#${id}`);
        });

        // Scroll active link into sidebar view
        const activeLink = navLinksContainer.querySelector('.nav-link.active');
        if (activeLink) activeLink.scrollIntoView({ block: 'nearest' });

        // Render content
        if (section.id === 'section-overview') {
            contentContainer.innerHTML = buildOverviewHTML();
            pageToc.innerHTML = '';
        } else {
            contentContainer.innerHTML = marked.parse(section.content);
            addCopyButtons();
            buildPageToc();
        }

        mainContent.scrollTop = 0;
        updateBreadcrumb(section.title);
        updateCounter();
    }

    // ── Copy buttons ──────────────────────────────────────────
    function addCopyButtons() {
        contentContainer.querySelectorAll('pre').forEach(pre => {
            const code = pre.querySelector('code');
            if (!code) return;

            // Detect language from class
            const langClass = [...code.classList].find(c => c.startsWith('language-'));
            const lang = langClass ? langClass.replace('language-', '').replace('hljs ', '') : '';

            // Language badge (only if meaningful)
            if (lang && lang !== 'plaintext') {
                const badge = document.createElement('span');
                badge.className = 'code-lang';
                badge.textContent = lang;
                pre.style.paddingTop = '32px';
                pre.appendChild(badge);
            }

            const btn = document.createElement('button');
            btn.className = 'copy-btn';
            btn.textContent = 'نسخ';
            btn.addEventListener('click', async () => {
                try {
                    await navigator.clipboard.writeText(code.innerText);
                    btn.textContent = '✓ تم النسخ';
                    btn.classList.add('copied');
                    setTimeout(() => {
                        btn.textContent = 'نسخ';
                        btn.classList.remove('copied');
                    }, 2000);
                } catch {
                    btn.textContent = 'فشل';
                    setTimeout(() => { btn.textContent = 'نسخ'; }, 2000);
                }
            });
            pre.appendChild(btn);
        });
    }

    // ── In-page TOC ───────────────────────────────────────────
    function buildPageToc() {
        if (tocObserver) tocObserver.disconnect();
        pageToc.innerHTML = '';

        const headings = [...contentContainer.querySelectorAll('h2, h3, h4')];
        if (headings.length < 3) return;  // not worth showing for tiny sections

        // Assign IDs to headings for linking
        headings.forEach((h, i) => {
            if (!h.id) {
                h.id = 'h-' + h.textContent.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + i;
            }
        });

        const label = document.createElement('div');
        label.className = 'page-toc-label';
        label.textContent = 'في هذه الصفحة';
        pageToc.appendChild(label);

        const list = document.createElement('ul');
        list.className = 'page-toc-list';

        headings.forEach(h => {
            const li  = document.createElement('li');
            li.className = `page-toc-item depth-${h.tagName.toLowerCase()}`;
            li.dataset.target = h.id;
            const a   = document.createElement('a');
            a.href    = `#${h.id}`;
            a.textContent = h.textContent.replace(/^[#🔹🔬🏗️💡🎯🟢🟡🔴⚫🔀📐⚡🔄]+\s*/, '');
            a.addEventListener('click', e => {
                e.preventDefault();
                h.scrollIntoView({ behavior: 'smooth', block: 'start' });
            });
            li.appendChild(a);
            list.appendChild(li);
        });

        pageToc.appendChild(list);

        // Intersection observer to highlight active heading
        tocObserver = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    document.querySelectorAll('.page-toc-item').forEach(li => li.classList.remove('active'));
                    const target = document.querySelector(`.page-toc-item[data-target="${entry.target.id}"]`);
                    if (target) target.classList.add('active');
                }
            });
        }, { rootMargin: '-10% 0px -80% 0px', root: mainContent });

        headings.forEach(h => tocObserver.observe(h));
    }

    // ── Full-text search ──────────────────────────────────────
    searchInput.addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            const q = e.target.value.trim();
            if (!q) {
                renderSidebar();
                if (currentSectionId) renderContent(currentSectionId);
                return;
            }
            if (searchMode === 'content') {
                renderFullTextResults(q);
            } else {
                renderSidebar(q);
            }
        }, 180);
    });

    // Toggle search mode (Ctrl+Shift+F for full-text)
    searchInput.addEventListener('keydown', e => {
        if (e.key === 'Enter' && searchInput.value.trim()) {
            // Switch to full-text on Enter if in title mode
            if (searchMode === 'title') {
                searchMode = 'content';
                if (searchModeLabel) searchModeLabel.textContent = 'بحث داخل النص الكامل — Esc للمسح';
                renderFullTextResults(searchInput.value.trim());
            }
        }
        if (e.key === 'Escape') {
            searchInput.value = '';
            searchMode = 'title';
            if (searchModeLabel) searchModeLabel.textContent = 'اضغط Enter للبحث داخل النص الكامل';
            renderSidebar();
            if (currentSectionId) renderContent(currentSectionId);
            searchInput.blur();
        }
    });

    function renderFullTextResults(query) {
        const q = query.toLowerCase();
        const results = [];

        sections.forEach(sec => {
            if (sec.id === 'section-overview') return;
            const idx = sec.plainText.toLowerCase().indexOf(q);
            if (idx === -1) return;

            // Get surrounding excerpt
            const start   = Math.max(0, idx - 80);
            const end     = Math.min(sec.plainText.length, idx + query.length + 120);
            let excerpt   = sec.plainText.slice(start, end).trim();
            if (start > 0) excerpt = '...' + excerpt;
            if (end < sec.plainText.length) excerpt += '...';

            // Highlight the match
            const re = new RegExp(`(${escapeRegex(query)})`, 'gi');
            const highlightedExcerpt = excerpt.replace(re, '<mark>$1</mark>');
            const highlightedTitle   = sec.title.replace(re, '<mark>$1</mark>');

            results.push({ sec, highlightedTitle, highlightedExcerpt, idx });
        });

        // Sidebar: flat filtered list
        renderSidebar(query);

        // Main area: results panel
        if (results.length === 0) {
            contentContainer.innerHTML = `
                <div class="search-results-panel">
                    <div class="search-no-results">
                        <div style="font-size:2rem;margin-bottom:12px">🔍</div>
                        لا توجد نتائج لـ <strong>"${escapeHtml(query)}"</strong><br>
                        <span style="font-size:.8rem;margin-top:6px;display:block">جرّب كلمات مختلفة أو تأكد من الكتابة</span>
                    </div>
                </div>`;
            pageToc.innerHTML = '';
            return;
        }

        contentContainer.innerHTML = `
            <div class="search-results-panel">
                <div class="search-results-header">
                    تم العثور على <strong>${results.length}</strong> قسم مطابق لـ <strong>"${escapeHtml(query)}"</strong>
                    <span style="color:var(--text-sub);margin-right:8px;font-size:.75rem">اضغط على نتيجة لفتح القسم</span>
                </div>
                ${results.map(r => `
                    <div class="search-result-item" data-section-id="${r.sec.id}">
                        <div class="search-result-title">${r.highlightedTitle}</div>
                        <div class="search-result-excerpt">${r.highlightedExcerpt}</div>
                    </div>
                `).join('')}
            </div>`;

        pageToc.innerHTML = '';

        // Click result → open section
        contentContainer.querySelectorAll('.search-result-item').forEach(el => {
            el.addEventListener('click', () => {
                const id = el.dataset.sectionId;
                searchInput.value = '';
                searchMode = 'title';
                if (searchModeLabel) searchModeLabel.textContent = 'اضغط Enter للبحث داخل النص الكامل';
                renderSidebar();
                window.history.pushState(null, null, `#${id}`);
                renderContent(id);
            });
        });
    }

    // ── Internal link clicks (within rendered content) ────────
    contentContainer.addEventListener('click', e => {
        const link = e.target.closest('a[href^="#"]');
        if (!link) return;
        const targetId = link.getAttribute('href').slice(1);
        const section  = sections.find(s => s.id === targetId);
        if (section) {
            e.preventDefault();
            window.history.pushState(null, null, `#${targetId}`);
            renderContent(targetId);
            if (window.innerWidth <= 768) sidebar.classList.remove('open');
        }
    });

    // ── Breadcrumb & counter ──────────────────────────────────
    function updateBreadcrumb(title) {
        if (!breadcrumb) return;
        const group = getGroupForTitle(title);
        breadcrumb.innerHTML = group
            ? `<span style="color:var(--text-sub)">${group} /</span> <strong>${escapeHtml(title)}</strong>`
            : `<strong>${escapeHtml(title)}</strong>`;
    }

    function getGroupForTitle(title) {
        if (/video\s*\d|videos\s*\d/i.test(title)) return '🎬 فيديوهات الكورس';
        if (/advanced topic/i.test(title))           return '🧠 مواضيع متقدمة';
        if (/chatbot production|rag architectures|design patterns|interview guide|level \d/i.test(title)) return '📚 أدلة مرجعية';
        if (/cheatsheet|best practices/i.test(title)) return '✅ Production';
        return '';
    }

    function updateCounter() {
        if (!sectionCounter) return;
        const idx = sections.findIndex(s => s.id === currentSectionId);
        sectionCounter.textContent = idx >= 0
            ? `${idx + 1} / ${sections.length}`
            : '';
    }

    // ── Keyboard shortcuts ────────────────────────────────────
    document.addEventListener('keydown', e => {
        // / → focus search
        if (e.key === '/' && document.activeElement !== searchInput) {
            e.preventDefault();
            searchInput.focus();
            searchInput.select();
            return;
        }

        // Arrow keys → scroll within the current page
        if (document.activeElement === searchInput) return;
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            mainContent.scrollBy({ top: 120, behavior: 'smooth' });
        }
        if (e.key === 'ArrowUp') {
            e.preventDefault();
            mainContent.scrollBy({ top: -120, behavior: 'smooth' });
        }
    });

    // ── Browser back/forward ──────────────────────────────────
    window.addEventListener('popstate', () => {
        const id = window.location.hash.slice(1);
        if (id) renderContent(id);
    });

    // ── Overview builder ──────────────────────────────────────
    function buildOverviewHTML() {
        const nonOv       = sections.filter(s => s.id !== 'section-overview');
        const intro       = nonOv.filter(s => /introduction|contributors-authors|table-of-contents|project-features/.test(s.id));
        const videos      = nonOv.filter(s => /section-video|section-videos/.test(s.id));
        const checkpoints = nonOv.filter(s => /checkpoint|knowledge-base-complete|what-s-missing/.test(s.id));
        const advanced    = nonOv.filter(s => /advanced-topic/.test(s.id));
        const reference   = nonOv.filter(s => /chatbot-production|rag-architectures|ai-design-patterns|generative-ai-interview|level-\d/.test(s.id));
        const cheatsheet  = nonOv.filter(s => /cheatsheet|best-practices/.test(s.id));

        const card = sec => `
            <a href="#${sec.id}" class="ov-card" data-section-id="${sec.id}">
                <span class="ov-card-title">${escapeHtml(sec.title)}</span>
                <span class="ov-card-arrow">→</span>
            </a>`;

        const group = (label, emoji, items, mod = '') => items.length === 0 ? '' : `
            <div class="ov-group ${mod}">
                <h2 class="ov-group-label">${emoji} ${label}</h2>
                <div class="ov-cards">${items.map(card).join('')}</div>
            </div>`;

        const contributors = [
            { name: 'Abu Bakr Soliman', role: 'Course Instructor', url: 'https://www.linkedin.com/in/bakrianoo/' },
            { name: 'Ahmed Amin',       role: 'AI Engineer @ Takhaial', url: 'https://www.linkedin.com/in/ahmed-amin-47196321a/?locale=ar' },
            { name: 'Hesham Haroon',    role: 'AI Team Lead | GenAI Specialist', url: 'https://www.linkedin.com/in/hesham-haroon/' },
            { name: 'Lamhot Siagian',   role: 'PhD Student | AI Engineer', url: 'https://www.linkedin.com/in/lamhotsiagian/' },
            { name: 'Chandra Sekhar',   role: 'AI Practitioner', url: 'https://www.linkedin.com/in/v-chandra-sekhar/' },
        ];

        return `
        <!-- ── Hero ─────────────────────────────── -->
        <div class="ov-hero">
            <div class="ov-hero-icon">📚</div>
            <h1 class="ov-hero-title">ملاحظات كورس MiniRAG</h1>
            <p class="ov-hero-sub">قاعدة معرفة عربية وتفاعلية تغطي أنظمة RAG من الأساسيات إلى أفكار Production-ready.</p>

            <div class="ov-stats">
                <div class="ov-stat"><span class="ov-stat-n">25</span><span class="ov-stat-l">فيديو</span></div>
                <div class="ov-stat"><span class="ov-stat-n">${advanced.length}</span><span class="ov-stat-l">موضوع متقدم</span></div>
                <div class="ov-stat"><span class="ov-stat-n">4</span><span class="ov-stat-l">أدلة مرجعية</span></div>
                <div class="ov-stat"><span class="ov-stat-n">${sections.length - 1}</span><span class="ov-stat-l">قسم</span></div>
            </div>

            <div class="ov-quick">
                ${videos[0] ? `<a href="#${videos[0].id}" class="ov-btn ov-btn-video" data-section-id="${videos[0].id}">🎬 ابدأ من الفيديو 1</a>` : ''}
                ${advanced[0] ? `<a href="#${advanced[0].id}" class="ov-btn ov-btn-advanced" data-section-id="${advanced[0].id}">🧠 المواضيع المتقدمة</a>` : ''}
                ${cheatsheet[0] ? `<a href="#${cheatsheet[0].id}" class="ov-btn ov-btn-cheatsheet" data-section-id="${cheatsheet[0].id}">✅ Production Cheatsheet</a>` : ''}
            </div>
        </div>

        <!-- ── Learner Card ──────────────────────── -->
        <div class="ov-learner-card">
            <div class="ov-learner-info">
                <span class="ov-learner-name">Ahmed Amin</span>
                <span class="ov-learner-role">AI Engineer @ Takhaial</span>
                <a href="mailto:ahmed.m.amin2003@gmail.com" class="ov-learner-email">ahmed.m.amin2003@gmail.com</a>
            </div>
            <div class="ov-learner-meta">
                <div class="ov-learner-links">
                    <a href="https://www.linkedin.com/in/ahmed-amin-47196321a/?locale=ar" target="_blank" class="ov-learner-linkedin">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>
                        LinkedIn
                    </a>
                    <a href="https://github.com/ahmedamen1" target="_blank" class="ov-learner-github">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z"/></svg>
                        GitHub
                    </a>
                </div>
            </div>
        </div>

        <!-- ── Contributors ──────────────────────── -->
        <div class="ov-contributors">
            <h2>المساهمون والمؤلفون</h2>
            <div class="ov-contributor-grid">
                ${contributors.map(c => `
                    <a href="${c.url}" target="_blank" class="ov-contributor-card">
                        <span class="ov-contributor-name">${c.name}</span>
                        <span class="ov-contributor-role">${c.role}</span>
                    </a>`).join('')}
            </div>
        </div>

        ${group('البداية', '📖', intro)}
        ${group('فيديوهات الكورس (1 - 25)', '🎬', videos, 'ov-group--videos')}
        ${group('نقاط المراجعة والمراجع', '🏁', checkpoints)}
        ${group('مواضيع متقدمة (AT-1 - AT-23)', '🧠', advanced, 'ov-group--advanced')}
        ${group('أدلة مرجعية', '📚', reference)}
        ${group('Production Cheatsheet', '✅', cheatsheet, 'ov-group--cheatsheet')}
        `;
    }

    // ── Utilities ─────────────────────────────────────────────
    function escapeHtml(str) {
        return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }
    function escapeRegex(str) {
        return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }
});
