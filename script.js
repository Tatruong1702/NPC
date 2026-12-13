/* =====================================
   CHRISTMAS 3D BOOK CARD - CONFIG
===================================== */

const DEFAULT_CONFIG = {
    recipient: "Huyền",
    sender: "Truong Ta",
    message: `Giáng Sinh sắp đến rồi, mong Huyền hãy gác lại những muộn phiền, khó khăn của năm cũ, để chỉ giữ lại những kỷ niệm thật đẹp trong mùa lễ này thôi nhé.

Chúc Huyền một mùa Giáng Sinh an lành, thật nhiều niềm vui và một năm mới rực rỡ hạnh phúc!`
};

const WISH_PRESETS = {
    friend: `Giáng Sinh này tớ chỉ mong mọi điều tốt đẹp sẽ đến với cậu, và tình bạn chúng ta sẽ luôn bền chặt.

Chúc cậu một mùa lễ an lành, thật nhiều niềm vui và một năm mới rực rỡ hạnh phúc!`,
    romantic: `Giáng Sinh này không cần điều ước nào lớn lao, chỉ mong được nhìn thấy nụ cười của bạn thật rạng rỡ mỗi ngày.

Chúc bạn một mùa Noel thật ngọt ngào, bình yên và luôn có mình đồng hành trong những mùa đông tiếp theo! ❤️`,
    family: `Kính chúc gia đình mình một mùa Giáng Sinh an lành, ấm áp bên nhau và tràn đầy tiếng cười.

Cảm ơn vì luôn là điểm tựa bình yên nhất. Chúc mọi người thật nhiều sức khỏe và hạnh phúc trong năm mới! 🎄`
};

const state = {
    recipient: DEFAULT_CONFIG.recipient,
    sender: DEFAULT_CONFIG.sender,
    message: DEFAULT_CONFIG.message,
    isOpen: false,
    turnedLeaves: 0,
    hasTypedThisOpen: false,
    typingTimer: null,
    fireworkInterval: null,
    musicPlaying: false,
    userToggledMusic: false
};

/* =====================================
   DOM ELEMENTS
===================================== */

const bookCard = document.getElementById("bookCard");
const closeButton = document.getElementById("closeButton");
const closeInlineBtn = document.getElementById("closeInlineBtn");
const musicButton = document.getElementById("musicButton");
const musicText = document.getElementById("musicText");
const fullscreenButton = document.getElementById("fullscreenButton");
const fullscreenText = document.getElementById("fullscreenText");
const rotateViewButton = document.getElementById("rotateViewButton");
const fireworkBtn = document.getElementById("fireworkBtn");
const bookLeaves = Array.from(document.querySelectorAll(".book-leaf"));

const customizerModal = document.getElementById("customizerModal");
const customizeBtn = document.getElementById("customizeBtn");
const closeCustomizerBtn = document.getElementById("closeCustomizerBtn");
const customizerForm = document.getElementById("customizerForm");
const inputRecipient = document.getElementById("inputRecipient");
const inputSender = document.getElementById("inputSender");
const inputMessage = document.getElementById("inputMessage");
const copyShareLinkBtn = document.getElementById("copyShareLinkBtn");
const copyFeedback = document.getElementById("copyFeedback");
const photoUploadInput = document.getElementById("photoUploadInput");
const photoUploadEmpty = document.getElementById("photoUploadEmpty");
const savedPhoto = document.getElementById("savedPhoto");

const REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* =====================================
   PERSONALIZATION & URL PARAMS
===================================== */

function loadFromURL() {
    const params = new URLSearchParams(window.location.search);
    const to = params.get("to");
    const from = params.get("from");
    const msg = params.get("msg");

    if (to && to.trim()) state.recipient = to.trim().slice(0, 50);
    if (from && from.trim()) state.sender = from.trim().slice(0, 50);
    if (msg && msg.trim()) state.message = msg.trim().slice(0, 500);
}

function syncCardTexts() {
    document.getElementById("coverRecipient").textContent = state.recipient;
    document.getElementById("recipientName").textContent = state.recipient;
    document.getElementById("senderName").textContent = state.sender;
    document.getElementById("finalSenderName").textContent = state.sender;
}

