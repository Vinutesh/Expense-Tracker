const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
    title: String,
    description: String,
    amount: Number
});

const Task = mongoose.model('Task', taskSchema);

module.exports = Task;
