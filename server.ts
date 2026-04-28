import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import multer from 'multer';
import { analyzeDatasetForFairness } from "./src/services/serverEngine.ts";

// Use memory storage for the uploaded file
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } }); // 50MB limit

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // POST /api/audit API route to perform fairness analysis
  // The user requested a real backend /audit endpoint
  app.post("/api/audit", upload.single('dataset'), async (req, res) => {
    try {
      const file = req.file;

      // Ensure the 'file' is provided
      if (!file) {
        return res.status(400).json({ error: "Missing dataset file." });
      }

      const csvData = file.buffer.toString('utf-8');

      const report = await analyzeDatasetForFairness(csvData);

      res.status(200).json(report);

    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to run fairness audit computation." });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