function openCustomizer() {
    inputRecipient.value = state.recipient;
    inputSender.value = state.sender;
    inputMessage.value = state.message;
    copyFeedback.textContent = "";
    customizerModal.classList.add("show");
    customizerModal.setAttribute("aria-hidden", "false");
}

function closeCustomizer() {
    customizerModal.classList.remove("show");
    customizerModal.setAttribute("aria-hidden", "true");
}

function buildShareUrl() {
    const url = new URL(window.location.href);
    url.searchParams.set("to", inputRecipient.value.trim() || DEFAULT_CONFIG.recipient);
    url.searchParams.set("from", inputSender.value.trim() || DEFAULT_CONFIG.sender);
    url.searchParams.set("msg", inputMessage.value.trim() || DEFAULT_CONFIG.message);
    return url.toString();
}

customizeBtn.addEventListener("click", openCustomizer);
closeCustomizerBtn.addEventListener("click", closeCustomizer);

customizerModal.addEventListener("click", (e) => {
    if (e.target === customizerModal) closeCustomizer();
});

document.querySelectorAll(".preset-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
        const key = chip.dataset.preset;
        if (WISH_PRESETS[key]) {
            inputMessage.value = WISH_PRESETS[key];
        }
    });
});

customizerForm.addEventListener("submit", (e) => {
    e.preventDefault();
    state.recipient = inputRecipient.value.trim() || DEFAULT_CONFIG.recipient;
    state.sender = inputSender.value.trim() || DEFAULT_CONFIG.sender;
    state.message = inputMessage.value.trim() || DEFAULT_CONFIG.message;
    syncCardTexts();
    closeCustomizer();
    if (!state.isOpen) {
        openBookCard();
    }
    state.hasTypedThisOpen = true;
    setTurnedLeaves(1);
    setTimeout(() => {
        if (state.isOpen) typeMessage(state.message);
    }, 450);
});

copyShareLinkBtn.addEventListener("click", async () => {
    const shareUrl = buildShareUrl();
    try {
        await navigator.clipboard.writeText(shareUrl);
        copyFeedback.textContent = "✓ Đã sao chép link thiệp cá nhân hóa!";
    } catch {
        window.history.replaceState({}, "", shareUrl);
        copyFeedback.textContent = "✓ Đã cập nhật link trên thanh địa chỉ!";
    }
});

loadFromURL();
syncCardTexts();

/* =====================================
   PERSONAL PHOTO STORAGE
===================================== */

const PHOTO_DB_NAME = "merry-keepsake";
const PHOTO_STORE = "photos";
const PHOTO_KEY = "current-photo";

function openPhotoDatabase() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(PHOTO_DB_NAME, 1);
        request.onupgradeneeded = () => {
            if (!request.result.objectStoreNames.contains(PHOTO_STORE)) {
                request.result.createObjectStore(PHOTO_STORE);
            }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

async function loadSavedPhoto() {
    try {
        const db = await openPhotoDatabase();
        const request = db.transaction(PHOTO_STORE, "readonly")
            .objectStore(PHOTO_STORE)
            .get(PHOTO_KEY);
        request.onsuccess = () => showSavedPhoto(request.result || null);
        request.onerror = () => showSavedPhoto(null);
    } catch {
        showSavedPhoto(null);
    }
}

async function saveSavedPhoto(dataUrl) {
    const db = await openPhotoDatabase();
    await new Promise((resolve, reject) => {
        const transaction = db.transaction(PHOTO_STORE, "readwrite");
        transaction.objectStore(PHOTO_STORE).put(dataUrl, PHOTO_KEY);
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
    });
}

async function removeSavedPhoto() {
    const db = await openPhotoDatabase();
    await new Promise((resolve, reject) => {
        const transaction = db.transaction(PHOTO_STORE, "readwrite");
        transaction.objectStore(PHOTO_STORE).delete(PHOTO_KEY);
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
    });
}

function showSavedPhoto(dataUrl) {
    if (dataUrl) {
        savedPhoto.src = dataUrl;
        savedPhoto.hidden = false;
        photoUploadEmpty.hidden = true;
        photoUploadInput.disabled = true;
    } else {
        savedPhoto.removeAttribute("src");
        savedPhoto.hidden = true;
        photoUploadEmpty.hidden = false;
        photoUploadInput.disabled = false;
    }
}

function compressImage(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(reader.error);
        reader.onload = () => {
            const image = new Image();
            image.onerror = () => reject(new Error("Không thể đọc ảnh."));
            image.onload = () => {
                const maxSize = 1600;
                const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
                const canvas = document.createElement("canvas");
                canvas.width = Math.round(image.width * scale);
                canvas.height = Math.round(image.height * scale);
                canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
                resolve(canvas.toDataURL("image/jpeg", 0.86));
            };
            image.src = reader.result;
        };
        reader.readAsDataURL(file);
    });
}

