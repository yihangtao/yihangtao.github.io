function initSite() {
    const currentYear = document.getElementById('current-year');
    if (currentYear) {
        currentYear.textContent = new Date().getFullYear();
    }

    // Make all links open in a new tab
    makeAllLinksOpenInNewTab();

    // Set up MutationObserver to watch for dynamically added links
    setupLinkObserver();

    // Mobile Menu Toggle
    const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
    const mobileMenu = document.getElementById('mobile-menu');
    
    if (mobileMenuBtn && mobileMenu) {
        mobileMenuBtn.addEventListener('click', () => {
            mobileMenu.classList.toggle('hidden');
        });

        // Close menu when a link is clicked
        const mobileLinks = mobileMenu.querySelectorAll('a');
        mobileLinks.forEach(link => {
            link.addEventListener('click', () => {
                mobileMenu.classList.add('hidden');
            });
        });
    }
    
    // Load publications data from JSON file
    loadPublications();
    
    // Smooth scrolling for navigation links
    const navLinks = document.querySelectorAll('.nav-links a');
    
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            // Only apply smooth scrolling to hash links (internal page links)
            if (this.getAttribute('href').startsWith('#')) {
                e.preventDefault();
                
                const targetId = this.getAttribute('href');
                const targetSection = document.querySelector(targetId);
                
                if (targetSection) {
                    // Account for the sticky nav
                    const navHeight = document.querySelector('.top-nav').offsetHeight;
                    const targetPosition = targetSection.offsetTop - navHeight - 20;
                    
                    window.scrollTo({
                        top: targetPosition,
                        behavior: 'smooth'
                    });
                    
                    // Update active class
                    navLinks.forEach(l => l.classList.remove('active'));
                    this.classList.add('active');
                }
            }
        });
    });
    
    // Update active nav link on scroll
    window.addEventListener('scroll', function() {
        let current = '';
        const sections = document.querySelectorAll('section[id]');
        const navHeight = document.querySelector('.top-nav').offsetHeight;
        
        sections.forEach(section => {
            const sectionTop = section.offsetTop;
            const sectionHeight = section.clientHeight;
            
            if (pageYOffset >= sectionTop - navHeight - 100) {
                current = section.getAttribute('id');
            }
        });
        
        navLinks.forEach(link => {
            link.classList.remove('active');
            const linkTarget = link.getAttribute('href').substring(1);
            // Handle both homepage and about pointing to the same section
            if (linkTarget === current || 
                (current === 'homepage' && linkTarget === 'about') ||
                (current === 'about' && linkTarget === 'homepage')) {
                link.classList.add('active');
            }
        });
    });

    // Load news data
    let newsJsonPath = 'data/news.json';
    if (window.location.pathname.includes('/pages/')) {
        newsJsonPath = '../data/news.json';
    }
    
    fetch(newsJsonPath)
        .then(response => response.json())
        .then(data => {
            // Check if we're on the homepage
            const latestNewsSection = document.getElementById('latest-news');
            if (latestNewsSection) {
                // On homepage - show limited news (first 8 items)
                renderNewsItems(data.slice(0, 8), 'news-container');
            }
            
            // Check if we're on the all-news page
            const allNewsSection = document.getElementById('all-news');
            if (allNewsSection) {
                // On all-news page - show all news items
                renderNewsItems(data, 'all-news-container');
            }
        })
        .catch(error => {
            console.error('Error loading news data:', error);
        });
    
    // Load honors data
    let honorsJsonPath = 'data/honors.json';
    if (window.location.pathname.includes('/pages/')) {
        honorsJsonPath = '../data/honors.json';
    }
    
    fetch(honorsJsonPath)
        .then(response => response.json())
        .then(data => {
            // Check if we're on the homepage
            const honorsSection = document.getElementById('honors');
            if (honorsSection) {
                // On homepage - show limited honors (first 8 items)
                renderHonorsItems(data.slice(0, 8), 'honors-container');
            }
            
            // Check if we're on the all-honors page
            const allHonorsSection = document.getElementById('all-honors');
            if (allHonorsSection) {
                // On all-honors page - show all honors items
                renderHonorsItems(data, 'all-honors-container');
            }
        })
        .catch(error => {
            console.error('Error loading honors data:', error);
        });
    
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSite);
} else {
    initSite();
}

