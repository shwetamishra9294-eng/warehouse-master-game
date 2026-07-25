// Warehouse Master: Idle Arcade - Full Production 3D Engine

class Game {
    constructor() {
        this.saveData = window.saveSystem.load();
        
        // Game State Properties
        this.cash = this.saveData.cash || 50;
        this.stackCount = 0;
        this.speedLevel = this.saveData.speedLevel || 1;
        this.capacityLevel = this.saveData.capacityLevel || 1;
        this.workersCount = this.saveData.workersCount || 0;
        this.zone2Unlocked = this.saveData.zone2Unlocked || false;
        this.zone3Unlocked = this.saveData.zone3Unlocked || false;

        this.boostActive = false;
        this.moveSpeed = 0.13 + (this.speedLevel * 0.025);
        this.maxCapacity = 6 + (this.capacityLevel * 4);

        // Costs
        this.speedCost = Math.floor(30 * Math.pow(1.45, this.speedLevel - 1));
        this.capacityCost = Math.floor(40 * Math.pow(1.55, this.capacityLevel - 1));
        this.workerCost = Math.floor(100 * Math.pow(1.75, this.workersCount));

        // Three.js Core Setup
        this.container = document.getElementById('game-container');
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x0f1319);
        this.scene.fog = new THREE.Fog(0x0f1319, 28, 55);

        this.camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.camera.position.set(0, 17, 15);

        this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.container.appendChild(this.renderer.domElement);