photoUploadInput.addEventListener("change", async () => {
    const file = photoUploadInput.files[0];
    if (!file) return;

    try {
        const dataUrl = await compressImage(file);
        await saveSavedPhoto(dataUrl);
        showSavedPhoto(dataUrl);
    } catch {
        photoUploadEmpty.querySelector(".photo-caption").textContent =
            "Không thể tải ảnh này. Vui lòng chọn ảnh JPG, PNG hoặc WEBP.";
    } finally {
        photoUploadInput.value = "";
    }
});

loadSavedPhoto();

/* =====================================
   3D BOOK CARD OPEN / CLOSE & TYPING
===================================== */

function stopTyping() {
    if (state.typingTimer) {
        clearTimeout(state.typingTimer);
        state.typingTimer = null;
    }
}

function typeMessage(text) {
    stopTyping();
    const element = document.getElementById("messageText");

    if (REDUCED_MOTION) {
        element.textContent = text;
        return;
    }

    element.textContent = "";
    let index = 0;

    function step() {
        if (index < text.length) {
            element.textContent += text[index];
            index++;
            const char = text[index - 1];
            const delay = char === "\n" ? 80 : char === "." || char === "!" ? 50 : 22;
            state.typingTimer = setTimeout(step, delay);
        } else {
            state.typingTimer = null;
        }
    }

    step();
}

function startOpenFireworks() {
    if (REDUCED_MOTION) return;

    launchFireworkSalvo(3);
    if (state.fireworkInterval) clearInterval(state.fireworkInterval);
    state.fireworkInterval = setInterval(() => {
        if (state.isOpen) launchFireworkSalvo(3);
    }, 2200);
}

function stopOpenFireworks() {
    if (state.fireworkInterval) {
        clearInterval(state.fireworkInterval);
        state.fireworkInterval = null;
    }
}

function openBookCard() {
    if (state.isOpen) return;
    state.isOpen = true;
    state.turnedLeaves = 0;
    state.hasTypedThisOpen = false;
    document.getElementById("messageText").textContent = state.message;

    if (!state.musicPlaying && !state.userToggledMusic) {
        startMusic();
    }

    bookCard.classList.add("open");
    closeButton.hidden = false;
    startOpenFireworks();
}

function closeBookCard() {
    if (!state.isOpen) return;
    state.isOpen = false;
    state.turnedLeaves = 0;
    state.hasTypedThisOpen = false;
    bookLeaves.forEach((leaf) => leaf.classList.remove("page-turned"));
    stopTyping();
    stopOpenFireworks();
    bookCard.classList.remove("open");
    closeButton.hidden = true;
}

bookCard.addEventListener("click", (e) => {
    if (e.target.closest("button")) return;
    if (!state.isOpen) openBookCard();
});

bookCard.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && !state.isOpen) {
        e.preventDefault();
        openBookCard();
    }
});

function setTurnedLeaves(targetCount) {
    if (!state.isOpen) return;
    const clamped = Math.max(0, Math.min(bookLeaves.length, targetCount));
    state.turnedLeaves = clamped;

    bookLeaves.forEach((leaf, idx) => {
        leaf.classList.toggle("page-turned", idx < clamped);
    });

    if (clamped === 1 && !state.hasTypedThisOpen) {
        state.hasTypedThisOpen = true;
        setTimeout(() => {
            if (state.isOpen && state.turnedLeaves === 1) {
                typeMessage(state.message);
            }
        }, 380);
    }
}

