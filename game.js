// Game canvas setup
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Load Titania sprite image
const titaniaSprite = new Image();
titaniaSprite.src = 'MoonlitNightWatcher-removebg-preview.png';

// Game state
const game = {
    // Camera for infinite scrolling
    camera: {
        x: 0  // World position
    },

    // Titania character (stays in center of screen)
    titania: {
        x: 300,  // Fixed position on screen
        worldX: 0,  // Position in the world
        y: 240,
        width: 80,
        height: 120,
        speed: 3,
        health: 100,
        sleep: 100,
        color: '#4A90E2',
        spriteLoaded: false,
        walkCycle: 0,  // For walking animation
        equippedWeapon: null,  // Currently equipped weapon
        attacking: false,
        attackCooldown: 0,
        jumping: false,
        jumpVelocity: 0,
        groundY: 240  // Normal ground position
    },

    // Bed object
    bed: {
        worldX: 600,  // Position in the world
        y: 310,
        width: 80,
        height: 50,
        color: '#8B4513'
    },

    // Treasure chests
    chests: [
        { worldX: 1000, y: 310, width: 40, height: 40, opened: false, weapon: 'sword' },
        { worldX: 1500, y: 310, width: 40, height: 40, opened: false, weapon: 'bow' },
        { worldX: 2200, y: 310, width: 40, height: 40, opened: false, weapon: 'wand' },
        { worldX: 2800, y: 310, width: 40, height: 40, opened: false, weapon: 'shield' }
    ],

    // Obstacles
    rocks: [
        { worldX: 1200, y: 320, width: 50, height: 40 },
        { worldX: 1800, y: 320, width: 50, height: 40 },
        { worldX: 2500, y: 320, width: 50, height: 40 }
    ],

    holes: [
        { worldX: 1400, y: 350, width: 60, height: 10 },
        { worldX: 2000, y: 350, width: 60, height: 10 }
    ],

    enemies: [
        { worldX: 1600, y: 300, width: 40, height: 60, active: true, health: 30, attackCooldown: 0 },
        { worldX: 2300, y: 300, width: 40, height: 60, active: true, health: 30, attackCooldown: 0 }
    ],

    // Inventory
    inventory: [],
    inventoryOpen: false,  // Is inventory menu open?

    // Time tracking
    time: 0,
    isNight: false,
    dayLength: 900, // frames until night (slower)
    nightLength: 600, // frames of night (slower)

    // Keys pressed
    keys: {},

    // Game running
    running: true
};

// Mark sprite as loaded when ready
titaniaSprite.onload = () => {
    game.titania.spriteLoaded = true;
};

