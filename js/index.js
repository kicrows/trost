gsap.registerPlugin(ScrollTrigger);

// repeat first three items by cloning them and appending them to the .grid
const repeatItems = (parentEl, total = 0) => {
    const items = [...parentEl.children];
    for (let i = 0; i <= total-1; ++i) {
        var cln = items[i].cloneNode(true);
        parentEl.appendChild(cln);
    }
};

// Mobile detection (must run before any Lenis initialization)
const isSmallViewport = window.matchMedia('(max-width: 848px)').matches;
const isTouchDevice = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
const isMobileUA = /iPhone|iPad|Android|Mobile/i.test(navigator.userAgent);
const isMobile = (isSmallViewport && isTouchDevice) || isMobileUA;

// Mobile-only: set real visual viewport height into a CSS variable --mobile-vh
if (isMobile) {
    const updateMobileVh = () => {
        const h = (window.visualViewport && typeof window.visualViewport.height === 'number')
            ? window.visualViewport.height
            : window.innerHeight;
        document.documentElement.style.setProperty('--mobile-vh', `${Math.round(h)}px`);
    };
    updateMobileVh();
    if (window.visualViewport && typeof window.visualViewport.addEventListener === 'function') {
        window.visualViewport.addEventListener('resize', updateMobileVh);
    }
    window.addEventListener('resize', updateMobileVh);
}