bookLeaves.forEach((leaf) => {
    const leafNum = parseInt(leaf.dataset.leaf, 10);

    leaf.querySelectorAll("[data-turn]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
            e.stopPropagation();
            if (!state.isOpen) return;
            const dir = btn.dataset.turn;
            if (dir === "next" && state.turnedLeaves === leafNum - 1) {
                setTurnedLeaves(leafNum);
            } else if (dir === "prev" && state.turnedLeaves === leafNum) {
                setTurnedLeaves(leafNum - 1);
            }
        });
    });

    leaf.addEventListener("click", (e) => {
        if (e.target.closest("button") || !state.isOpen) return;
        if (state.turnedLeaves === leafNum - 1) {
            setTurnedLeaves(leafNum);
        } else if (state.turnedLeaves === leafNum) {
            setTurnedLeaves(leafNum - 1);
        }
    });
});

closeButton.addEventListener("click", closeBookCard);
closeInlineBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    closeBookCard();
});

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
        if (customizerModal.classList.contains("show")) closeCustomizer();
        else if (state.isOpen) closeBookCard();
    }
});

/* =====================================
   PARALLAX SCENE & 3D CARD TILT
===================================== */

const parallaxLayers = document.querySelectorAll("[data-depth]");

if (!REDUCED_MOTION) {
    window.addEventListener("pointermove", (e) => {
        const nx = e.clientX / window.innerWidth - 0.5;
        const ny = e.clientY / window.innerHeight - 0.5;

        parallaxLayers.forEach((layer) => {
            const depth = parseFloat(layer.dataset.depth) || 0.03;
            const tx = (-nx * depth * 320).toFixed(1);
            const ty = (-ny * depth * 240).toFixed(1);
            layer.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
        });

        if (!state.isOpen) {
            bookCard.style.setProperty("--rx", `${(-ny * 10).toFixed(2)}deg`);
            bookCard.style.setProperty("--ry", `${(nx * 14).toFixed(2)}deg`);
        }
    });
}

/* =====================================
   GLOWING STARS IN BACKGROUND
===================================== */

const starsContainer = document.getElementById("stars");
const starSymbols = ["✦", "★", "·", "•"];

for (let i = 0; i < 42; i++) {
    const star = document.createElement("span");
    star.className = "glow-star";
    star.textContent = starSymbols[i % starSymbols.length];
    star.style.left = `${(Math.random() * 94 + 3).toFixed(1)}%`;
    star.style.top = `${(Math.random() * 78 + 4).toFixed(1)}%`;
    star.style.fontSize = i % 4 === 1 ? `${(Math.random() * 14 + 14).toFixed(0)}px` : `${(Math.random() * 10 + 8).toFixed(0)}px`;
    star.style.animationDelay = `${(Math.random() * 3).toFixed(2)}s`;
    star.style.setProperty("--dur", `${(Math.random() * 2.5 + 1.8).toFixed(2)}s`);
    starsContainer.appendChild(star);
}

/* =====================================
   SNOWFALL (SOFT DOTS + CRISP ❄ FLAKES)
===================================== */

const snowCanvas = document.getElementById("snowCanvas");
const snowCtx = snowCanvas.getContext("2d");
let snowflakes = [];

function createSnow() {
    snowflakes = [];
    const count = Math.min(130, Math.floor(window.innerWidth / 8));
    for (let i = 0; i < count; i++) {
        const isCrystal = i % 5 === 0;
        const depth = Math.random() * 0.75 + 0.25;
        snowflakes.push({
            x: Math.random() * snowCanvas.width,
            y: Math.random() * snowCanvas.height,
            isCrystal,
            size: isCrystal ? depth * 12 + 8 : depth * 3 + 1,
            speed: depth * 1.35 + 0.4,
            sway: Math.random() * 0.55 + 0.15,
            phase: Math.random() * Math.PI * 2,
            opacity: depth * 0.65 + 0.25
        });
    }
}

function drawSnowCrystal(x, y, size, opacity) {
    const radius = Math.max(2, size * 0.62);
    snowCtx.save();
    snowCtx.translate(x, y);
    snowCtx.rotate(Math.PI / 6);
    snowCtx.strokeStyle = `rgba(222, 243, 255, ${opacity.toFixed(2)})`;
    snowCtx.lineWidth = Math.max(1, size * 0.12);
    snowCtx.lineCap = "round";

    for (let arm = 0; arm < 6; arm++) {
        snowCtx.rotate(Math.PI / 3);
        snowCtx.beginPath();
        snowCtx.moveTo(0, 0);
        snowCtx.lineTo(0, -radius);
        snowCtx.moveTo(0, -radius * 0.62);
        snowCtx.lineTo(-radius * 0.22, -radius * 0.82);
        snowCtx.moveTo(0, -radius * 0.62);
        snowCtx.lineTo(radius * 0.22, -radius * 0.82);
        snowCtx.stroke();
    }

    snowCtx.restore();
}

