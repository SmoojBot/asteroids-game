const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Game State
let score = 0;
let lives = 3;
let gameRunning = false;
let animationId;

// Game Objects
const ship = {
    x: 0, y: 0, 
    angle: 0, 
    velocity: { x: 0, y: 0 },
    rotation: 0,
    thrusting: false,
    radius: 10,
    invulnerable: 0
};

let asteroids = [];
let bullets = [];
let particles = [];

// Constants
const ROTATION_SPEED = 0.08;
const THRUST = 0.05;
const FRICTION = 0.99;
const MAX_SPEED = 5;
const BULLET_SPEED = 7;
const BULLET_LIFETIME = 60;
const ASTEROID_SPEED = 1.5;

// Input Handling
const keys = {
    ArrowUp: false, ArrowLeft: false, ArrowRight: false, Space: false
};

window.addEventListener('keydown', (e) => {
    if (Object.keys(keys).includes(e.code)) keys[e.code] = true;
    if (e.code === 'Space' && gameRunning && !e.repeat) fireBullet();
});

window.addEventListener('keyup', (e) => {
    if (Object.keys(keys).includes(e.code)) keys[e.code] = false;
});

window.addEventListener('resize', resizeCanvas);

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
resizeCanvas();

function initShip() {
    ship.x = canvas.width / 2;
    ship.y = canvas.height / 2;
    ship.velocity = { x: 0, y: 0 };
    ship.angle = -Math.PI / 2;
    ship.invulnerable = 120; // 2 seconds at 60fps
}

function createAsteroid(x, y, size) {
    const angle = Math.random() * Math.PI * 2;
    const speed = ASTEROID_SPEED * (Math.random() * 0.5 + 0.8);
    const vertices = [];
    const numVertices = Math.floor(Math.random() * 5) + 7;
    for (let i = 0; i < numVertices; i++) {
        const theta = (i / numVertices) * Math.PI * 2;
        const radius = size * (0.8 + Math.random() * 0.4);
        vertices.push({
            x: Math.cos(theta) * radius,
            y: Math.sin(theta) * radius
        });
    }

    asteroids.push({
        x: x || (Math.random() < 0.5 ? 0 : canvas.width),
        y: y || Math.random() * canvas.height,
        velocity: {
            x: Math.cos(angle) * speed,
            y: Math.sin(angle) * speed
        },
        size: size,
        vertices: vertices,
        angle: 0,
        rotationSpeed: (Math.random() - 0.5) * 0.05
    });
}

function fireBullet() {
    bullets.push({
        x: ship.x + Math.cos(ship.angle) * ship.radius,
        y: ship.y + Math.sin(ship.angle) * ship.radius,
        velocity: {
            x: Math.cos(ship.angle) * BULLET_SPEED,
            y: Math.sin(ship.angle) * BULLET_SPEED
        },
        lifetime: BULLET_LIFETIME
    });
}

function createParticles(x, y, count = 5) {
    for (let i = 0; i < count; i++) {
        particles.push({
            x: x, y: y,
            velocity: {
                x: (Math.random() - 0.5) * 2,
                y: (Math.random() - 0.5) * 2
            },
            lifetime: 30 + Math.random() * 20
        });
    }
}

function checkCollision(obj1, obj2, r1, r2) {
    const dx = obj1.x - obj2.x;
    const dy = obj1.y - obj2.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    return distance < r1 + r2;
}