// Function to load publications from JSON
function loadPublications() {
    let publicationsJsonPath = 'data/publications.json';
    if (window.location.pathname.includes('/pages/')) {
        publicationsJsonPath = '../data/publications.json';
    }

    const featuredContainer = document.getElementById('featured-publications-container') || document.querySelector('#publications .publications-list');
    const allContainer = document.getElementById('all-publications-container');

    if (!featuredContainer && !allContainer) {
        console.warn('Publications list not found');
        return;
    }

    fetch(publicationsJsonPath)
        .then(response => {
            if (!response.ok) {
                throw new Error('Network response was not ok');
            }
            return response.json();
        })
        .then(publications => {
            console.log('Loaded publications:', publications.length);

            const pubsToShow = publications
                .filter(pub => pub.showOnHomepage)
                .sort((a, b) => {
                    // Preprints / under-review papers stay on top; accepted papers follow
                    const acceptedA = String(a.type || '').toLowerCase() === 'accepted' ? 1 : 0;
                    const acceptedB = String(b.type || '').toLowerCase() === 'accepted' ? 1 : 0;
                    if (acceptedA !== acceptedB) {
                        return acceptedA - acceptedB;
                    }

                    const orderA = a.featuredOrder ?? Number.MAX_SAFE_INTEGER;
                    const orderB = b.featuredOrder ?? Number.MAX_SAFE_INTEGER;
                    if (orderA !== orderB) {
                        return orderA - orderB;
                    }

                    const yearA = a.year ? parseInt(a.year, 10) : 0;
                    const yearB = b.year ? parseInt(b.year, 10) : 0;
                    return yearB - yearA;
                });

            if (featuredContainer) {
                renderFeaturedPublications(featuredContainer, pubsToShow);
            }

            if (allContainer) {
                renderAllPublicationsPage(allContainer, publications);
            }
        })
        .catch(error => {
            console.error('Error loading publications data:', error);
            if (featuredContainer) {
                featuredContainer.innerHTML = '<p>Failed to load publications. Please check the console for details.</p>';
            }
            if (allContainer) {
                allContainer.innerHTML = '<p class="empty-state">Failed to load publications. Please check the console for details.</p>';
            }
        });
}

function renderFeaturedPublications(container, publications) {
    container.innerHTML = '';

    if (!publications.length) {
        container.innerHTML = '<p>No featured publications available.</p>';
        return;
    }

    const ul = document.createElement('ul');
    ul.className = 'selected-pub-list';

    publications.forEach(pub => {
        ul.appendChild(createSelectedPublicationItem(pub));
    });

    container.appendChild(ul);
}

// Homepage "Selected Publications" entry: flat academic list with a small figure on the left.
function createSelectedPublicationItem(pub) {
    const li = document.createElement('li');
    li.className = 'selected-pub-item';

    if (pub.thumbnail) {
        const preferredThumbnail = getPreferredThumbnail(pub.thumbnail);

        const media = document.createElement('a');
        media.className = 'selected-pub-media';
        media.href = preferredThumbnail.primary;
        media.target = '_blank';
        media.rel = 'noopener noreferrer';
        media.setAttribute('aria-label', `View figure for ${pub.title}`);

        const img = document.createElement('img');
        img.className = 'selected-pub-thumb';
        img.src = preferredThumbnail.primary;
        img.alt = `${pub.title} figure`;
        img.loading = 'lazy';
        img.onerror = function() {
            if (this.src !== preferredThumbnail.fallback) {
                this.onerror = null;
                this.src = preferredThumbnail.fallback;
                media.href = preferredThumbnail.fallback;
            }
        };

        media.appendChild(img);
        li.appendChild(media);
    }

    const body = document.createElement('div');
    body.className = 'selected-pub-body';

    const title = document.createElement('h3');
    title.className = 'selected-pub-title';
    title.textContent = pub.displayTitle || pub.title;
    body.appendChild(title);

    const authors = document.createElement('p');
    authors.className = 'selected-pub-authors';
    authors.innerHTML = pub.authors;
    body.appendChild(authors);

    const venue = document.createElement('p');
    venue.className = 'selected-pub-venue';
    const venueText = document.createElement('em');
    const venueInfo = formatSelectedVenue(pub);
    venueText.textContent = venueInfo.text;

    if (venueInfo.badge) {
        const badge = document.createElement('span');
        badge.className = 'selected-pub-highlight';
        badge.textContent = ` (${venueInfo.badge})`;
        venueText.appendChild(badge);
    }

    venueText.appendChild(document.createTextNode('.'));
    venue.appendChild(venueText);
    body.appendChild(venue);

    const footer = document.createElement('div');
    footer.className = 'selected-pub-footer';

    if (Array.isArray(pub.tags) && pub.tags.length) {
        const links = document.createElement('div');
        links.className = 'selected-pub-links';

        pub.tags.forEach(tag => {
            if (!tag.link || tag.link === '#') {
                return;
            }

            const link = document.createElement('a');
            link.className = 'selected-pub-link';
            link.href = normalizeAssetPath(tag.link);
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.textContent = getSelectedLinkLabel(tag);
            links.appendChild(link);
        });

        if (links.children.length > 0) {
            footer.appendChild(links);
        }
    }

    const venueShort = getVenueShortName(pub.venue, pub.year);
    const paperTag = Array.isArray(pub.tags)
        ? pub.tags.find(tag => tag.text === 'Paper' && tag.link && tag.link !== '#')
        : null;
    const publicationLogo = getPublicationLogoInfo(venueShort, paperTag ? paperTag.link : '');

    if (publicationLogo) {
        const logo = document.createElement('img');
        logo.className = 'selected-pub-logo';
        logo.src = normalizeAssetPath(publicationLogo.src);
        logo.alt = publicationLogo.alt;
        logo.loading = 'lazy';
        logo.onerror = function() {
            this.remove();
        };
        footer.appendChild(logo);
    }

    if (footer.children.length > 0) {
        body.appendChild(footer);
    }

    li.appendChild(body);
    return li;
}

