// Persistent Storage & Idle Offline Earnings Manager
class SaveSystem {
    constructor() {
        this.KEY = 'WAREHOUSE_MASTER_SAVE_V1';
    }

    getDefaults() {
        return {
            cash: 50,
            speedLevel: 1,
            capacityLevel: 1,
            workersCount: 0,
            workerSpeedLevel: 1,
            zone2Unlocked: false,
            zone3Unlocked: false,
            lastSaveTime: Date.now()
        };
    }

    load() {
        try {
            const raw = localStorage.getItem(this.KEY);
            if (!raw) return this.getDefaults();
            const data = JSON.parse(raw);
            return { ...this.getDefaults(), ...data };
        } catch (e) {
            console.error('Failed to load save state:', e);
            return this.getDefaults();
        }
    }

    save(state) {
        try {
            const data = {
                cash: Math.floor(state.cash),
                speedLevel: state.speedLevel,
                capacityLevel: state.capacityLevel,
                workersCount: state.workersCount,
                workerSpeedLevel: state.workerSpeedLevel,
                zone2Unlocked: state.zone2Unlocked,
                zone3Unlocked: state.zone3Unlocked,
                lastSaveTime: Date.now()
            };
            localStorage.setItem(this.KEY, JSON.stringify(data));
        } catch (e) {
            console.error('Failed to save state:', e);
        }
    }

    calculateOfflineIncome(saveData) {
        const now = Date.now();
        const elapsedSec = Math.floor((now - saveData.lastSaveTime) / 1000);
        
        // Minimum 30 seconds offline to trigger offline modal
        if (elapsedSec < 30) return 0;

        // Max 8 hours offline earnings cap (28,800 seconds)
        const effectiveSec = Math.min(elapsedSec, 28800);

        // Earnings rate based on workers count and unlocked zones
        const baseRatePerWorker = 3.5; // $3.5/sec per worker
        const zoneMultiplier = (saveData.zone3Unlocked ? 2.5 : (saveData.zone2Unlocked ? 1.6 : 1.0));
        
        const ratePerSec = saveData.workersCount * baseRatePerWorker * zoneMultiplier;
        const totalEarned = Math.floor(effectiveSec * ratePerSec);

        return totalEarned;
    }

    reset() {
        localStorage.removeItem(this.KEY);
    }
}

window.saveSystem = new SaveSystem();