function update() {
    if (!gameRunning) return;

    // Ship Logic
    if (keys.ArrowLeft) ship.angle -= ROTATION_SPEED;
    if (keys.ArrowRight) ship.angle += ROTATION_SPEED;
    if (keys.ArrowUp) {
        ship.velocity.x += Math.cos(ship.angle) * THRUST;
        ship.velocity.y += Math.sin(ship.angle) * THRUST;
        createParticles(
            ship.x - Math.cos(ship.angle) * ship.radius,
            ship.y - Math.sin(ship.angle) * ship.radius,
            1
        );
    }

    ship.velocity.x *= FRICTION;
    ship.velocity.y *= FRICTION;
    ship.x += ship.velocity.x;
    ship.y += ship.velocity.y;

    // Wrap Ship
    if (ship.x < 0) ship.x = canvas.width;
    if (ship.x > canvas.width) ship.x = 0;
    if (ship.y < 0) ship.y = canvas.height;
    if (ship.y > canvas.height) ship.y = 0;

    if (ship.invulnerable > 0) ship.invulnerable--;

    // Bullets
    for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        b.x += b.velocity.x;
        b.y += b.velocity.y;
        b.lifetime--;

        if (b.x < 0) b.x = canvas.width;
        if (b.x > canvas.width) b.x = 0;
        if (b.y < 0) b.y = canvas.height;
        if (b.y > canvas.height) b.y = 0;

        if (b.lifetime <= 0) {
            bullets.splice(i, 1);
            continue;
        }

        // Bullet-Asteroid Collision
        for (let j = asteroids.length - 1; j >= 0; j--) {
            const a = asteroids[j];
            if (checkCollision(b, a, 2, a.size)) {
                score += Math.floor(100 / a.size * 10);
                createParticles(a.x, a.y, 10);
                bullets.splice(i, 1); // Remove bullet

                // Split asteroid
                if (a.size > 15) {
                    createAsteroid(a.x, a.y, a.size / 2);
                    createAsteroid(a.x, a.y, a.size / 2);
                }
                asteroids.splice(j, 1); // Remove asteroid
                break; // Break asteroid loop
            }
        }
    }

    // Asteroids
    // Spawn logic: keep steady count based on score/difficulty
    if (asteroids.length < 5 + Math.floor(score / 1000)) {
        if (Math.random() < 0.02) createAsteroid(0, 0, 30 + Math.random() * 20);
    }

    for (let i = asteroids.length - 1; i >= 0; i--) {
        const a = asteroids[i];
        a.x += a.velocity.x;
        a.y += a.velocity.y;
        a.angle += a.rotationSpeed;

        if (a.x < -a.size) a.x = canvas.width + a.size;
        if (a.x > canvas.width + a.size) a.x = -a.size;
        if (a.y < -a.size) a.y = canvas.height + a.size;
        if (a.y > canvas.height + a.size) a.y = -a.size;

        // Ship-Asteroid Collision
        if (ship.invulnerable <= 0 && checkCollision(ship, a, ship.radius, a.size * 0.8)) {
            lives--;
            createParticles(ship.x, ship.y, 20);
            initShip();
            if (lives <= 0) gameOver();
        }
    }

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.velocity.x;
        p.y += p.velocity.y;
        p.lifetime--;
        if (p.lifetime <= 0) particles.splice(i, 1);
    }

    // Update UI
    document.getElementById('score').innerText = `Score: ${score}`;
    document.getElementById('lives').innerText = `Lives: ${lives}`;
}

function draw() {
    ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw Ship
    if (gameRunning && (ship.invulnerable === 0 || Math.floor(Date.now() / 100) % 2 === 0)) {
        ctx.save();
        ctx.translate(ship.x, ship.y);
        ctx.rotate(ship.angle);
        ctx.beginPath();
        ctx.moveTo(10, 0);   // Nose
        ctx.lineTo(-7, 7);   // Back Left
        ctx.lineTo(-3, 0);   // Engine
        ctx.lineTo(-7, -7);  // Back Right
        ctx.closePath();
        ctx.strokeStyle = 'white';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
    }

    // Draw Bullets
    ctx.fillStyle = 'white';
    bullets.forEach(b => {
        ctx.beginPath();
        ctx.arc(b.x, b.y, 2, 0, Math.PI * 2);
        ctx.fill();
    });

    // Draw Asteroids
    ctx.strokeStyle = 'white';
    ctx.lineWidth = 1.5;
    asteroids.forEach(a => {
        ctx.save();
        ctx.translate(a.x, a.y);
        ctx.rotate(a.angle);
        ctx.beginPath();
        ctx.moveTo(a.vertices[0].x, a.vertices[0].y);
        for (let i = 1; i < a.vertices.length; i++) {
            ctx.lineTo(a.vertices[i].x, a.vertices[i].y);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
    });

    // Draw Particles
    ctx.fillStyle = '#aaa'; // Gray/Dust
    particles.forEach(p => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.random() * 1.5, 0, Math.PI * 2);
        ctx.fill();
    });

    if (gameRunning) requestAnimationFrame(() => {
        update();
        draw();
    });
}

function startGame() {
    score = 0;
    lives = 3;
    asteroids = [];
    bullets = [];
    particles = [];
    initShip();
    gameRunning = true;
    document.getElementById('gameOver').style.display = 'none';
    
    // Spawn initial asteroids
    for(let i=0; i<3; i++) createAsteroid(Math.random()*canvas.width, Math.random()*canvas.height, 40);

    draw();
}

function gameOver() {
    gameRunning = false;
    document.getElementById('finalScore').innerText = score;
    document.getElementById('gameOver').style.display = 'block';
}

// Start immediately
startGame();