function animateSnow() {
    snowCtx.clearRect(0, 0, snowCanvas.width, snowCanvas.height);

    for (const s of snowflakes) {
        if (s.isCrystal) {
            drawSnowCrystal(s.x, s.y, s.size, s.opacity);
        } else {
            snowCtx.fillStyle = `rgba(255, 255, 255, ${s.opacity.toFixed(2)})`;
            snowCtx.beginPath();
            snowCtx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
            snowCtx.fill();
        }

        s.y += s.speed;
        s.phase += 0.015;
        s.x += Math.sin(s.phase) * s.sway;

        if (s.y > snowCanvas.height + 16) {
            s.y = -12;
            s.x = Math.random() * snowCanvas.width;
        }
        if (s.x > snowCanvas.width + 16) s.x = -12;
        if (s.x < -16) s.x = snowCanvas.width + 12;
    }

    if (!REDUCED_MOTION) {
        requestAnimationFrame(animateSnow);
    }
}

/* =====================================
   FIREWORKS ENGINE
===================================== */

const fireworkCanvas = document.getElementById("fireworkCanvas");
const fwCtx = fireworkCanvas.getContext("2d");

let rockets = [];
let sparks = [];

const FW_PALETTES = [
    ["#ffe28a", "#ffb74d", "#fff6d6"],
    ["#ff5c7a", "#ff94a8", "#ffd4de"],
    ["#6bf2c6", "#3ec9a7", "#d9fff3"],
    ["#7ec4ff", "#a9dbff", "#ffffff"]
];

function spawnRocket(targetX, targetY) {
    const startX = targetX + (Math.random() - 0.5) * 90;
    const startY = fireworkCanvas.height + 10;
    const palette = FW_PALETTES[Math.floor(Math.random() * FW_PALETTES.length)];
    const durationFrames = 34 + Math.floor(Math.random() * 14);

    rockets.push({
        x: startX,
        y: startY,
        vx: (targetX - startX) / durationFrames,
        vy: (targetY - startY) / durationFrames,
        framesLeft: durationFrames,
        palette,
        trail: []
    });
}

function explodeFirework(x, y, palette) {
    const count = 68;
    for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
        const speed = Math.random() * 5 + 1.4;
        const color = palette[Math.floor(Math.random() * palette.length)];

        sparks.push({
            x,
            y,
            px: x,
            py: y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            alpha: 1,
            decay: Math.random() * 0.015 + 0.011,
            color,
            width: Math.random() * 2 + 1.1,
            strobe: Math.random() > 0.55
        });
    }
}

function launchFireworkSalvo(count = 3) {
    for (let i = 0; i < count; i++) {
        setTimeout(() => {
            const tx = fireworkCanvas.width * (0.16 + Math.random() * 0.68);
            const ty = fireworkCanvas.height * (0.14 + Math.random() * 0.36);
            spawnRocket(tx, ty);
        }, i * 190);
    }
}

