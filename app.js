require('dotenv').config();

const express = require('express');
const app = express();

const authenticateToken = require('./middleware/auth');

const authRouter = require('./routes/auth');
const profileRouter = require('./routes/profile');
const projectsRouter = require('./routes/projects');
const projectMembersRouter = require('./routes/projectMembers');
const sprintsRouter = require('./routes/sprints');
const tasksRouter = require('./routes/tasks');
const backlogRouter = require('./routes/backlog');
const taskCommentsRouter = require('./routes/taskComments');
const sprintProgressRouter = require('./routes/sprintProgress');
const taskReportsRouter = require('./routes/taskReports');
const dashboardRouter = require('./routes/dashboard');

const port = process.env.PORT || 3000;

app.use(express.json());

app.get('/', (req, res) => {
    res.json({
        message: 'Sistem Manajemen Proyek Agile API berjalan'
    });
});

app.use('/auth', authRouter);
app.use('/profile', authenticateToken, profileRouter);
app.use('/projects', authenticateToken, projectsRouter);
app.use('/project-members', authenticateToken, projectMembersRouter);
app.use('/sprints', authenticateToken, sprintsRouter);
app.use('/tasks', authenticateToken, tasksRouter);
app.use('/backlog', authenticateToken, backlogRouter);
app.use('/task-comments', authenticateToken, taskCommentsRouter);
app.use('/sprint-progress', authenticateToken, sprintProgressRouter);
app.use('/task-reports', authenticateToken, taskReportsRouter);
app.use('/dashboard', authenticateToken, dashboardRouter);

app.use((req, res) => {
    res.status(404).json({ message: 'Endpoint tidak ditemukan' });
});

app.listen(port, () => {
    console.log(`Server jalan di http://localhost:${port}`);
});