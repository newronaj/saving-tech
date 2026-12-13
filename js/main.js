/* ==========================================================================
   Saving Tech: shared site script
   Loaded at the end of every page, before any page-specific script.
   ========================================================================== */

(function () {
    'use strict';

    // Footer copyright year
    var year = document.getElementById('year');
    if (year) {
        year.textContent = new Date().getFullYear();
    }

    // Mobile navigation: the menu button shows and hides the nav links
    var navToggle = document.querySelector('.nav-toggle');
    var siteNav = document.getElementById('site-nav');
    if (navToggle && siteNav) {
        navToggle.addEventListener('click', function () {
            var isOpen = siteNav.classList.toggle('is-open');
            navToggle.setAttribute('aria-expanded', String(isOpen));
            navToggle.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
        });

        // Escape closes the open menu and puts focus back on the menu button
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && siteNav.classList.contains('is-open')) {
                siteNav.classList.remove('is-open');
                navToggle.setAttribute('aria-expanded', 'false');
                navToggle.setAttribute('aria-label', 'Open menu');
                navToggle.focus();
            }
        });
    }

    // Website forms: booking, enquiry and email list sign-up forms.
    // Each form posts to Web3Forms (web3forms.com), which emails the
    // submission to Saving Tech and then sends the visitor to ThankYou.html
    // (the form's hidden redirect field). The forms work without this script;
    // it shows "Sending..." on the button so a form isn't sent twice, and when
    // the site is tested on this computer (localhost) it brings the visitor
    // back to the local thank-you page instead of the live one.
    var sendForms = document.querySelectorAll('form[action^="https://api.web3forms.com/"]');
    var testingLocally = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    sendForms.forEach(function (form) {
        var next = form.querySelector('input[name="redirect"]');
        if (next && testingLocally) {
            next.value = location.origin + location.pathname.replace(/[^\/]*$/, '') + next.value.split('/').pop();
        }
        form.addEventListener('submit', function () {
            var button = form.querySelector('[type="submit"]');
            if (button && !button.disabled) {
                button.setAttribute('data-label', button.textContent);
                button.textContent = 'Sending\u2026';
                button.disabled = true;
                form.setAttribute('aria-busy', 'true');
            }
        });
    });
    // Coming back with the browser's Back button can show the page as it was
    // left, so put the buttons back to normal
    window.addEventListener('pageshow', function () {
        sendForms.forEach(function (form) {
            var button = form.querySelector('[type="submit"][data-label]');
            if (button) {
                button.textContent = button.getAttribute('data-label');
                button.removeAttribute('data-label');
                button.disabled = false;
            }
            form.removeAttribute('aria-busy');
        });
    });

    // Article search box (Data Security Articles): filters the list of
    // articles on the page as you type. Every word typed has to appear in an
    // article's title, date or summary for it to stay in the list.
    document.querySelectorAll('form.search-box').forEach(function (form) {
        var input = form.querySelector('input');
        var cards = document.querySelectorAll('.article-card');
        form.addEventListener('submit', function (e) {
            e.preventDefault();
        });
        if (!input || !cards.length) {
            return;
        }
        var list = cards[0].parentNode;
        var status = document.createElement('p');
        status.className = 'search-status';
        status.setAttribute('role', 'status');
        list.parentNode.insertBefore(status, list);

        var filter = function () {
            var typed = input.value.trim();
            var words = typed.toLowerCase().split(/\s+/).filter(Boolean);
            var shown = 0;
            cards.forEach(function (card) {
                var text = card.textContent.toLowerCase();
                var match = words.every(function (word) {
                    return text.indexOf(word) !== -1;
                });
                card.hidden = !match;
                if (match) {
                    shown += 1;
                }
            });
            if (!words.length) {
                status.textContent = '';
            } else if (shown) {
                status.textContent = shown + (shown === 1 ? ' article' : ' articles') + ' found for \u201c' + typed + '\u201d';
            } else {
                status.textContent = 'No articles found for \u201c' + typed + '\u201d. Try a different word.';
            }
        };

        input.addEventListener('input', filter);
        // Pressing Enter or the search button also brings the results into view
        form.addEventListener('submit', function () {
            filter();
            if (status.textContent) {
                var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                status.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
            }
        });
    });

    // Share buttons ("Share this:"): LinkedIn, Microsoft Teams, WhatsApp and
    // copy link. Each button has a data-share attribute and shares the address
    // of the page it's on. When a page is opened from a local copy rather than
    // the live site, its address on savingtech.co.uk is shared instead.
    var shareButtons = document.querySelectorAll('[data-share]');
    if (shareButtons.length) {
        var onLiveSite = /^https?:$/.test(location.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
        var pageFile = location.pathname.split('/').pop();
        var shareUrl = onLiveSite
            ? location.origin + location.pathname
            : 'https://savingtech.co.uk/' + (pageFile === 'index.html' ? '' : pageFile);
        var shareTitle = document.title;
        var shareLinks = {
            linkedin: 'https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(shareUrl),
            teams: 'https://teams.microsoft.com/share?href=' + encodeURIComponent(shareUrl) +
                '&msgText=' + encodeURIComponent(shareTitle),
            whatsapp: 'https://wa.me/?text=' + encodeURIComponent(shareTitle + ' ' + shareUrl)
        };

        var toast = null;
        var toastTimer = null;
        var showToast = function (text) {
            if (!toast) {
                toast = document.createElement('div');
                toast.className = 'share-toast';
                toast.setAttribute('role', 'status');
                toast.setAttribute('aria-live', 'polite');
                document.body.appendChild(toast);
            }
            toast.textContent = text;
            toast.classList.add('is-visible');
            clearTimeout(toastTimer);
            toastTimer = setTimeout(function () {
                toast.classList.remove('is-visible');
            }, 2500);
        };

        var copyText = function (text) {
            if (navigator.clipboard && window.isSecureContext) {
                return navigator.clipboard.writeText(text);
            }
            return new Promise(function (resolve, reject) {
                var field = document.createElement('textarea');
                field.value = text;
                field.setAttribute('readonly', '');
                field.style.position = 'fixed';
                field.style.opacity = '0';
                document.body.appendChild(field);
                field.select();
                var copied = false;
                try {
                    copied = document.execCommand('copy');
                } catch (err) {
                    copied = false;
                }
                document.body.removeChild(field);
                if (copied) {
                    resolve();
                } else {
                    reject();
                }
            });
        };

        shareButtons.forEach(function (button) {
            var kind = button.getAttribute('data-share');
            if (shareLinks[kind]) {
                button.href = shareLinks[kind];
                button.target = '_blank';
                button.rel = 'noopener';
            } else if (kind === 'copy') {
                button.addEventListener('click', function (e) {
                    e.preventDefault();
                    copyText(shareUrl).then(function () {
                        showToast('Link copied');
                    }, function () {
                        window.prompt('Copy this link:', shareUrl);
                    });
                });
            }
        });
    }
})();

