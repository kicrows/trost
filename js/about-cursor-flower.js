(function () {
    'use strict';

    if (!document.body.classList.contains('page-info')) return;

    const cursorTemplate = document.getElementById('trost-cursor');
    const flower = document.querySelector('.about-cursor-flower');
    const orbit = document.querySelector('.about-cursor-flower__orbit');
    const center = document.querySelector('.about-cursor-flower__center');
    if (!cursorTemplate || !flower || !orbit || !center) return;

    const makeSphere = (parent) => {
        const sphere = cursorTemplate.cloneNode(true);
        sphere.removeAttribute('id');
        sphere.removeAttribute('style');
        sphere.className = 'trost-cursor about-cursor-flower__sphere';
        sphere.classList.remove('trost-cursor--hidden', 'trost-cursor--hover');
        sphere.setAttribute('aria-hidden', 'true');
        parent.appendChild(sphere);
        return sphere;
    };

    const petals = Array.from({ length: 5 }, () => makeSphere(orbit));
    const centerSphere = makeSphere(center);
    const sphereWidth = petals[0].getBoundingClientRect().width;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const orbitRadius = () => Math.max(
        0,
        Math.min(flower.clientWidth, flower.clientHeight) * 0.5 - sphereWidth * 0.55
    );

    const placePetals = (rotation, opacityForPetal) => {
        const radius = orbitRadius();
        petals.forEach((sphere, index) => {
            const angle = rotation + index * (Math.PI * 2 / petals.length);
            sphere.style.opacity = opacityForPetal(index);
            sphere.style.transform = `translate3d(${Math.cos(angle) * radius}px, ${Math.sin(angle) * radius}px, 0) translate(-50%, -50%)`;
        });
    };

    centerSphere.style.opacity = '0';
    if (reducedMotion) {
        placePetals(0, () => 1);
        centerSphere.style.transform = 'translate(-50%, -50%)';
        centerSphere.style.opacity = '1';
        window.addEventListener('resize', () => placePetals(0, () => 1));
        return;
    }

    const stagger = 0.23;
    const revealDuration = 0.2;
    const formationEnd = stagger * (petals.length - 1) + revealDuration;
    const centerRevealDuration = 0.35;
    const centerRevealEnd = formationEnd + centerRevealDuration;
    const decelerationDuration = 2.2;
    const decelerationEnd = centerRevealEnd + decelerationDuration;
    const initialSpeed = 0.7;
    const formationSpeed = 4.4;
    const restingSpeed = 0.14;
    let rotation = 0;
    let startTime = null;
    let previousTime = null;
    let frameId = null;

    centerSphere.style.transform = 'translate(-50%, -50%)';

    const angularSpeed = (seconds) => {
        if (seconds < formationEnd) {
            return initialSpeed + (formationSpeed - initialSpeed) * (seconds / formationEnd);
        }
        if (seconds < centerRevealEnd) return formationSpeed;
        if (seconds < decelerationEnd) {
            const progress = (seconds - centerRevealEnd) / decelerationDuration;
            const smooth = progress * progress * (3 - 2 * progress);
            return formationSpeed + (restingSpeed - formationSpeed) * smooth;
        }
        return restingSpeed;
    };

    const tick = (timestamp) => {
        if (startTime === null) startTime = timestamp;
        const elapsed = (timestamp - startTime) / 1000;
        if (previousTime !== null) {
            const delta = Math.min((timestamp - previousTime) / 1000, 0.05);
            rotation += angularSpeed(elapsed - delta * 0.5) * delta;
        }
        previousTime = timestamp;

        placePetals(rotation, (index) => {
            const reveal = (elapsed - index * stagger) / revealDuration;
            return Math.max(0, Math.min(1, reveal));
        });
        const centerReveal = (elapsed - formationEnd) / centerRevealDuration;
        centerSphere.style.opacity = String(Math.max(0, Math.min(1, centerReveal)));

        frameId = window.requestAnimationFrame(tick);
    };

    frameId = window.requestAnimationFrame(tick);
    window.addEventListener('pagehide', () => {
        if (frameId !== null) window.cancelAnimationFrame(frameId);
    }, { once: true });
})();