function animateFireworks() {
    fwCtx.globalCompositeOperation = "destination-out";
    fwCtx.fillStyle = "rgba(0, 0, 0, 0.22)";
    fwCtx.fillRect(0, 0, fireworkCanvas.width, fireworkCanvas.height);
    fwCtx.globalCompositeOperation = "lighter";

    for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 7) r.trail.shift();

        r.x += r.vx;
        r.y += r.vy;
        r.framesLeft--;

        if (r.trail.length > 1) {
            fwCtx.beginPath();
            fwCtx.moveTo(r.trail[0].x, r.trail[0].y);
            for (const pt of r.trail) fwCtx.lineTo(pt.x, pt.y);
            fwCtx.strokeStyle = r.palette[0];
            fwCtx.lineWidth = 2.2;
            fwCtx.stroke();
        }

        if (r.framesLeft <= 0) {
            explodeFirework(r.x, r.y, r.palette);
            rockets.splice(i, 1);
        }
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.px = p.x;
        p.py = p.y;
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.048;
        p.vx *= 0.985;
        p.alpha -= p.decay;

        if (p.alpha <= 0) {
            sparks.splice(i, 1);
            continue;
        }

        const flicker = p.strobe && Math.random() > 0.65 ? 0.35 : 1;
        fwCtx.globalAlpha = Math.max(0, p.alpha * flicker);
        fwCtx.beginPath();
        fwCtx.moveTo(p.px, p.py);
        fwCtx.lineTo(p.x, p.y);
        fwCtx.strokeStyle = p.color;
        fwCtx.lineWidth = p.width;
        fwCtx.stroke();
    }

    fwCtx.globalAlpha = 1;
    fwCtx.globalCompositeOperation = "source-over";

    if (!REDUCED_MOTION) {
        requestAnimationFrame(animateFireworks);
    }
}

fireworkBtn.addEventListener("click", () => launchFireworkSalvo(4));

document.addEventListener("click", (e) => {
    if (
        e.target.closest("button") ||
        e.target.closest(".book-card") ||
        e.target.closest(".customizer-panel")
    ) {
        return;
    }
    spawnRocket(e.clientX, Math.min(e.clientY, window.innerHeight * 0.65));
});

/* =====================================
   POLYPHONIC WEB AUDIO CHRISTMAS MUSIC
===================================== */

let audioCtx = null;
let musicTimer = null;
let stepIndex = 0;

const CHRISTMAS_SCORE = [
    [659.25, 261.63, 300], [659.25, 0, 300], [659.25, 261.63, 600],
    [659.25, 261.63, 300], [659.25, 0, 300], [659.25, 261.63, 600],
    [659.25, 261.63, 300], [783.99, 0, 300], [523.25, 261.63, 450], [587.33, 0, 150], [659.25, 261.63, 950],

    [698.46, 174.61, 300], [698.46, 0, 300], [698.46, 174.61, 450], [698.46, 0, 150],
    [698.46, 261.63, 300], [659.25, 0, 300], [659.25, 261.63, 300], [659.25, 0, 300],
    [659.25, 196.00, 300], [587.33, 0, 300], [587.33, 196.00, 300], [659.25, 0, 300],
    [587.33, 196.00, 600], [783.99, 196.00, 600],

    [659.25, 261.63, 300], [659.25, 0, 300], [659.25, 261.63, 600],
    [659.25, 261.63, 300], [659.25, 0, 300], [659.25, 261.63, 600],
    [659.25, 261.63, 300], [783.99, 0, 300], [523.25, 261.63, 450], [587.33, 0, 150], [659.25, 261.63, 950],

    [698.46, 174.61, 300], [698.46, 0, 300], [698.46, 174.61, 450], [698.46, 0, 150],
    [698.46, 261.63, 300], [659.25, 0, 300], [659.25, 261.63, 300], [659.25, 0, 300],
    [783.99, 196.00, 300], [783.99, 0, 300], [698.46, 196.00, 300], [587.33, 0, 300],
    [523.25, 261.63, 1100]
];

function playChimeVoice(freq, durationSec, volume, type) {
    if (!audioCtx || freq <= 0) return;

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.03);
}

function scheduleNextNote() {
    if (!state.musicPlaying) return;

    const [melody, bass, durationMs] = CHRISTMAS_SCORE[stepIndex];
    const durSec = Math.max(0.28, durationMs / 1000);

    playChimeVoice(melody, durSec * 1.15, 0.065, "triangle");
    playChimeVoice(melody * 2, durSec * 0.75, 0.018, "sine");
    if (bass > 0) {
        playChimeVoice(bass, durSec * 1.4, 0.04, "sine");
    }

    stepIndex = (stepIndex + 1) % CHRISTMAS_SCORE.length;
    musicTimer = setTimeout(scheduleNextNote, durationMs);
}

async function ensureAudioContext() {
    if (!audioCtx) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return false;
        audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === "suspended") {
        await audioCtx.resume();
    }
    return true;
}

