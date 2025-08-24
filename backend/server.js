// backend/server.js

require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
})
.then(() => console.log("✅ MongoDB connected successfully."))
.catch(err => console.error("MongoDB connection error:", err));

const TaskSchema = new mongoose.Schema({
    text: { type: String, required: true },
    completed: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
});

const UserSchema = new mongoose.Schema({
    level: { type: Number, default: 1 },
    xp: { type: Number, default: 0 },
    xpToNextLevel: { type: Number, default: 100 },
});

const Task = mongoose.model('Task', TaskSchema);
const User = mongoose.model('User', UserSchema);

app.get('/api/tasks', async (req, res) => {
    const tasks = await Task.find().sort({ createdAt: -1 });
    res.json(tasks);
});

app.post('/api/tasks', async (req, res) => {
    const task = new Task({ text: req.body.text });
    const newTask = await task.save();
    res.status(201).json(newTask);
});

app.delete('/api/tasks/:id', async (req, res) => {
    await Task.findByIdAndDelete(req.params.id);
    res.json({ message: 'Task deleted' });
});

app.put('/api/tasks/:id/complete', async (req, res) => {
    const task = await Task.findById(req.params.id);
    if (task && !task.completed) {
        task.completed = true;
        await task.save();

        let user = await User.findOne();
        if (!user) user = new User();

        user.xp += 25;
        if (user.xp >= user.xpToNextLevel) {
            user.level++;
            user.xp -= user.xpToNextLevel;
            user.xpToNextLevel = Math.floor(user.xpToNextLevel * 1.5);
        }
        await user.save();
        res.json({ task, user });
    } else {
        res.status(400).json({ message: 'Task not found or already completed' });
    }
});

app.get('/api/user', async (req, res) => {
    let user = await User.findOne();
    if (!user) {
        user = new User();
        await user.save();
    }
    res.json(user);
});

app.listen(PORT, () => {
    console.log(`✅ Server is running on http://localhost:${PORT}`);
});