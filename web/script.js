gsap.registerPlugin(ScrollTrigger);

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let lenis;

if (!prefersReducedMotion) {
    lenis = new Lenis({
        duration: 1.15,
        smoothWheel: true,
        smoothTouch: false,
    });

    lenis.on("scroll", ScrollTrigger.update);

    const raf = (time) => {
        lenis.raf(time);
        requestAnimationFrame(raf);
    };

    requestAnimationFrame(raf);
}

function initHero() {
    const heroTimeline = gsap.timeline({
        defaults: {
            duration: 1,
            ease: "power3.out",
        },
    });

    heroTimeline
        .from(".hero-copy .eyebrow", { autoAlpha: 0, y: 20 })
        .from(".hero-title", { autoAlpha: 0, y: 40, scale: 0.97 }, "-=0.65")
        .from(".hero-subtitle", { autoAlpha: 0, y: 26 }, "-=0.55")
        .from(".hero-actions .button", { autoAlpha: 0, y: 24, stagger: 0.1 }, "-=0.45")
        .from(".hero-callout", { autoAlpha: 0, scale: 0.92, stagger: 0.08 }, "-=0.5")
        .from(".hero-frame", { autoAlpha: 0, scale: 0.88, rotate: -5 }, "-=1.05");

    gsap.to(".hero-frame", {
        yPercent: 8,
        rotate: 4,
        ease: "none",
        scrollTrigger: {
            trigger: ".hero",
            start: "top top",
            end: "bottom top",
            scrub: true,
        },
    });

    gsap.to(".hero-backdrop", {
        yPercent: 18,
        scale: 1.08,
        ease: "none",
        scrollTrigger: {
            trigger: ".hero",
            start: "top top",
            end: "bottom top",
            scrub: true,
        },
    });
}

function initReveals() {
    gsap.utils.toArray("[data-reveal]").forEach((element) => {
        gsap.to(element, {
            opacity: 1,
            y: 0,
            duration: 1.15,
            ease: "power3.out",
            scrollTrigger: {
                trigger: element,
                start: "top 82%",
                once: true,
            },
        });
    });
}

function initIntro() {
    gsap.from(".intro-spec", {
        autoAlpha: 0,
        y: 54,
        duration: 1.1,
        ease: "power3.out",
        stagger: 0.12,
        scrollTrigger: {
            trigger: ".intro-specs",
            start: "top 82%",
            once: true,
        },
    });
}

