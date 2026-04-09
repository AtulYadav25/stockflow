import express from 'express';
import alertRoutes from './routes/alert.routes';
import { initializeDatabase } from './db/init';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Main route
app.use('/api/companies', alertRoutes);

// General 404 error handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not Found' });
});

const startServer = async () => {
  //Initialize Postgresql database
  await initializeDatabase();

  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
};

startServer();

export default app;