let tickerBounceStarted = false;
function startTickerBounce() {
    if (tickerBounceStarted || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ticker = document.querySelector('.page-index .trost-ticker');
    const cursor = document.getElementById('trost-cursor');
    if (!ticker || !cursor) return;
    tickerBounceStarted = true;

    const sphere = cursor.cloneNode(true);
    sphere.removeAttribute('id');
    sphere.className = 'trost-cursor trost-ticker-bounce-cursor';
    sphere.classList.remove('trost-cursor--hidden', 'trost-cursor--hover');
    sphere.setAttribute('aria-hidden', 'true');
    ticker.appendChild(sphere);

    const sphereBounds = sphere.getBoundingClientRect();
    const sphereWidth = sphereBounds.width;
    const sphereHeight = sphereBounds.height;
    const firstArcDuration = 560;
    const root = document.documentElement;
    const hidePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    let restored = false;
    let frameId = null;

    if (hidePointer) root.classList.add('trost-ticker-bounce-active');

    const setPosition = (x, y) => {
        sphere.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
    };
    const restore = () => {
        if (restored) return;
        restored = true;
        window.removeEventListener('pagehide', onPageHide);
        if (frameId !== null) window.cancelAnimationFrame(frameId);
        root.classList.remove('trost-ticker-bounce-active');
        sphere.remove();
    };
    const onPageHide = () => restore();

    const getTickerPath = () => {
        const rect = ticker.getBoundingClientRect();
        const contactX = rect.width * 0.5;
        const contactY = -(rect.height + sphereHeight) * 0.5;
        const startX = -rect.left - sphereWidth * 0.5;
        const startY = window.innerHeight * 0.5 - rect.top - rect.height * 0.5;
        const dx = contactX - startX;
        const dy = contactY - startY;
        const firstChord = Math.hypot(dx, dy);
        const firstRadius = firstChord / Math.SQRT2;
        const firstCenterX = (startX + contactX) * 0.5 - dy / firstChord * firstChord * 0.5;
        const firstCenterY = (startY + contactY) * 0.5 + dx / firstChord * firstChord * 0.5;
        const firstStartAngle = Math.atan2(startY - firstCenterY, startX - firstCenterX);
        const rightEdgeDistance = window.innerWidth - rect.left - contactX + sphereWidth * 0.5;
        const secondRadius = Math.max(rightEdgeDistance * 0.5, firstRadius * 1.05);

        return {
            startX,
            startY,
            contactX,
            contactY,
            firstRadius,
            firstCenterX,
            firstCenterY,
            firstStartAngle,
            secondRadius,
            secondCenterX: contactX + secondRadius
        };
    };

    sphere.style.transition = 'none';
    const initialPath = getTickerPath();
    setPosition(initialPath.startX, initialPath.startY);
    window.addEventListener('pagehide', onPageHide, { once: true });

    const firstSweep = Math.PI * 0.5;
    const firstAcceleration = 0.85;
    const reboundEase = 0.45;
    const reboundRateScale = 1 - reboundEase * 0.5;
    const reboundDuration = Math.max(
        500,
        Math.PI * firstArcDuration
            / (reboundRateScale * 1.1 * firstSweep * (1 + firstAcceleration))
    );
    const totalDuration = firstArcDuration + reboundDuration;
    const startTime = performance.now();

    const step = (now) => {
        if (restored) return;
        const elapsed = Math.min(now - startTime, totalDuration);
        const path = getTickerPath();
        let x;
        let y;

        if (elapsed <= firstArcDuration) {
            const t = elapsed / firstArcDuration;
            const eased = (1 - firstAcceleration) * t + firstAcceleration * t * t;
            const angle = path.firstStartAngle + (Math.PI * 0.5) * eased;
            x = path.firstCenterX + path.firstRadius * Math.cos(angle);
            y = path.firstCenterY + path.firstRadius * Math.sin(angle);
        } else {
            const t = Math.min((elapsed - firstArcDuration) / reboundDuration, 1);
            const eased = (t + reboundEase * Math.sin(2 * Math.PI * t) / (4 * Math.PI * reboundRateScale));
            const angle = Math.PI + Math.PI * eased;
            x = path.secondCenterX + path.secondRadius * Math.cos(angle);
            y = path.contactY + path.secondRadius * Math.sin(angle);
        }

        setPosition(x, y);
        if (elapsed < totalDuration) {
            frameId = window.requestAnimationFrame(step);
        } else {
            restore();
        }
    };

    frameId = window.requestAnimationFrame(step);
}


let lenis = null;
if (!isMobile) {
    lenis = new Lenis({
        smooth: true,
        infinite: true
    });

    lenis.on('scroll', () => {
        ScrollTrigger.update();
    });
}

function raf(time) {
    lenis.raf(time);
    requestAnimationFrame(raf);
}

imagesLoaded( document.querySelectorAll('.grid__item'), { background: true }, () => {
    // Toggle preserveAspectRatio for desktop vs mobile to avoid desktop slicing
    // Keep desktop as 'meet' via markup; only force 'none' on small screens
    const logoSvg = document.querySelector('.grid__item-logo');
    const syncLogoPAR = () => {
        if (!logoSvg) return;
        const isDesktop = window.matchMedia('(min-width: 53em)').matches;
        if (isDesktop) {
            logoSvg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
        } else {
            logoSvg.setAttribute('preserveAspectRatio', 'none');
        }
    };
    syncLogoPAR();
    window.addEventListener('resize', syncLogoPAR);


    document.body.classList.remove('loading');
    startTickerBounce();

    // Mobile-only: disable homepage scrolling animations and endless behavior
    const isSmallViewport = window.matchMedia('(max-width: 848px)').matches;
    const isTouchDevice = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    const isMobileUA = /iPhone|iPad|Android|Mobile/i.test(navigator.userAgent);

    const isMobile = (isSmallViewport && isTouchDevice) || isMobileUA;
    if (isMobile) {
        // Do not run repeatItems(), do not start Lenis RAF, and do not create GSAP/ScrollTrigger timelines.
        // Grid and logo remain visually static on mobile.
        return;
    }

    repeatItems(document.querySelector('.grid'), 1);

    const items = [...document.querySelectorAll('.grid__item')];

    // first item
    const firtsItem = items[0];
    gsap.set(firtsItem, {transformOrigin: '50% 100%', opacity: 1})
    gsap.fromTo(firtsItem,
        { scaleY: 1 },
        {
        ease: 'none',
        scaleY: 0.0001,
        immediateRender: false,
        scrollTrigger: {
            trigger: firtsItem,
            start: 'center center',
            end: 'bottom top',
            scrub: true,
            fastScrollEnd: true,
            onUpdate: self => {
                const p = self.progress;
                const opacity = p > 0.9 ? 1 - (p - 0.9) / 0.1 : 1;
                gsap.set(firtsItem, { opacity });
            },
            onLeave: () => {
                // Don't reset scale - let it stay at current value
            },
            invalidateOnRefresh: true,
        }
    });

    // last item  
    const lastItem = items[2];
    gsap.set(lastItem, {transformOrigin: '50% 0%', scaleY: 0, opacity: 0})
    gsap.fromTo(lastItem,
        { scaleY: 0.0001 },
        {
        ease: 'none',
        scaleY: 1,
        immediateRender: false,
        scrollTrigger: {
            trigger: lastItem,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
            fastScrollEnd: true,
            onUpdate: self => {
                const p = self.progress;
                const opacity = p < 0.1 ? p / 0.1 : 1;
                gsap.set(lastItem, { opacity });
            },
            onLeaveBack: () => {
                // Don't reset scale - let it stay at current value
            },
            invalidateOnRefresh: true,
        }
    });
    
    // in between
    let ft;
    let st;
    const middleItem = items[1];
        
    ft = gsap.timeline({ defaults: { immediateRender: false } })
    .fromTo(middleItem, { scale: 0.0001 }, {
        ease: 'none',
        onStart: () => {
            if (st) st.kill()
        },
        scale: 1,
        scrollTrigger: {
            trigger: middleItem,
            start: 'top bottom',
            end: 'center center',
            scrub: true,
            onEnter: () => gsap.set(middleItem, {transformOrigin: '50% 0%'}),
            onEnterBack: () => gsap.set(middleItem, {transformOrigin: '50% 0%'}),
            onLeave: () => gsap.set(middleItem, {transformOrigin: '50% 100%'}),
            onLeaveBack: () => gsap.set(middleItem, {transformOrigin: '50% 100%'}),
            onUpdate: self => {
                const p = self.progress;
                const opacity = p < 0.1 ? p / 0.1 : 1;
                gsap.set(middleItem, { opacity });
            },
            invalidateOnRefresh: true,
        },
    });

    st = gsap.timeline({ defaults: { immediateRender: false } })
    .fromTo(middleItem, { scale: 1 }, {
        ease: 'none',
        onStart: () => {
            if (ft) ft.kill()
        },
        scale: 0.0001,
        scrollTrigger: {
            trigger: middleItem,
            start: 'center center',
            end: 'bottom top',
            scrub: true,
            onEnter: () => gsap.set(middleItem, {transformOrigin: '50% 100%'}),
            onEnterBack: () => gsap.set(middleItem, {transformOrigin: '50% 100%'}),
            onLeave: () => gsap.set(middleItem, {transformOrigin: '50% 0%'}),
            onLeaveBack: () => gsap.set(middleItem, {transformOrigin: '50% 0%'}),
            onUpdate: self => {
                const p = self.progress;
                const opacity = p > 0.9 ? 1 - (p - 0.9) / 0.1 : 1;
                gsap.set(middleItem, { opacity });
            },
            invalidateOnRefresh: true,
        },
    });
    
    requestAnimationFrame(raf);
    
    const refresh = () => {
        ScrollTrigger.clearScrollMemory();
        window.history.scrollRestoration = 'manual';
        ScrollTrigger.refresh(true);
    }

    refresh();
    window.addEventListener('resize', refresh);

});