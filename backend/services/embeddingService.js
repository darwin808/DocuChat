const ollama = require('ollama').default;

class EmbeddingService {
  constructor() {
    this.model = 'nomic-embed-text';
  }

  // Generate embedding for a single text
  async generateEmbedding(text) {
    try {
      const response = await ollama.embeddings({
        model: this.model,
        prompt: text
      });

      return response.embedding;
    } catch (error) {
      console.error('Error generating embedding:', error);
      throw new Error(`Failed to generate embedding: ${error.message}`);
    }
  }

  // Generate embeddings for multiple texts
  async generateEmbeddings(texts) {
    const embeddings = [];

    for (const text of texts) {
      const embedding = await this.generateEmbedding(text);
      embeddings.push(embedding);
    }

    return embeddings;
  }

  // Check if the embedding model is available
  async checkModel() {
    try {
      await ollama.list();
      return true;
    } catch (error) {
      console.error('Ollama is not running or model not found:', error);
      return false;
    }
  }
}

module.exports = new EmbeddingService();