/* Click a document or certificate example to see it full size */
(function () {
    var buttons = document.querySelectorAll('.doc-zoom');
    if (!buttons.length || typeof HTMLDialogElement === 'undefined') return;

    var dialog = document.createElement('dialog');
    dialog.className = 'doc-lightbox';
    dialog.setAttribute('aria-label', 'Enlarged document');
    dialog.innerHTML = '<button type="button" class="doc-lightbox-close" aria-label="Close">&times;</button>' +
        '<figure><img alt=""><figcaption></figcaption><span class="doc-lightbox-tip">Click the document to zoom in</span></figure>';
    document.body.appendChild(dialog);

    var img = dialog.querySelector('img');
    var caption = dialog.querySelector('figcaption');
    var tip = dialog.querySelector('.doc-lightbox-tip');

    // Click the document to zoom in, click again to fit it back on screen
    img.addEventListener('click', function () {
        var zoomed = dialog.classList.toggle('is-zoomed');
        tip.textContent = zoomed ? 'Click the document to zoom out' : 'Click the document to zoom in';
        if (!zoomed) dialog.scrollTop = 0;
    });

    buttons.forEach(function (button) {
        button.addEventListener('click', function () {
            img.src = button.getAttribute('data-zoom-src');
            img.alt = button.querySelector('img').alt;
            caption.textContent = button.getAttribute('data-zoom-caption');
            dialog.classList.remove('is-zoomed');
            tip.textContent = 'Click the document to zoom in';
            dialog.showModal();
            dialog.scrollTop = 0;
            document.body.classList.add('lightbox-open');
        });
    });

    dialog.querySelector('.doc-lightbox-close').addEventListener('click', function () {
        dialog.close();
    });

    // Clicking the dark area around the document closes it
    dialog.addEventListener('click', function (e) {
        if (e.target === dialog || e.target.tagName === 'FIGURE') dialog.close();
    });

    dialog.addEventListener('close', function () {
        document.body.classList.remove('lightbox-open');
        img.removeAttribute('src');
    });
})();

/* Fade content in as it scrolls into view.
   Only content below the first screen is animated, so the top of each page
   shows straight away. Skipped for people who turn off motion. */
(function () {
    var main = document.querySelector('main');
    if (!main || !('IntersectionObserver' in window)) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    var selector = 'h2, h3, p, ul, ol, figure, img, table, blockquote, details, ' +
        '[class*="-card"], .card, .faq-item, .doc-item, .cta-actions, .hero-actions, .btn-lime';
    var sections = main.querySelectorAll('section');
    var targets = [];

    sections.forEach(function (section, index) {
        // Leave the hero at the top of the page alone
        if (index === 0 || section.matches('.hero-section, .page-hero')) return;
        section.querySelectorAll(selector).forEach(function (el) {
            if (el.closest('form, .hero-section, .page-hero')) return;
            // Animate the outermost match only, so cards fade in as one piece
            var parent = el.parentElement.closest(selector);
            if (parent && section.contains(parent)) return;
            targets.push(el);
        });
    });

    var screenBottom = window.innerHeight;
    var delays = new Map();
    targets.forEach(function (el) {
        if (el.getBoundingClientRect().top < screenBottom) return; // already on screen
        // Items side by side in a grid or list come in one after another
        var count = delays.get(el.parentElement) || 0;
        delays.set(el.parentElement, count + 1);
        el.style.setProperty('--reveal-delay', Math.min(count * 90, 360) + 'ms');
        el.classList.add('reveal');
        if (el.matches('img, figure')) el.classList.add('reveal-zoom');
    });

    var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            var el = entry.target;
            el.classList.add('is-visible');
            observer.unobserve(el);
            // Once it has arrived, hand the element back to its normal styles
            // so hover effects on cards keep working
            setTimeout(function () {
                el.classList.remove('reveal', 'reveal-zoom', 'is-visible');
                el.style.removeProperty('--reveal-delay');
            }, 1300);
        });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });

    document.querySelectorAll('.reveal').forEach(function (el) { observer.observe(el); });
})();