function initAssembly() {
    const section = document.querySelector(".assembly");

    if (!section) {
        return;
    }

    const stage = section.querySelector(".assembly-stage-shell");
    const layers = Array.from(section.querySelectorAll(".assembly-layer"));
    const labels = section.querySelectorAll(".assembly-label");
    const steps = Array.from(section.querySelectorAll(".assembly-step"));
    const meterFill = section.querySelector(".assembly-meter-fill");
    const scrubVideos = Array.from(section.querySelectorAll("[data-scrub-video]"));

    const waitForMetadata = (video) =>
        new Promise((resolve) => {
            if (video.readyState >= 1 && Number.isFinite(video.duration) && video.duration > 0) {
                resolve(video);
                return;
            }

            const finish = () => resolve(video);
            video.addEventListener("loadedmetadata", finish, { once: true });
            video.addEventListener("error", finish, { once: true });
            video.load();
            window.setTimeout(finish, 2500);
        });

    const setStepState = (progress) => {
        const stepIndex = progress < 0.34 ? 0 : progress < 0.72 ? 1 : 2;
        steps.forEach((step, index) => {
            step.classList.toggle("is-active", index <= stepIndex);
        });
    };

    Promise.all(scrubVideos.map(waitForMetadata)).then(() => {
        const duration = Math.min(
            ...scrubVideos.map((video) =>
                Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 8
            )
        );

        const applyProgress = (progress) => {
            const clamped = gsap.utils.clamp(0.001, 0.995, progress);
            const currentTime = clamped * duration;

            scrubVideos.forEach((video) => {
                if (Math.abs(video.currentTime - currentTime) > 0.05) {
                    try {
                        video.currentTime = currentTime;
                    } catch (error) {
                        // Ignore browsers that temporarily reject currentTime updates.
                    }
                }
            });

            if (meterFill) {
                meterFill.style.transform = `scaleX(${clamped})`;
            }

            stage.style.setProperty("--assembly-progress", clamped.toFixed(3));
            setStepState(clamped);
        };

        applyProgress(0.02);

        ScrollTrigger.create({
            trigger: section,
            start: "top top",
            end: "bottom bottom",
            scrub: 1.1,
            onUpdate: (self) => applyProgress(self.progress),
        });
    });

    const timeline = gsap.timeline({
        scrollTrigger: {
            trigger: section,
            start: "top top",
            end: "bottom bottom",
            scrub: 1.05,
        },
    });

    timeline.fromTo(
        stage,
        {
            scale: 0.8,
            rotateX: 16,
            rotateY: -12,
            transformOrigin: "50% 50%",
        },
        {
            scale: 1,
            rotateX: 0,
            rotateY: 0,
            ease: "none",
        },
        0
    );

    layers.forEach((layer, index) => {
        timeline.fromTo(
            layer,
            {
                xPercent: Number(layer.dataset.x) || 0,
                yPercent: Number(layer.dataset.y) || 0,
                rotate: Number(layer.dataset.rotate) || 0,
                autoAlpha: 0.24,
                filter: "blur(12px)",
            },
            {
                xPercent: 0,
                yPercent: 0,
                rotate: 0,
                autoAlpha: 1,
                filter: "blur(0px)",
                ease: "none",
            },
            index * 0.06
        );
    });

    timeline.fromTo(
        ".assembly-glow",
        {
            opacity: 0.18,
            scale: 0.7,
        },
        {
            opacity: 0.52,
            scale: 1.24,
            ease: "none",
        },
        0.08
    );

    timeline.fromTo(
        labels,
        {
            autoAlpha: 0,
            y: 28,
        },
        {
            autoAlpha: 1,
            y: 0,
            stagger: 0.05,
            ease: "none",
        },
        0.18
    );
}

function initMaterials() {
    gsap.from(".material-card", {
        autoAlpha: 0,
        y: 68,
        rotateX: 10,
        duration: 1.05,
        ease: "power3.out",
        stagger: 0.12,
        scrollTrigger: {
            trigger: ".materials-rail",
            start: "top 80%",
            once: true,
        },
    });
}

function initMotion() {
    const motionVideo = document.querySelector(".motion-video");

    gsap.fromTo(
        ".motion-frame",
        {
            autoAlpha: 0.4,
            y: 70,
            clipPath: "inset(10% 8% 10% 8% round 38px)",
        },
        {
            autoAlpha: 1,
            y: 0,
            clipPath: "inset(0% 0% 0% 0% round 38px)",
            duration: 1.25,
            ease: "power3.out",
            scrollTrigger: {
                trigger: ".motion",
                start: "top 78%",
                once: true,
            },
        }
    );

    gsap.to(".motion-video", {
        scale: 1.08,
        ease: "none",
        scrollTrigger: {
            trigger: ".motion",
            start: "top bottom",
            end: "bottom top",
            scrub: true,
        },
    });

    if (motionVideo) {
        ScrollTrigger.create({
            trigger: ".motion",
            start: "top 85%",
            end: "bottom 15%",
            onEnter: () => motionVideo.play(),
            onEnterBack: () => motionVideo.play(),
            onLeave: () => motionVideo.pause(),
            onLeaveBack: () => motionVideo.pause(),
        });
    }
}

function initCTA() {
    gsap.from(".cta-panel", {
        autoAlpha: 0,
        y: 80,
        scale: 0.98,
        duration: 1.2,
        ease: "power3.out",
        scrollTrigger: {
            trigger: ".cta-panel",
            start: "top 82%",
            once: true,
        },
    });
}

function initPage() {
    initHero();
    initReveals();
    initIntro();
    initAssembly();
    initMaterials();
    initMotion();
    initCTA();
    ScrollTrigger.refresh();
}

document.addEventListener("DOMContentLoaded", initPage);

let resizeTimer;
window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
        ScrollTrigger.refresh();
    }, 180);
});