// Keyboard controls
document.addEventListener('keydown', (e) => {
    game.keys[e.key] = true;

    // S key for sleep
    if (e.key === 's' || e.key === 'S') {
        tryToSleep();
    }

    // E key to open chests
    if (e.key === 'e' || e.key === 'E') {
        tryToOpenChest();
    }

    // I key to toggle inventory
    if (e.key === 'i' || e.key === 'I') {
        game.inventoryOpen = !game.inventoryOpen;
    }

    // Number keys to equip weapons when inventory is open
    if (game.inventoryOpen && e.key >= '1' && e.key <= '4') {
        const index = parseInt(e.key) - 1;
        if (index < game.inventory.length) {
            game.titania.equippedWeapon = game.inventory[index];
        }
    }

    // Spacebar to attack
    if (e.key === ' ') {
        e.preventDefault(); // Prevent page scroll
        tryToAttack();
    }

    // Up arrow or W key to jump
    if ((e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') && !game.titania.jumping) {
        game.titania.jumping = true;
        game.titania.jumpVelocity = -12; // Jump strength
    }
});

document.addEventListener('keyup', (e) => {
    game.keys[e.key] = false;
});

// Check if Titania is near the bed
function isNearBed() {
    const distance = Math.abs(game.titania.worldX - game.bed.worldX);
    return distance < 150;  // Made it easier to reach the bed
}

// Try to sleep
function tryToSleep() {
    if (isNearBed() && game.titania.sleep < 100) {
        game.titania.sleep = Math.min(100, game.titania.sleep + 50);
        updateUI();
    }
}

// Check if Titania is near any chest
function findNearbyChest() {
    for (let chest of game.chests) {
        const distance = Math.abs(game.titania.worldX - chest.worldX);
        if (distance < 100 && !chest.opened) {
            return chest;
        }
    }
    return null;
}

// Try to open chest
function tryToOpenChest() {
    const chest = findNearbyChest();
    if (chest) {
        chest.opened = true;
        game.inventory.push(chest.weapon);
        console.log('Found a ' + chest.weapon + '!');
    }
}

// Find nearby enemies
function findNearbyEnemy() {
    for (let enemy of game.enemies) {
        if (enemy.active) {
            const distance = Math.abs(game.titania.worldX - enemy.worldX);
            if (distance < 100) {
                return enemy;
            }
        }
    }
    return null;
}

// Try to attack
function tryToAttack() {
    if (!game.titania.equippedWeapon || game.titania.attackCooldown > 0) {
        return; // Can't attack without weapon or during cooldown
    }

    game.titania.attacking = true;
    game.titania.attackCooldown = 30; // 30 frames cooldown

    const enemy = findNearbyEnemy();
    if (enemy) {
        // Different weapons do different damage
        let damage = 0;
        if (game.titania.equippedWeapon === 'sword') damage = 15;
        else if (game.titania.equippedWeapon === 'bow') damage = 10;
        else if (game.titania.equippedWeapon === 'wand') damage = 20;
        else if (game.titania.equippedWeapon === 'shield') damage = 5;

        enemy.health -= damage;
        if (enemy.health <= 0) {
            enemy.active = false; // Enemy defeated!
        }
    }

    // Attack animation ends after a bit
    setTimeout(() => {
        game.titania.attacking = false;
    }, 200);
}

// Draw weapon on Titania
function drawWeapon(x, y, weaponType) {
    if (weaponType === 'sword') {
        // Draw sword
        ctx.fillStyle = '#C0C0C0';
        ctx.fillRect(x + 70, y + 40, 8, 40);
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(x + 72, y + 75, 4, 10);
    } else if (weaponType === 'bow') {
        // Draw bow
        ctx.strokeStyle = '#8B4513';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x + 70, y + 50, 15, -0.5, 0.5);
        ctx.stroke();
    } else if (weaponType === 'wand') {
        // Draw wand
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(x + 72, y + 40, 3, 30);
        ctx.fillStyle = '#9370DB';
        ctx.beginPath();
        ctx.arc(x + 73, y + 38, 5, 0, Math.PI * 2);
        ctx.fill();
    } else if (weaponType === 'shield') {
        // Draw shield
        ctx.fillStyle = '#4169E1';
        ctx.beginPath();
        ctx.arc(x - 10, y + 55, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.arc(x - 10, y + 55, 8, 0, Math.PI * 2);
        ctx.fill();
    }
}

// Update game state
function update() {
    if (!game.running) return;

    // Pause the game when inventory is open
    if (game.inventoryOpen) return;

    // Move Titania (infinite scrolling - move the world instead!)
    let isMoving = false;
    if (game.keys['ArrowLeft']) {
        game.titania.worldX -= game.titania.speed;
        game.camera.x -= game.titania.speed;
        isMoving = true;
    }
    if (game.keys['ArrowRight']) {
        game.titania.worldX += game.titania.speed;
        game.camera.x += game.titania.speed;
        isMoving = true;
    }

    // Update walk animation when moving
    if (isMoving) {
        game.titania.walkCycle += 0.2;
    } else {
        game.titania.walkCycle = 0;
    }

    // Update attack cooldown
    if (game.titania.attackCooldown > 0) {
        game.titania.attackCooldown--;
    }

    // Jump physics
    if (game.titania.jumping) {
        game.titania.jumpVelocity += 0.5; // Gravity
        game.titania.y += game.titania.jumpVelocity;

        // Land on ground
        if (game.titania.y >= game.titania.groundY) {
            game.titania.y = game.titania.groundY;
            game.titania.jumping = false;
            game.titania.jumpVelocity = 0;
        }
    }

    // Check if Titania is in the air (for obstacle collision)
    const isInAir = game.titania.y < game.titania.groundY - 20;

    // Check collision with rocks (only if not jumping over them)
    if (!isInAir) {
        for (let rock of game.rocks) {
            const distance = Math.abs(game.titania.worldX - rock.worldX);
            if (distance < 50) {
                // Hit a rock! Lose health
                game.titania.health = Math.max(0, game.titania.health - 5);
                // Push Titania back to avoid getting stuck
                if (game.titania.worldX < rock.worldX) {
                    game.titania.worldX -= 10;
                    game.camera.x -= 10;
                } else {
                    game.titania.worldX += 10;
                    game.camera.x += 10;
                }
            }
        }

        // Check collision with holes
        for (let hole of game.holes) {
            const distance = Math.abs(game.titania.worldX - hole.worldX);
            if (distance < 40) {
                // Fell in a hole! Lose more health
                game.titania.health = Math.max(0, game.titania.health - 10);
                // Push Titania back
                if (game.titania.worldX < hole.worldX) {
                    game.titania.worldX -= 15;
                    game.camera.x -= 15;
                } else {
                    game.titania.worldX += 15;
                    game.camera.x += 15;
                }
            }
        }
    }

    // Enemy AI and attacks
    for (let enemy of game.enemies) {
        if (enemy.active) {
            const distance = Math.abs(game.titania.worldX - enemy.worldX);

            // Enemy attacks if close enough (or touching)
            if (distance < 80 && enemy.attackCooldown === 0) {
                enemy.attackCooldown = 120; // Attack every 2 seconds
                game.titania.health = Math.max(0, game.titania.health - 10);
            }

            // Update enemy attack cooldown
            if (enemy.attackCooldown > 0) {
                enemy.attackCooldown--;
            }
        }
    }

    // Update time and day/night cycle
    game.time++;
    const cycleLength = game.dayLength + game.nightLength;
    const timeInCycle = game.time % cycleLength;

    game.isNight = timeInCycle >= game.dayLength;

    // Decrease sleep meter over time (much slower now)
    if (game.time % 300 === 0) { // Every ~5 seconds instead of 1
        game.titania.sleep = Math.max(0, game.titania.sleep - 1);
    }

    // Lose health if not sleeping during night and sleep is low
    if (game.isNight && game.titania.sleep < 30) {
        if (game.time % 60 === 0) {
            game.titania.health = Math.max(0, game.titania.health - 2);
        }
    }

    updateUI();
}

// Draw everything
function draw() {
    // Background (changes with day/night)
    ctx.fillStyle = game.isNight ? '#1a1a3e' : '#87CEEB';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Ground
    ctx.fillStyle = '#90EE90';
    ctx.fillRect(0, 360, canvas.width, 40);

    // Draw rocks
    ctx.fillStyle = '#808080';
    for (let rock of game.rocks) {
        const screenX = rock.worldX - game.camera.x + canvas.width / 2;
        ctx.fillRect(screenX, rock.y, rock.width, rock.height);
    }

    // Draw holes
    ctx.fillStyle = '#000000';
    for (let hole of game.holes) {
        const screenX = hole.worldX - game.camera.x + canvas.width / 2;
        ctx.fillRect(screenX, hole.y, hole.width, hole.height);
    }

    // Draw enemies
    ctx.fillStyle = '#FF0000';
    for (let enemy of game.enemies) {
        if (enemy.active) {
            const screenX = enemy.worldX - game.camera.x + canvas.width / 2;
            ctx.fillRect(screenX, enemy.y, enemy.width, enemy.height);
            // Enemy eyes
            ctx.fillStyle = '#FFFF00';
            ctx.fillRect(screenX + 10, enemy.y + 15, 8, 8);
            ctx.fillRect(screenX + 22, enemy.y + 15, 8, 8);
            ctx.fillStyle = '#FF0000';

            // Enemy health bar
            ctx.fillStyle = '#000000';
            ctx.fillRect(screenX - 5, enemy.y - 15, 50, 8);
            ctx.fillStyle = '#00FF00';
            const healthWidth = (enemy.health / 30) * 50;
            ctx.fillRect(screenX - 5, enemy.y - 15, healthWidth, 8);

            // Show attack hint when near
            const distance = Math.abs(game.titania.worldX - enemy.worldX);
            if (distance < 100 && game.titania.equippedWeapon) {
                ctx.fillStyle = '#FFFFFF';
                ctx.font = '12px Arial';
                ctx.fillText('SPACEBAR to Attack', screenX - 30, enemy.y - 20);
            }
        }
    }

    // Draw treasure chests
    for (let chest of game.chests) {
        const screenX = chest.worldX - game.camera.x + canvas.width / 2;
        if (chest.opened) {
            // Open chest
            ctx.fillStyle = '#8B4513';
            ctx.fillRect(screenX, chest.y + 20, chest.width, chest.height - 20);
            ctx.fillStyle = '#654321';
            ctx.fillRect(screenX, chest.y, chest.width, 20);
        } else {
            // Closed chest
            ctx.fillStyle = '#8B4513';
            ctx.fillRect(screenX, chest.y, chest.width, chest.height);
            // Lock
            ctx.fillStyle = '#FFD700';
            ctx.fillRect(screenX + 15, chest.y + 15, 10, 10);
        }
    }

    // Draw bed (convert world position to screen position)
    const bedScreenX = game.bed.worldX - game.camera.x + canvas.width / 2;
    ctx.fillStyle = game.bed.color;
    ctx.fillRect(bedScreenX, game.bed.y, game.bed.width, game.bed.height);
    // Pillow
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(bedScreenX + 10, game.bed.y + 5, 25, 20);

    // Draw Titania
    if (game.titania.spriteLoaded) {
        // Add slight bob when walking to simulate walking motion
        const bobOffset = Math.sin(game.titania.walkCycle) * 2;

        // Draw the sprite image (feet should touch at y=360)
        ctx.drawImage(titaniaSprite, game.titania.x, game.titania.y + bobOffset, game.titania.width, game.titania.height);

        // Draw equipped weapon
        if (game.titania.equippedWeapon) {
            drawWeapon(game.titania.x, game.titania.y + bobOffset, game.titania.equippedWeapon);
        }

        // Draw attack effect when attacking
        if (game.titania.attacking) {
            ctx.fillStyle = 'rgba(255, 255, 0, 0.5)';
            ctx.beginPath();
            ctx.arc(game.titania.x + 90, game.titania.y + 60, 25, 0, Math.PI * 2);
            ctx.fill();
        }
    } else {
        // Fallback to simple shapes if image not loaded yet
        ctx.fillStyle = game.titania.color;
        ctx.fillRect(game.titania.x, game.titania.y, game.titania.width, game.titania.height);

        // Titania's head
        ctx.fillStyle = '#FFD4A3';
        ctx.beginPath();
        ctx.arc(game.titania.x + 20, game.titania.y + 15, 15, 0, Math.PI * 2);
        ctx.fill();

        // Titania's eyes
        ctx.fillStyle = '#000000';
        ctx.fillRect(game.titania.x + 13, game.titania.y + 12, 4, 4);
        ctx.fillRect(game.titania.x + 23, game.titania.y + 12, 4, 4);
    }

    // Show "Press S" hint when near bed
    if (isNearBed()) {
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '16px Arial';
        ctx.fillText('Press S to Sleep', bedScreenX - 10, game.bed.y - 10);
    }

    // Show "Press E" hint when near chest
    const nearbyChest = findNearbyChest();
    if (nearbyChest) {
        const chestScreenX = nearbyChest.worldX - game.camera.x + canvas.width / 2;
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '16px Arial';
        ctx.fillText('Press E to Open', chestScreenX - 20, nearbyChest.y - 10);
    }

    // Display inventory hint and equipped weapon
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '14px Arial';
    ctx.fillText('Press I for Inventory', 10, 30);
    if (game.titania.equippedWeapon) {
        ctx.fillText('Equipped: ' + game.titania.equippedWeapon, 10, 50);
    }

    // Draw inventory menu if open
    if (game.inventoryOpen) {
        // Semi-transparent background
        ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        ctx.fillRect(200, 100, 400, 250);

        // Title
        ctx.fillStyle = '#FFD700';
        ctx.font = 'bold 24px Arial';
        ctx.fillText('INVENTORY', 320, 140);

        // Instructions
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '14px Arial';
        ctx.fillText('Press number keys to equip weapons:', 240, 170);

        // Display weapons
        ctx.font = '18px Arial';
        if (game.inventory.length === 0) {
            ctx.fillText('No weapons yet!', 320, 220);
        } else {
            for (let i = 0; i < game.inventory.length; i++) {
                const weapon = game.inventory[i];
                const isEquipped = weapon === game.titania.equippedWeapon;

                ctx.fillStyle = isEquipped ? '#00FF00' : '#FFFFFF';
                ctx.fillText((i + 1) + '. ' + weapon + (isEquipped ? ' (EQUIPPED)' : ''), 260, 200 + i * 30);
            }
        }

        // Close instruction
        ctx.fillStyle = '#AAAAAA';
        ctx.font = '14px Arial';
        ctx.fillText('Press I to close', 330, 330);
    }

    // Sun or Moon
    if (game.isNight) {
        ctx.fillStyle = '#F0E68C';
        ctx.beginPath();
        ctx.arc(700, 50, 20, 0, Math.PI * 2);
        ctx.fill();
    } else {
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.arc(700, 50, 25, 0, Math.PI * 2);
        ctx.fill();
    }
}

// Update UI elements
function updateUI() {
    // Update health bar
    const healthBar = document.getElementById('health-bar');
    healthBar.style.width = game.titania.health + '%';

    // Update sleep bar
    const sleepBar = document.getElementById('sleep-bar');
    sleepBar.style.width = game.titania.sleep + '%';

    // Check for game over
    if (game.titania.health <= 0) {
        game.running = false;

        // Create a better game over message
        setTimeout(() => {
            const weaponsFound = game.inventory.length;
            const message = `GAME OVER!\n\nTitania's health reached zero!\n\nWhat happened:\n- Weapons collected: ${weaponsFound}/4\n- You may have: hit rocks, fell in holes, or got attacked by enemies\n\nTips:\n- Press ↑ or W to JUMP over obstacles\n- Sleep when tired to restore health\n- Use weapons (SPACEBAR) to defeat enemies\n- Avoid touching rocks and holes\n\nRefresh the page to try again!`;
            alert(message);
        }, 100);
    }
}

// Game loop
function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

// Start the game
updateUI();
gameLoop();