function formatSelectedVenue(pub) {
    const venueStr = String(pub.venue || '').trim();

    if (!venueStr) {
        return { text: '', badge: '' };
    }

    if (/under review|preprint/i.test(venueStr)) {
        return { text: 'Under Review', badge: '' };
    }

    let fullName = getVenueFullName(venueStr, pub.year);
    const shortName = getVenueShortName(venueStr, pub.year)
        .replace(/'\d{2}$/, '')
        .replace(/^IEEE\s+/, '')
        .replace(/,\s*(Major|Minor)$/i, '');

    if (shortName && !/arxiv/i.test(fullName)) {
        fullName += ` (${shortName})`;
    }

    const year = pub.year || (venueStr.match(/\b(19|20)\d{2}\b/) || [])[0];
    const ordinal = getConferenceOrdinal(venueStr, year);
    if (ordinal) {
        fullName = `The ${ordinal}${getOrdinalSuffix(ordinal)} ${fullName}`;
    }

    if (year) {
        fullName += `, ${year}`;
    }

    return { text: fullName, badge: getHighlightBadge(pub.highlight) };
}

function getHighlightBadge(highlight) {
    const value = String(highlight || '').toLowerCase();

    if (value.includes('oral')) {
        return 'Oral';
    }

    if (value.includes('spotlight')) {
        return 'Spotlight';
    }

    return '';
}

// First edition anchors for the conference series shown on the homepage.
const CONFERENCE_FIRST_EDITION = {
    NeurIPS: 1986,
    AAAI: 1986,
    CVPR: 1983,
    ICRA: 1983
};

function getConferenceOrdinal(venueStr, year) {
    const numericYear = parseInt(year, 10);
    if (!numericYear) {
        return null;
    }

    for (const [name, firstEditionYear] of Object.entries(CONFERENCE_FIRST_EDITION)) {
        if (String(venueStr || '').includes(name)) {
            return numericYear - firstEditionYear;
        }
    }

    return null;
}

function getOrdinalSuffix(value) {
    const mod100 = value % 100;
    if (mod100 >= 11 && mod100 <= 13) {
        return 'th';
    }

    return { 1: 'st', 2: 'nd', 3: 'rd' }[value % 10] || 'th';
}

function getSelectedLinkLabel(tag) {
    const text = String(tag.text || '').trim();
    const link = String(tag.link || '').toLowerCase();

    if (text.toLowerCase() === 'paper') {
        return link.includes('arxiv.org') ? 'arxiv' : 'paper';
    }

    return text.toLowerCase() || 'link';
}

function renderAllPublicationsPage(container, publications) {
    const filter = getPublicationFilter();
    const filterIndicator = document.getElementById('filter-indicator');

    let filtered = publications.slice();

    if (filter === 'first-author') {
        filtered = filtered.filter(pub => pub.isFirstAuthor === true);
        if (filterIndicator) {
            filterIndicator.textContent = '(First Author Papers)';
        }
    } else if (filter === 'accepted') {
        filtered = filtered.filter(pub => String(pub.type || '').toLowerCase() === 'accepted');
        if (filterIndicator) {
            filterIndicator.textContent = '(Accepted Papers)';
        }
    } else if (filterIndicator) {
        filterIndicator.textContent = '';
    }

    updateFilterButtons(filter);
    renderAllPublications(container, filtered);
}

function renderAllPublications(container, publications) {
    container.innerHTML = '';

    if (!publications.length) {
        container.innerHTML = '<p class="empty-state">No publications found for this filter.</p>';
        return;
    }

    const grouped = new Map();

    publications
        .slice()
        .sort(compareAllPublications)
        .forEach(pub => {
            const yearLabel = getYearLabel(pub);
            if (!grouped.has(yearLabel)) {
                grouped.set(yearLabel, []);
            }
            grouped.get(yearLabel).push(pub);
        });

    Array.from(grouped.entries()).forEach(([year, items]) => {
        const group = document.createElement('div');
        group.className = 'pub-year-group';

        const header = document.createElement('h3');
        header.className = 'pub-year-header';
        header.textContent = year;
        group.appendChild(header);

        const list = document.createElement('ul');
        list.className = 'pub-list-ul';
        items.forEach(pub => {
            list.appendChild(createFeaturedPublicationItem(pub));
        });

        group.appendChild(list);
        container.appendChild(group);
    });
}

function createFeaturedPublicationItem(pub) {
    const li = document.createElement('li');
    li.className = 'pub-list-item with-thumbnail-expanded';

    const contentWrapper = document.createElement('div');
    contentWrapper.className = 'pub-content-wrapper';

    const line1 = document.createElement('div');
    line1.className = 'pub-line-1';

    const venueShort = getVenueShortName(pub.venue, pub.year);

    const titleSpan = document.createElement('span');
    titleSpan.className = 'pub-title-text';
    titleSpan.textContent = pub.displayTitle || pub.title;
    line1.appendChild(titleSpan);

    contentWrapper.appendChild(line1);

    const line2 = document.createElement('div');
    line2.className = 'pub-line-2';
    line2.innerHTML = pub.authors;
    contentWrapper.appendChild(line2);

    const line3 = document.createElement('div');
    line3.className = 'pub-line-3';

    const highlightText = pub.highlight || '';
    let badgeText = '';
    if (highlightText.toLowerCase().includes('oral')) badgeText = 'Oral';
    else if (highlightText.toLowerCase().includes('spotlight')) badgeText = 'Spotlight';

    const fullVenueName = getVenueFullName(pub.venue, pub.year);
    const venueNameSpan = document.createElement('span');
    venueNameSpan.textContent = fullVenueName;
    line3.appendChild(venueNameSpan);

    const showVenueTag = shouldShowVenueTag(pub.venue, fullVenueName, venueShort);

    if (showVenueTag) {
        const venueTagSpan = document.createElement('span');
        venueTagSpan.textContent = venueShort;
        venueTagSpan.className = 'pub-meta-tag';

        const lowerVenue = venueShort.toLowerCase();
        if (lowerVenue.includes('under review') || lowerVenue.includes('preprint') || lowerVenue.includes('arxiv')) {
            venueTagSpan.classList.add('tag-under-review');
        } else {
            venueTagSpan.classList.add('tag-conference');
        }
        line3.appendChild(venueTagSpan);
    }

    if (badgeText) {
        const badge = document.createElement('span');
        badge.className = 'pub-badge-highlight';
        badge.textContent = badgeText;
        line3.appendChild(badge);
    }

    const paperTag = Array.isArray(pub.tags)
        ? pub.tags.find(tag => tag.text === 'Paper' && tag.link && tag.link !== '#')
        : null;

    if (paperTag && !showVenueTag) {
        const sourceBadge = getPaperSourceBadge(paperTag.link);
        if (sourceBadge) {
            const sourceTag = document.createElement('span');
            sourceTag.className = `pub-meta-tag ${sourceBadge.className}`;
            sourceTag.textContent = sourceBadge.label;
            line3.appendChild(sourceTag);
        }
    }

    contentWrapper.appendChild(line3);

    const footerRow = document.createElement('div');
    footerRow.className = 'pub-line-4 pub-footer-row';

    const actionGroup = document.createElement('div');
    actionGroup.className = 'pub-action-group';

    if (pub.tags) {
        pub.tags.forEach(tag => {
            if (tag.link && tag.link !== '#') {
                const btn = document.createElement('a');
                btn.className = 'pub-link-btn';
                btn.href = normalizeAssetPath(tag.link);
                btn.target = '_blank';
                btn.rel = 'noopener noreferrer';
                btn.textContent = tag.text === 'Paper' ? 'PDF' : tag.text;
                btn.classList.add(getLinkButtonClass(tag));
                actionGroup.appendChild(btn);
            }
        });
    }

    const publicationLogo = getPublicationLogoInfo(venueShort, paperTag ? paperTag.link : '');
    if (publicationLogo) {
        const logoWrap = document.createElement('div');
        logoWrap.className = 'pub-logo-wrap';

        const logoImg = document.createElement('img');
        logoImg.className = 'pub-venue-logo';
        logoImg.src = normalizeAssetPath(publicationLogo.src);
        logoImg.alt = publicationLogo.alt;
        logoImg.loading = 'lazy';
        logoImg.onerror = function() {
            this.parentElement?.remove();
        };

        logoWrap.appendChild(logoImg);
        footerRow.appendChild(logoWrap);
    }

    if (actionGroup.children.length > 0) {
        footerRow.prepend(actionGroup);
    }

    if (footerRow.children.length > 0) {
        contentWrapper.appendChild(footerRow);
    }

    li.appendChild(contentWrapper);

    if (pub.thumbnail) {
        const thumbBox = document.createElement('div');
        thumbBox.className = 'pub-thumbnail-box';

        const thumbImg = document.createElement('img');
        const preferredThumbnail = getPreferredThumbnail(pub.thumbnail);
        thumbImg.src = preferredThumbnail.primary;
        thumbImg.alt = `${pub.title} thumbnail`;
        thumbImg.loading = 'lazy';
        thumbImg.onerror = function() {
            if (this.src !== preferredThumbnail.fallback) {
                this.onerror = null;
                this.src = preferredThumbnail.fallback;
            }
        };

        thumbBox.appendChild(thumbImg);
        li.appendChild(thumbBox);
    }

    return li;
}

function getPreferredThumbnail(thumbnailPath) {
    const lastSlash = thumbnailPath.lastIndexOf('/');
    if (lastSlash === -1) {
        const normalized = normalizeAssetPath(thumbnailPath);
        return { primary: normalized, fallback: normalized };
    }

    const directory = thumbnailPath.substring(0, lastSlash);
    return {
        primary: normalizeAssetPath(`${directory}/demo.gif`),
        fallback: normalizeAssetPath(thumbnailPath)
    };
}

function normalizeAssetPath(path) {
    if (!path) {
        return path;
    }

    if (/^(https?:|mailto:|tel:|#)/i.test(path)) {
        return path;
    }

    if (window.location.pathname.includes('/pages/') && !path.startsWith('../')) {
        return `../${path}`;
    }

    return path;
}

function getPaperSourceBadge(link) {
    const normalizedLink = String(link || '').toLowerCase();

    if (normalizedLink.includes('arxiv.org')) {
        return { label: 'ArXiv', className: 'tag-arxiv' };
    }

    if (normalizedLink.includes('openaccess.thecvf.com')) {
        return { label: 'CVF', className: 'tag-cvf' };
    }

    if (normalizedLink.includes('ieeexplore.ieee.org')) {
        return { label: 'IEEE', className: 'tag-ieee' };
    }

    if (normalizedLink.includes('openreview.net')) {
        return { label: 'OpenReview', className: 'tag-openreview' };
    }

    return null;
}

function getPublicationLogoInfo(venueShort, paperLink) {
    const short = String(venueShort || '').toLowerCase();

    if (!short) {
        return null;
    }

    if (short.includes('cvpr')) {
        return { src: 'assets/publications/logos/CVPR.png', alt: 'CVPR logo' };
    }

    if (short.includes('neurips')) {
        return { src: 'assets/publications/logos/NeurIPS.svg', alt: 'NeurIPS logo' };
    }

    if (short.includes('icml')) {
        return { src: 'assets/publications/logos/ICML.svg', alt: 'ICML logo' };
    }

    if (short.includes('icra')) {
        return { src: 'assets/publications/logos/ICRA.png', alt: 'ICRA logo' };
    }

    if (short.includes('aaai')) {
        return { src: 'assets/publications/logos/AAAI.png', alt: 'AAAI logo' };
    }

    if (short.includes('eccv')) {
        return { src: 'assets/publications/logos/ECCV.svg', alt: 'ECCV logo' };
    }

    if (short.includes('globecom')) {
        return { src: 'assets/publications/logos/GLOBECOM.png', alt: 'GLOBECOM logo' };
    }

    if (short.includes('ieee') || short.includes('tdsc') || short.includes('tmc') ||
        short.includes('jsac') || short.includes('tgcn') || short.includes('lnet') ||
        short.includes('tnse') || short.includes('iotj')) {
        return { src: 'assets/publications/logos/IEEE_Trans.png', alt: 'IEEE Transactions logo' };
    }

    if (short.includes('under review') || short.includes('preprint') || short.includes('arxiv')) {
        const sourceBadge = getPaperSourceBadge(paperLink);
        if (sourceBadge && sourceBadge.label === 'ArXiv') {
            return { src: 'assets/publications/logos/arxiv.svg', alt: 'arXiv logo' };
        }
    }

    return null;
}

function getLinkButtonClass(tag) {
    const tagText = String(tag.text || '').toLowerCase();
    if (tagText === 'paper') return 'pub-link-btn-primary';
    if (tagText === 'code') return 'pub-link-btn-secondary';
    if (tagText.includes('project')) return 'pub-link-btn-secondary';
    return 'pub-link-btn-tertiary';
}

function compareAllPublications(a, b) {
    const yearA = getComparableYear(a);
    const yearB = getComparableYear(b);
    if (yearA !== yearB) {
        return yearB - yearA;
    }

    const acceptedA = String(a.type || '').toLowerCase() === 'accepted' ? 1 : 0;
    const acceptedB = String(b.type || '').toLowerCase() === 'accepted' ? 1 : 0;
    if (acceptedA !== acceptedB) {
        return acceptedB - acceptedA;
    }

    const orderA = a.featuredOrder ?? Number.MAX_SAFE_INTEGER;
    const orderB = b.featuredOrder ?? Number.MAX_SAFE_INTEGER;
    if (orderA !== orderB) {
        return orderA - orderB;
    }

    return String(a.title || '').localeCompare(String(b.title || ''));
}

function getComparableYear(pub) {
    const parsedYear = parseInt(pub.year, 10);
    if (!Number.isNaN(parsedYear)) {
        return parsedYear;
    }
    return String(pub.type || '').toLowerCase() === 'accepted' ? 0 : 9999;
}

function getYearLabel(pub) {
    const parsedYear = parseInt(pub.year, 10);
    if (!Number.isNaN(parsedYear)) {
        return String(parsedYear);
    }
    return 'Preprints / Under Review';
}

function getPublicationFilter() {
    const params = new URLSearchParams(window.location.search);
    return params.get('filter') || 'all';
}

function updateFilterButtons(filter) {
    document.querySelectorAll('.filter-link').forEach(link => {
        link.classList.remove('active');
    });

    if (filter === 'first-author') {
        const element = document.getElementById('filter-first');
        if (element) {
            element.classList.add('active');
        }
    } else if (filter === 'accepted') {
        const element = document.getElementById('filter-accepted');
        if (element) {
            element.classList.add('active');
        }
    } else {
        const element = document.getElementById('filter-all');
        if (element) {
            element.classList.add('active');
        }
    }
}

function getVenueShortName(venueStr, year) {
    if (!venueStr) return 'Preprint';
    
    // Check for revision status
    let revisionSuffix = '';
    if (venueStr.toLowerCase().includes('major revision')) {
        revisionSuffix = ', Major';
    } else if (venueStr.toLowerCase().includes('minor revision')) {
        revisionSuffix = ', Minor';
    }

    // Remove year (4 digits at end or start)
    let s = venueStr.replace(/\d{4}/g, '').trim();
    let suffix = '';
    
    // Check if it is a conference that needs year suffix
    const conferences = ['NeurIPS', 'ICML', 'CVPR', 'ICCV', 'ECCV', 'ICRA', 'AAAI', 'GLOBECOM', 'INFOCOM', 'MOBICOM'];
    for (const conf of conferences) {
        if (s.includes(conf)) {
            // Get last two digits of year
            if (year) {
                const yearStr = year.toString();
                if (yearStr.length === 4) {
                    suffix = "'" + yearStr.substring(2);
                }
            }
            return conf + suffix + revisionSuffix;
        }
    }

    // Special cases
    if (s.toLowerCase().includes('arxiv')) return 'ArXiv' + revisionSuffix; // No year
    
    // Journals or specific conferences
    if (s.includes('TDSC')) return 'IEEE TDSC' + revisionSuffix;
    if (s.includes('TMC')) return 'IEEE TMC' + revisionSuffix;
    if (s.includes('JSAC')) return 'IEEE JSAC' + revisionSuffix;
    if (s.includes('TGCN')) return 'IEEE TGCN' + revisionSuffix;
    if (s.includes('LNET')) return 'IEEE LNET' + revisionSuffix;
    if (s.includes('TNSE')) return 'IEEE TNSE' + revisionSuffix;
    if (s.includes('IOTJ') || s.includes('IoTJ')) return 'IEEE IoTJ' + revisionSuffix;

    return s;
}

function getVenueFullName(venueStr, year) {
    if (!venueStr) return '';
    let s = venueStr.replace(/\d{4}/g, '').trim(); // Remove year

    // Journal Full Names Mapping (No Year)
    if (s.includes('TDSC')) return 'IEEE Transactions on Dependable and Secure Computing';
    if (s.includes('TMC')) return 'IEEE Transactions on Mobile Computing';
    if (s.includes('JSAC')) return 'IEEE Journal on Selected Areas in Communications';
    if (s.includes('TGCN')) return 'IEEE Transactions on Green Communications and Networking';
    if (s.includes('TNSE')) return 'IEEE Transactions on Network Science and Engineering';
    if (s.includes('IoTJ') || s.includes('IoTJ')) return 'IEEE Internet of Things Journal';
    if (s.includes('LNET') || s.includes('LNet')) return 'IEEE Networking Letters';
    
    // Conference Full Names Mapping (With Year Suffix)
    if (s.includes('NeurIPS')) return 'Annual Conference on Neural Information Processing Systems';
    if (s.includes('ICML')) return 'International Conference on Machine Learning';
    if (s.includes('CVPR')) return 'IEEE Conference on Computer Vision and Pattern Recognition';
    if (s.includes('ICCV')) return 'International Conference on Computer Vision';
    if (s.includes('ECCV')) return 'European Conference on Computer Vision';
    if (s.includes('ICRA')) return 'IEEE International Conference on Robotics and Automation';
    if (s.includes('AAAI')) return 'AAAI Conference on Artificial Intelligence';
    if (s.includes('GLOBECOM')) return 'IEEE Global Communications Conference';
    if (s.includes('INFOCOM')) return 'IEEE International Conference on Computer Communications';
    if (s.includes('MOBICOM')) return 'Annual International Conference on Mobile Computing and Networking';
    
    if (s.toLowerCase().includes('arxiv')) return 'arXiv preprint';
    
    return s;
}

function shouldShowVenueTag(venueStr, fullVenueName, venueShort) {
    if (!venueShort) return false;

    const shortLower = venueShort.toLowerCase().trim();
    const fullLower = (fullVenueName || '').toLowerCase().trim();

    if (!fullLower || shortLower === fullLower) {
        return false;
    }

    if (venueStr && venueStr.toLowerCase().includes('under review')) {
        return false;
    }

    return true;
}

function getCCFRank(fullName, originalVenue) {
    const v = (fullName + ' ' + originalVenue).toLowerCase();
    
    // CCF-A
    if (v.includes('tdsc') || v.includes('dependable and secure') || 
        v.includes('tmc') || v.includes('mobile computing') || 
        v.includes('aaai') || v.includes('neurips') || 
        v.includes('cvpr') || v.includes('iccv') || 
        v.includes('infocom') || v.includes('jsac')) {
        return 'A';
    }
    
    // CCF-B
    if (v.includes('icra')) {
        return 'B';
    }
    
    // CCF-C
    if (v.includes('globecom')) {
        return 'C';
    }
    
    return null;
}

// Function to render news items
function renderNewsItems(newsData, containerId) {
    const container = document.getElementById(containerId);
    if (!container) {
        console.warn('News container not found:', containerId);
        return;
    }
    
    // Clear any existing content
    container.innerHTML = '';
    
    // Add each news item to the container
    newsData.forEach(newsItem => {
        const newsElement = document.createElement('div');
        newsElement.className = 'news-item';
        
        // Create the date element
        const dateElement = document.createElement('span');
        dateElement.className = 'news-date';
        dateElement.textContent = newsItem.date;
        
        // Create the content element
        const contentElement = document.createElement('div');
        contentElement.className = 'news-content';
        
        // Create emoji and content text
        const textSpan = document.createElement('span');
        textSpan.innerHTML = '🎉 ' + newsItem.content;
        contentElement.appendChild(textSpan);
        
        // Add links if provided in the links array format
        if (newsItem.links && newsItem.links.length > 0) {
            newsItem.links.forEach(link => {
                const space = document.createTextNode(' ');
                contentElement.appendChild(space);
                
                const linkElement = document.createElement('a');
                linkElement.href = link.url;
                linkElement.textContent = link.text;
                if (link.url && !link.url.startsWith('#')) {
                    linkElement.setAttribute('target', '_blank');
                }
                contentElement.appendChild(linkElement);
            });
        }
        
        // Check for old style link (backward compatibility)
        if (newsItem.link && newsItem.linkText) {
            const space = document.createTextNode(' ');
            contentElement.appendChild(space);
            
            const linkElement = document.createElement('a');
            linkElement.href = newsItem.link;
            linkElement.textContent = newsItem.linkText;
            if (newsItem.link && !newsItem.link.startsWith('#')) {
                linkElement.setAttribute('target', '_blank');
            }
            contentElement.appendChild(linkElement);
        }
        
        // Add date and content to the news item
        newsElement.appendChild(dateElement);
        newsElement.appendChild(contentElement);
        
        // Add the news item to the container
        container.appendChild(newsElement);
    });
}

// Function to render honors items
function renderHonorsItems(honorsData, containerId) {
    const container = document.getElementById(containerId);
    if (!container) {
        console.warn('Honors container not found:', containerId);
        return;
    }
    
    // Clear any existing content
    container.innerHTML = '';
    
    // Add each honor item to the container
    honorsData.forEach(honorItem => {
        const honorElement = document.createElement('div');
        honorElement.className = 'honor-item';
        
        // Create the year element
        const yearElement = document.createElement('div');
        yearElement.className = 'honor-year';
        
        const yearHighlight = document.createElement('span');
        yearHighlight.className = 'year-highlight';
        yearHighlight.textContent = honorItem.date;
        yearElement.appendChild(yearHighlight);
        
        // Create the content element
        const contentElement = document.createElement('div');
        contentElement.className = 'honor-content';
        
        // Create the title element
        const titleElement = document.createElement('h3');
        titleElement.textContent = honorItem.title;
        contentElement.appendChild(titleElement);
        
        // Create the description element
        const descElement = document.createElement('p');
        descElement.innerHTML = honorItem.description;
        contentElement.appendChild(descElement);
        
        // Add year and content to the honor item
        honorElement.appendChild(yearElement);
        honorElement.appendChild(contentElement);
        
        // Add the honor item to the container
        container.appendChild(honorElement);
    });
}

// Function to make all links open in a new tab
function makeAllLinksOpenInNewTab() {
    // Get all links in the document
    const links = document.querySelectorAll('a');
    
    // Loop through each link
    links.forEach(link => {
        const href = link.getAttribute('href');
        // Skip navigation links (links that start with #) and links without href
        if (href && !href.startsWith('#')) {
            // Set target to _blank to open in a new tab
            link.setAttribute('target', '_blank');
        }
    });
}

// Function to set up a MutationObserver to watch for new links
function setupLinkObserver() {
    // Select the target node (in this case, the entire document body)
    const targetNode = document.body;
    
    // Options for the observer (which mutations to observe)
    const config = { 
        childList: true, // observe direct children
        subtree: true, // and lower descendants too
        characterData: false, // don't care about text changes
        attributes: false // don't care about attribute changes
    };
    
    // Callback function to execute when mutations are observed
    const callback = function(mutationsList, observer) {
        // Check if any new nodes were added
        let newLinksAdded = false;
        
        for (const mutation of mutationsList) {
            if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
                // Check if any of the added nodes are links or contain links
                for (const node of mutation.addedNodes) {
                    if (node.nodeType === 1) { // ELEMENT_NODE
                        if (node.tagName === 'A') {
                            newLinksAdded = true;
                            break;
                        } else if (node.querySelectorAll) {
                            const links = node.querySelectorAll('a');
                            if (links.length > 0) {
                                newLinksAdded = true;
                                break;
                            }
                        }
                    }
                }
            }
            
            if (newLinksAdded) break;
        }
        
        // If new links were added, update them to open in new tabs
        if (newLinksAdded) {
            makeAllLinksOpenInNewTab();
        }
    };
    
    // Create an observer instance linked to the callback function
    const observer = new MutationObserver(callback);
    
    // Start observing the target node for configured mutations
    observer.observe(targetNode, config);
} 
