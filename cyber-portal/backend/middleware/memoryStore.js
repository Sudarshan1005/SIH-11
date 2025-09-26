// Simple in-memory storage for development (not for production)
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

class MemoryStore {
    constructor() {
        this.userIdCounter = 1;
        this.dataFile = path.join(__dirname, '../data/users.json');
        this.users = this.loadUsers();
    }

    loadUsers() {
        try {
            // Create data directory if it doesn't exist
            const dataDir = path.dirname(this.dataFile);
            if (!fs.existsSync(dataDir)) {
                fs.mkdirSync(dataDir, { recursive: true });
            }
            
            // Load users from file if it exists
            if (fs.existsSync(this.dataFile)) {
                const data = JSON.parse(fs.readFileSync(this.dataFile, 'utf8'));
                this.userIdCounter = data.nextId || 1;
                return new Map(data.users || []);
            }
        } catch (error) {
            console.log('Error loading users, starting fresh:', error.message);
        }
        return new Map();
    }

    saveUsers() {
        try {
            const data = {
                nextId: this.userIdCounter,
                users: Array.from(this.users.entries())
            };
            fs.writeFileSync(this.dataFile, JSON.stringify(data, null, 2));
        } catch (error) {
            console.error('Error saving users:', error.message);
        }
    }

    async createUser(userData) {
        const { username, email, password, firstName, lastName, role, department } = userData;
        
        // Check if user already exists
        for (const user of this.users.values()) {
            if (user.email === email || user.username === username) {
                throw new Error(user.email === email ? 'User with this email already exists' : 'Username already taken');
            }
        }

        // Hash password
        const salt = await bcrypt.genSalt(12);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Create user
        const user = {
            _id: this.userIdCounter.toString(),
            username,
            email: email.toLowerCase(),
            password: hashedPassword,
            firstName,
            lastName,
            role: role || 'defence_staff',
            department,
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date()
        };

        this.users.set(this.userIdCounter.toString(), user);
        this.userIdCounter++;
        this.saveUsers(); // Save to file

        return user;
    }

    async findUserByEmailOrUsername(login) {
        for (const user of this.users.values()) {
            if (user.email === login.toLowerCase() || user.username === login) {
                return user;
            }
        }
        return null;
    }

    async findUserById(id) {
        return this.users.get(id) || null;
    }

    async comparePassword(candidatePassword, hashedPassword) {
        return bcrypt.compare(candidatePassword, hashedPassword);
    }

    async updateUser(id, updateData) {
        const user = this.users.get(id);
        if (!user) {
            throw new Error('User not found');
        }

        const updatedUser = { ...user, ...updateData, updatedAt: new Date() };
        this.users.set(id, updatedUser);
        this.saveUsers(); // Save to file
        return updatedUser;
    }

    // Helper method to get user without password
    getUserSafe(user) {
        const { password, ...safeUser } = user;
        return {
            id: safeUser._id,
            ...safeUser
        };
    }
}

module.exports = new MemoryStore();