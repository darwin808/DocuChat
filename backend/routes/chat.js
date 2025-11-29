const express = require('express');
const chatService = require('../services/chatService');
const vectorStore = require('../services/vectorStore');

const router = express.Router();

// Chat endpoint (non-streaming)
router.post('/', async (req, res) => {
  try {
    const { question } = req.body;

    if (!question) {
      return res.status(400).json({ error: 'Question is required' });
    }

    // Check if any documents are loaded
    if (vectorStore.getCount() === 0) {
      return res.status(400).json({
        error: 'No documents available. Please upload a PDF first.'
      });
    }

    console.log(`Received question: ${question}`);

    const result = await chatService.query(question);

    res.json(result);
  } catch (error) {
    console.error('Error in chat route:', error);
    res.status(500).json({ error: error.message });
  }
});

// Chat endpoint (streaming)
router.post('/stream', async (req, res) => {
  try {
    const { question } = req.body;

    if (!question) {
      return res.status(400).json({ error: 'Question is required' });
    }

    // Check if any documents are loaded
    if (vectorStore.getCount() === 0) {
      return res.status(400).json({
        error: 'No documents available. Please upload a PDF first.'
      });
    }

    console.log(`Received streaming question: ${question}`);

    // Set headers for streaming
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    let sources = [];

    // Stream response chunks
    const result = await chatService.queryStream(question, (chunk) => {
      res.write(`data: ${JSON.stringify({ type: 'chunk', content: chunk })}\n\n`);
    });

    sources = result.sources;

    // Send sources at the end
    res.write(`data: ${JSON.stringify({ type: 'sources', content: sources })}\n\n`);
    res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
    res.end();
  } catch (error) {
    console.error('Error in streaming chat route:', error);
    res.write(`data: ${JSON.stringify({ type: 'error', content: error.message })}\n\n`);
    res.end();
  }
});

// Get document stats
router.get('/stats', (req, res) => {
  res.json({
    documentCount: vectorStore.getCount(),
    ready: vectorStore.getCount() > 0
  });
});

module.exports = router;