async function startMusic() {
    const ok = await ensureAudioContext();
    if (!ok || state.musicPlaying) return;

    state.musicPlaying = true;
    musicButton.classList.add("playing", "active");
    musicButton.setAttribute("aria-pressed", "true");
    musicText.textContent = "Tắt nhạc";
    scheduleNextNote();
}

function stopMusic() {
    state.musicPlaying = false;
    clearTimeout(musicTimer);
    musicTimer = null;
    musicButton.classList.remove("playing", "active");
    musicButton.setAttribute("aria-pressed", "false");
    musicText.textContent = "Bật nhạc";
}

musicButton.addEventListener("click", async () => {
    state.userToggledMusic = true;
    if (state.musicPlaying) stopMusic();
    else await startMusic();
});

function isFullscreen() {
    return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
}

function updateFullscreenButton() {
    const active = isFullscreen() || document.body.classList.contains("fullscreen-fallback");
    fullscreenButton.setAttribute("aria-pressed", String(active));
    fullscreenText.textContent = active ? "" : "Toàn màn hình";
}

async function enterFullscreen() {
    const root = document.documentElement;
    const requestFullscreen = root.requestFullscreen || root.webkitRequestFullscreen;

    if (!requestFullscreen) {
        document.body.classList.add("fullscreen-fallback");
        if (window.matchMedia("(max-width: 768px) and (orientation: portrait)").matches) {
            document.body.classList.add("landscape-fallback");
            resizeAllCanvases();
        }
        updateFullscreenButton();
        return;
    }

    await requestFullscreen.call(root);
    if (screen.orientation && typeof screen.orientation.lock === "function") {
        try {
            await screen.orientation.lock("landscape");
        } catch {
            if (window.matchMedia("(max-width: 768px) and (orientation: portrait)").matches) {
                document.body.classList.add("landscape-fallback");
                resizeAllCanvases();
            }
        }
    } else if (window.matchMedia("(max-width: 768px) and (orientation: portrait)").matches) {
        document.body.classList.add("landscape-fallback");
        resizeAllCanvases();
    }
}

async function exitFullscreen() {
    const exit = document.exitFullscreen || document.webkitExitFullscreen;
    if (isFullscreen() && exit) await exit.call(document);
    document.body.classList.remove("fullscreen-fallback", "landscape-fallback");
    resizeAllCanvases();
    updateFullscreenButton();
}

fullscreenButton.addEventListener("click", async () => {
    try {
        if (isFullscreen() || document.body.classList.contains("fullscreen-fallback")) {
            await exitFullscreen();
        } else {
            await enterFullscreen();
        }
    } catch (error) {
        document.body.classList.add("fullscreen-fallback");
        if (window.matchMedia("(max-width: 768px) and (orientation: portrait)").matches) {
            document.body.classList.add("landscape-fallback");
            resizeAllCanvases();
        }
        updateFullscreenButton();
        console.warn("Không thể mở chế độ toàn màn hình của trình duyệt.", error);
    }
});

rotateViewButton.addEventListener("click", () => {
    document.body.classList.toggle("landscape-fallback");
    resizeAllCanvases();
});

function handleViewportChange() {
    if (window.matchMedia("(orientation: landscape)").matches) {
        document.body.classList.remove("landscape-fallback");
    }
    if (!isFullscreen() && document.body.classList.contains("fullscreen-fallback")) {
        document.body.classList.remove("fullscreen-fallback", "landscape-fallback");
    }
    resizeAllCanvases();
    updateFullscreenButton();
}

document.addEventListener("fullscreenchange", handleViewportChange);
document.addEventListener("webkitfullscreenchange", handleViewportChange);
window.addEventListener("orientationchange", handleViewportChange);
window.addEventListener("resize", handleViewportChange);

/* =====================================
   RESIZE & INITIALIZATION
===================================== */

function resizeAllCanvases() {
    const useLandscapeFallback = document.body.classList.contains("landscape-fallback")
        && window.matchMedia("(orientation: portrait)").matches;
    const w = useLandscapeFallback ? window.innerHeight : window.innerWidth;
    const h = useLandscapeFallback ? window.innerWidth : window.innerHeight;

    snowCanvas.width = w;
    snowCanvas.height = h;
    fireworkCanvas.width = w;
    fireworkCanvas.height = h;

    createSnow();
}

resizeAllCanvases();
animateSnow();
animateFireworks();