        // Geometries & Materials Cache
        this.boxGeom = new THREE.BoxGeometry(0.7, 0.5, 0.7);
        this.mats = {
            cardboard: new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.6 }),
            fragile: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 }),
            heavy: new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 }),
            gold: new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.7, roughness: 0.2 }),
            floor: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 }),
            floorZone2: new THREE.MeshStandardMaterial({ color: 0x0f2942, roughness: 0.8 }),
            floorZone3: new THREE.MeshStandardMaterial({ color: 0x2e1047, roughness: 0.8 })
        };

        // Collections
        this.conveyorBoxes = [];
        this.playerStackMeshes = [];
        this.aiWorkers = [];
        this.upgradePads = [];

        // Controller input
        this.moveVec = { x: 0, z: 0 };
        this.keys = {};
        this.lastPadTouchTime = 0;

        this.initLighting();
        this.initEnvironment();
        this.initPlayer();
        this.initAIWorkers();
        this.initControls();
        this.initUIEvents();
        this.checkOfflineIncome();

        // Start Loop & Auto Save
        this.clock = new THREE.Clock();
        this.animate = this.animate.bind(this);
        requestAnimationFrame(this.animate);

        setInterval(() => this.saveState(), 4000);
        setInterval(() => this.spawnConveyorBoxes(), 1000);
    }

    initLighting() {
        const ambient = new THREE.AmbientLight(0xffffff, 0.65);
        this.scene.add(ambient);

        this.dirLight = new THREE.DirectionalLight(0xffffff, 0.85);
        this.dirLight.position.set(15, 30, 20);
        this.dirLight.castShadow = true;
        this.dirLight.shadow.mapSize.width = 2048;
        this.dirLight.shadow.mapSize.height = 2048;
        const d = 25;
        this.dirLight.shadow.camera.left = -d;
        this.dirLight.shadow.camera.right = d;
        this.dirLight.shadow.camera.top = d;
        this.dirLight.shadow.camera.bottom = -d;
        this.scene.add(this.dirLight);
    }

    initEnvironment() {
        // ZONE 1 Floor (Main Shipping Bay)
        const z1Floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), this.mats.floor);
        z1Floor.rotation.x = -Math.PI / 2;
        z1Floor.position.set(0, 0, 0);
        z1Floor.receiveShadow = true;
        this.scene.add(z1Floor);

        const z1Grid = new THREE.GridHelper(24, 24, 0x38bdf8, 0x334155);
        z1Grid.position.set(0, 0.01, 0);
        this.scene.add(z1Grid);

        // Zone 1 Conveyor Belt
        this.createConveyorMachine(-8, -4, 0x0284c7);
        // Zone 1 Truck Dock
        this.createTruckDock(8, -4, 0x10b981);

        // ZONE 2 Floor (Automated Hub)
        if (this.zone2Unlocked) {
            this.buildZone2();
        } else {
            this.createZoneBarrier(18, 0, 'ZONE 2: LOGISTICS HUB', 300, 'zone2');
        }

        // ZONE 3 Floor (Air Freight Runway)
        if (this.zone3Unlocked) {
            this.buildZone3();
        } else {
            this.createZoneBarrier(-18, 0, 'ZONE 3: AIR FREIGHT', 800, 'zone3');
        }

        // Upgrade Pads Creation
        this.padSpeed = this.createUpgradePad(-5, 5, '⚡ SPEED', `$${this.speedCost}`, 0x3b82f6);
        this.padCap = this.createUpgradePad(0, 5, '📦 CAPACITY', `$${this.capacityCost}`, 0x8b5cf6);
        this.padWorker = this.createUpgradePad(5, 5, '🤖 AI WORKER', `$${this.workerCost}`, 0xf59e0b);
    }

    createConveyorMachine(x, z, accentHex) {
        const group = new THREE.Group();
        group.position.set(x, 0, z);

        const body = new THREE.Mesh(new THREE.BoxGeometry(4, 0.6, 7), new THREE.MeshStandardMaterial({ color: 0x334155 }));
        body.position.y = 0.3;
        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);

        const belt = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.05, 6.6), new THREE.MeshStandardMaterial({ color: accentHex }));
        belt.position.y = 0.62;
        group.add(belt);

        this.scene.add(group);
    }

    createTruckDock(x, z, colorHex) {
        const group = new THREE.Group();
        group.position.set(x, 0, z);

        const truck = new THREE.Mesh(new THREE.BoxGeometry(5.5, 3.8, 8), new THREE.MeshStandardMaterial({ color: colorHex }));
        truck.position.y = 1.9;
        truck.castShadow = true;
        group.add(truck);

        // Drop Ring Pad
        const dropRing = new THREE.Mesh(
            new THREE.RingGeometry(0.6, 2.4, 32),
            new THREE.MeshBasicMaterial({ color: 0x4ade80, side: THREE.DoubleSide })
        );
        dropRing.rotation.x = -Math.PI / 2;
        dropRing.position.set(-3.5, 0.02, 0);
        group.add(dropRing);

        this.scene.add(group);
        this.truckDropPos = new THREE.Vector3(x - 3.5, 0, z);
    }

    createZoneBarrier(x, z, title, cost, type) {
        const barrier = new THREE.Group();
        barrier.position.set(x, 0, z);

        const wall = new THREE.Mesh(new THREE.BoxGeometry(1, 4, 20), new THREE.MeshStandardMaterial({ color: 0xef4444, transparent: true, opacity: 0.35 }));
        wall.position.y = 2;
        barrier.add(wall);

        // Unlock Pad
        const pad = this.createUpgradePad(x > 0 ? x - 4 : x + 4, z, title, `$${cost}`, 0xec4899);
        pad.userData = { type, cost };
        this.scene.add(barrier);
    }

    buildZone2() {
        const z2Floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), this.mats.floorZone2);
        z2Floor.rotation.x = -Math.PI / 2;
        z2Floor.position.set(24, 0, 0);
        z2Floor.receiveShadow = true;
        this.scene.add(z2Floor);

        const z2Grid = new THREE.GridHelper(24, 24, 0x06b6d4, 0x1e293b);
        z2Grid.position.set(24, 0.01, 0);
        this.scene.add(z2Grid);

        this.createConveyorMachine(28, -4, 0x06b6d4);
        this.createTruckDock(34, -4, 0x3b82f6);
    }

    buildZone3() {
        const z3Floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), this.mats.floorZone3);
        z3Floor.rotation.x = -Math.PI / 2;
        z3Floor.position.set(-24, 0, 0);
        z3Floor.receiveShadow = true;
        this.scene.add(z3Floor);

        const z3Grid = new THREE.GridHelper(24, 24, 0xa855f7, 0x1e293b);
        z3Grid.position.set(-24, 0.01, 0);
        this.scene.add(z3Grid);

        this.createConveyorMachine(-28, -4, 0xa855f7);
        this.createTruckDock(-34, -4, 0x8b5cf6);
    }

    createUpgradePad(x, z, title, costText, colorHex) {
        const group = new THREE.Group();
        group.position.set(x, 0, z);

        const padMesh = new THREE.Mesh(
            new THREE.CylinderGeometry(1.6, 1.6, 0.1, 32),
            new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.3, metalness: 0.2 })
        );
        padMesh.position.y = 0.05;
        padMesh.receiveShadow = true;
        group.add(padMesh);

        const ring = new THREE.Mesh(
            new THREE.RingGeometry(1.6, 1.85, 32),
            new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.07;
        group.add(ring);

        this.scene.add(group);
        return group;
    }

    initPlayer() {
        this.player = new THREE.Group();
        this.player.position.set(0, 0, 0);

        // Body
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.2, 16), new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.4 }));
        body.position.y = 0.9;
        body.castShadow = true;
        this.player.add(body);

        // Head
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 16), new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.3 }));
        head.position.y = 1.75;
        head.castShadow = true;
        this.player.add(head);

        // Stack Holder Pivot
        this.stackContainer = new THREE.Group();
        this.stackContainer.position.set(0, 0.6, -0.45);
        this.player.add(this.stackContainer);

        this.scene.add(this.player);
    }

    initAIWorkers() {
        for (let i = 0; i < this.workersCount; i++) {
            this.spawnAIWorkerMesh();
        }
    }

    spawnAIWorkerMesh() {
        const worker = new THREE.Group();
        worker.position.set(-2 + (Math.random() * 4), 0, 2);

        const wBody = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 1.1, 16), new THREE.MeshStandardMaterial({ color: 0x10b981 }));
        wBody.position.y = 0.85;
        wBody.castShadow = true;
        worker.add(wBody);

        const wHead = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16), new THREE.MeshStandardMaterial({ color: 0xffedd5 }));
        wHead.position.y = 1.6;
        wHead.castShadow = true;
        worker.add(wHead);

        const wStack = new THREE.Group();
        wStack.position.set(0, 0.5, -0.38);
        worker.add(wStack);

        this.scene.add(worker);

        this.aiWorkers.push({
            group: worker,
            stack: wStack,
            carrying: 0,
            targetState: 'conveyor',
            speed: 0.085
        });
    }

    spawnConveyorBoxes() {
        if (this.conveyorBoxes.length >= 10) return;

        const rand = Math.random();
        let mat = this.mats.cardboard;
        let val = 12;

        if (rand > 0.85) { mat = this.mats.gold; val = 200; }
        else if (rand > 0.6) { mat = this.mats.heavy; val = 60; }
        else if (rand > 0.35) { mat = this.mats.fragile; val = 30; }

        const box = new THREE.Mesh(this.boxGeom, mat);
        box.position.set(-8 + (Math.random() * 1.6 - 0.8), 0.85, -7.2);
        box.castShadow = true;
        box.userData = { value: val };
        this.scene.add(box);
        this.conveyorBoxes.push(box);
    }

    updatePlayerStackVisuals() {
        while (this.playerStackMeshes.length > 0) {
            const b = this.playerStackMeshes.pop();
            this.stackContainer.remove(b);
        }

        for (let i = 0; i < this.stackCount; i++) {
            const b = new THREE.Mesh(this.boxGeom, this.mats.cardboard);
            b.position.set(0, i * 0.52, 0);
            b.castShadow = true;
            this.playerStackMeshes.push(b);
            this.stackContainer.add(b);
        }

        document.getElementById('stack-val').innerText = `${this.stackCount} / ${this.maxCapacity}`;
    }

    initControls() {
        const wrapper = document.getElementById('joystick-wrapper');
        const stick = document.getElementById('joystick-stick');
        let active = false;

        const handleMove = (clientX, clientY) => {
            const rect = wrapper.getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;

            let dx = clientX - cx;
            let dy = clientY - cy;
            const dist = Math.hypot(dx, dy);
            const maxD = 45;

            if (dist > maxD) {
                dx = (dx / dist) * maxD;
                dy = (dy / dist) * maxD;
            }

            stick.style.transform = `translate(${dx}px, ${dy}px)`;
            this.moveVec.x = dx / maxD;
            this.moveVec.z = dy / maxD;
        };

        wrapper.addEventListener('pointerdown', (e) => {
            active = true;
            handleMove(e.clientX, e.clientY);
        });

        window.addEventListener('pointermove', (e) => {
            if (active) handleMove(e.clientX, e.clientY);
        });

        window.addEventListener('pointerup', () => {
            active = false;
            stick.style.transform = 'translate(0px, 0px)';
            this.moveVec.x = 0;
            this.moveVec.z = 0;
        });

        window.addEventListener('keydown', (e) => { this.keys[e.key] = true; });
        window.addEventListener('keyup', (e) => { this.keys[e.key] = false; });

        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });
    }

    initUIEvents() {
        document.getElementById('btn-ad-boost').addEventListener('click', () => {
            if (this.boostActive) return;
            this.boostActive = true;
            const prevSpd = this.moveSpeed;
            this.moveSpeed *= 1.8;
            window.soundEngine.playUpgrade();
            this.showFloatingText('2X SPEED BOOST ACTIVATED! ⚡', window.innerWidth / 2 - 110, 110, '#f59e0b');

            setTimeout(() => {
                this.moveSpeed = prevSpd;
                this.boostActive = false;
            }, 12000);
        });

        document.getElementById('btn-ad-cash').addEventListener('click', () => {
            this.cash += 500;
            window.soundEngine.playDeliver();
            this.showFloatingText('+$500 Instant Cash! 💵', window.innerWidth / 2 - 80, 150, '#4ade80');
            this.updateUI();
        });

        document.getElementById('btn-claim-offline').addEventListener('click', () => {
            const text = document.getElementById('offline-cash-val').innerText;
            const earned = parseInt(text.replace('+$', '')) || 0;
            this.cash += earned;
            window.soundEngine.playDeliver();
            this.updateUI();
            document.getElementById('offline-modal').style.display = 'none';
        });
    }

    checkOfflineIncome() {
        const offlineCash = window.saveSystem.calculateOfflineIncome(this.saveData);
        if (offlineCash > 0) {
            document.getElementById('offline-cash-val').innerText = `+$${offlineCash}`;
            document.getElementById('offline-modal').style.display = 'flex';
        }
    }

    checkPadsTouch() {
        const now = Date.now();
        if (now - this.lastPadTouchTime < 450) return;

        const pPos = this.player.position;

        // Speed Upgrade
        if (pPos.distanceTo(this.padSpeed.position) < 1.6) {
            if (this.cash >= this.speedCost) {
                this.cash -= this.speedCost;
                this.speedLevel++;
                this.moveSpeed += 0.025;
                this.speedCost = Math.floor(30 * Math.pow(1.45, this.speedLevel - 1));
                window.soundEngine.playUpgrade();
                this.showFloatingText('Speed UP! ⚡', window.innerWidth / 2 - 40, window.innerHeight / 2, '#3b82f6');
                this.lastPadTouchTime = now;
                this.updateUI();
            }
        }

        // Capacity Upgrade
        if (pPos.distanceTo(this.padCap.position) < 1.6) {
            if (this.cash >= this.capacityCost) {
                this.cash -= this.capacityCost;
                this.capacityLevel++;
                this.maxCapacity += 4;
                this.capacityCost = Math.floor(40 * Math.pow(1.55, this.capacityLevel - 1));
                window.soundEngine.playUpgrade();
                this.showFloatingText('+4 Capacity! 📦', window.innerWidth / 2 - 40, window.innerHeight / 2, '#8b5cf6');
                this.updatePlayerStackVisuals();
                this.lastPadTouchTime = now;
                this.updateUI();
            }
        }

        // Worker Upgrade
        if (pPos.distanceTo(this.padWorker.position) < 1.6) {
            if (this.cash >= this.workerCost && this.workersCount < 6) {
                this.cash -= this.workerCost;
                this.workersCount++;
                this.workerCost = Math.floor(100 * Math.pow(1.75, this.workersCount));
                this.spawnAIWorkerMesh();
                window.soundEngine.playUpgrade();
                this.showFloatingText('+1 AI Worker! 🤖', window.innerWidth / 2 - 40, window.innerHeight / 2, '#f59e0b');
                this.lastPadTouchTime = now;
                this.updateUI();
            }
        }
    }

    updateUI() {
        document.getElementById('cash-val').innerText = `$${Math.floor(this.cash)}`;
        document.getElementById('worker-val').innerText = this.workersCount;
    }

    showFloatingText(text, x, y, color = '#4ade80') {
        const el = document.createElement('div');
        el.className = 'floating-text';
        el.innerText = text;
        el.style.left = `${x}px`;
        el.style.top = `${y}px`;
        el.style.color = color;
        document.body.appendChild(el);
        setTimeout(() => el.remove(), 850);
    }

    saveState() {
        window.saveSystem.save({
            cash: this.cash,
            speedLevel: this.speedLevel,
            capacityLevel: this.capacityLevel,
            workersCount: this.workersCount,
            workerSpeedLevel: 1,
            zone2Unlocked: this.zone2Unlocked,
            zone3Unlocked: this.zone3Unlocked
        });
    }

    animate() {
        requestAnimationFrame(this.animate);
        const delta = this.clock.getDelta();

        // 1. Player Direction & Movement
        let dirX = this.moveVec.x;
        let dirZ = this.moveVec.z;

        if (this.keys.ArrowLeft || this.keys.a) dirX -= 1;
        if (this.keys.ArrowRight || this.keys.d) dirX += 1;
        if (this.keys.ArrowUp || this.keys.w) dirZ -= 1;
        if (this.keys.ArrowDown || this.keys.s) dirZ += 1;

        const len = Math.hypot(dirX, dirZ);
        if (len > 0) {
            dirX /= len;
            dirZ /= len;
            this.player.position.x += dirX * this.moveSpeed;
            this.player.position.z += dirZ * this.moveSpeed;

            const angle = Math.atan2(dirX, dirZ);
            this.player.rotation.y = angle;

            // Wobble sway physics
            const sway = Math.sin(this.clock.getElapsedTime() * 14) * 0.06 * (this.stackCount / this.maxCapacity);
            this.stackContainer.rotation.z = sway;
            this.stackContainer.rotation.x = Math.cos(this.clock.getElapsedTime() * 14) * 0.06 * (this.stackCount / this.maxCapacity);
        } else {
            this.stackContainer.rotation.z = THREE.MathUtils.lerp(this.stackContainer.rotation.z, 0, 0.1);
            this.stackContainer.rotation.x = THREE.MathUtils.lerp(this.stackContainer.rotation.x, 0, 0.1);
        }

        // Camera Follow
        this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, this.player.position.x, 0.06);
        this.camera.position.z = THREE.MathUtils.lerp(this.camera.position.z, this.player.position.z + 15, 0.06);

        // 2. Conveyor Box Movement & Collision
        for (let i = this.conveyorBoxes.length - 1; i >= 0; i--) {
            const b = this.conveyorBoxes[i];
            if (b.position.z < -3.5) {
                b.position.z += delta * 2.8;
            }

            if (this.player.position.distanceTo(b.position) < 1.4) {
                if (this.stackCount < this.maxCapacity) {
                    this.scene.remove(b);
                    this.conveyorBoxes.splice(i, 1);
                    this.stackCount++;
                    window.soundEngine.playPickup(this.stackCount);
                    this.updatePlayerStackVisuals();
                }
            }
        }

        // 3. Drop Truck Unloading
        if (this.player.position.distanceTo(this.truckDropPos) < 2.2 && this.stackCount > 0) {
            this.stackCount--;
            this.cash += 15;
            window.soundEngine.playDeliver();
            this.updatePlayerStackVisuals();
            this.updateUI();

            const screenPos = this.truckDropPos.clone().project(this.camera);
            const sx = (screenPos.x * .5 + .5) * window.innerWidth;
            const sy = (-(screenPos.y * .5) + .5) * window.innerHeight;
            this.showFloatingText('+$15', sx, sy, '#4ade80');
        }

        // 4. AI Staff Worker Behavior
        this.aiWorkers.forEach(w => {
            const convPos = new THREE.Vector3(-8, 0, -3.5);
            const truckPos = this.truckDropPos.clone();

            if (w.targetState === 'conveyor') {
                const dir = convPos.clone().sub(w.group.position).normalize();
                w.group.position.add(dir.multiplyScalar(w.speed));
                w.group.rotation.y = Math.atan2(dir.x, dir.z);

                if (w.group.position.distanceTo(convPos) < 1.5) {
                    w.carrying = 4;
                    while (w.stack.children.length > 0) w.stack.remove(w.stack.children[0]);
                    for (let k = 0; k < 4; k++) {
                        const box = new THREE.Mesh(this.boxGeom, this.mats.cardboard);
                        box.position.y = k * 0.5;
                        w.stack.add(box);
                    }
                    w.targetState = 'truck';
                }
            } else if (w.targetState === 'truck') {
                const dir = truckPos.clone().sub(w.group.position).normalize();
                w.group.position.add(dir.multiplyScalar(w.speed));
                w.group.rotation.y = Math.atan2(dir.x, dir.z);

                if (w.group.position.distanceTo(truckPos) < 1.5) {
                    this.cash += w.carrying * 14;
                    w.carrying = 0;
                    while (w.stack.children.length > 0) w.stack.remove(w.stack.children[0]);
                    this.updateUI();
                    w.targetState = 'conveyor';
                }
            }
        });

        // 5. Upgrade Pad Logic
        this.checkPadsTouch();

        this.renderer.render(this.scene, this.camera);
    }
}

window.addEventListener('DOMContentLoaded', () => {
    window.game = new Game();
});
