const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const bcrypt = require('bcrypt');
const User = require('./models/User'); // Assuming you have a User model
const Task = require('./models/Task'); // Assuming you have a Task model

const app = express();
const port = 3000;

// Middleware to parse incoming request bodies
const session = require('express-session');

app.use(session({
  secret: 'yourSecretKey123',
  resave: false,
  saveUninitialized: false,
}));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Set the view engine to EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// MongoDB Connection
mongoose.connect('mongodb://localhost/expense-tracker', {
    useNewUrlParser: true,
    useUnifiedTopology: true,
})
.then(() => console.log('Connected to MongoDB'))
.catch((err) => console.log('Error connecting to MongoDB: ', err));

// Root route (Login page)
app.get('/', (req, res) => {
    res.render('login');  // Renders the login.ejs view
});

// Register route
app.get('/register', (req, res) => {
    res.render('register'); // Renders the register.ejs view
});

// Dashboard route
app.get('/dashboard', (req, res) => {
    // Ensure user is logged in
    if (!req.session.userId) {
        return res.redirect('/');
    }

    Task.find({ userId: req.session.userId }, (err, tasks) => {
        if (err) {
            console.error(err);
            res.send('Error fetching tasks.');
        } else {
            // If there are no tasks, show the 'No expense added' message
            if (tasks.length === 0) {
                return res.render('dashboard', { tasks: [], noExpensesMessage: 'No expense added' });
            }
            res.render('dashboard', { tasks });  // Renders the dashboard.ejs view
        }
    });
});

// Register User (POST request from registration form)
app.post('/register', async (req, res) => {
    const { username, email, password } = req.body;

    try {
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const newUser = new User({
            username,
            email,
            password: hashedPassword,
        });

        await newUser.save();
        res.redirect('/');  // Redirect to login page after successful registration
    } catch (err) {
        console.error(err);
        res.send('Error during registration.');
    }
});

// User Login (POST request from login form)
app.post('/login', async (req, res) => {
    const { email, password } = req.body;

    try {
        // Check if user exists
        const user = await User.findOne({ email });
        console.log('User found:', user);  // Log user details (or null if not found)

        if (!user) {
            return res.send('User not found.');
        }

        // Compare the entered password with the stored hashed password
        const match = await bcrypt.compare(password, user.password);
        console.log('Password match:', match);  // Log whether the password matched

        if (match) {
            req.session.userId = user._id;  // Store the userId in session
            res.redirect('/dashboard');  // Redirect to dashboard after successful login
        } else {
            res.send('Invalid credentials');
        }
    } catch (err) {
        console.error(err);
        res.send('Error during login.');
    }
});

// Add Task route
app.post('/add-task', async (req, res) => {
    if (!req.session.userId) return res.redirect('/'); // Prevent task creation without login
  
    const { title, description, amount } = req.body;
  
    const task = new Task({
        title,
        description,
        amount,
        userId: req.session.userId,
    });
  
    try {
        await task.save();
        res.redirect('/dashboard');  // Redirect to dashboard after adding the task
    } catch (error) {
        console.error(error);
        res.status(500).send('Error saving task.');
    }
});

// Show Add Task form
app.get('/add-task', (req, res) => {
    if (!req.session.userId) return res.redirect('/');  // Ensure the user is logged in
    res.render('add-task');
});

// Start the server
app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
});
