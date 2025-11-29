const ollama = require("ollama").default;

/**
 * Embedding service using Ollama
 * Provides a LangChain-compatible interface
 */
class EmbeddingService {
  constructor() {
    this.model = "nomic-embed-text";
  }

  // Generate embedding for a single text
  async generateEmbedding(text) {
    try {
      const response = await ollama.embeddings({
        model: this.model,
        prompt: text,
      });

      return response.embedding;
    } catch (error) {
      console.error("Error generating embedding:", error);
      throw new Error(`Failed to generate embedding: ${error.message}`);
    }
  }

  // Generate embeddings for multiple texts
  async generateEmbeddings(texts) {
    try {
      const embeddings = [];

      for (const text of texts) {
        const embedding = await this.generateEmbedding(text);
        embeddings.push(embedding);
      }

      return embeddings;
    } catch (error) {
      console.error("Error generating embeddings:", error);
      throw new Error(`Failed to generate embeddings: ${error.message}`);
    }
  }

  // LangChain-compatible methods
  async embedQuery(text) {
    return this.generateEmbedding(text);
  }

  async embedDocuments(texts) {
    return this.generateEmbeddings(texts);
  }
}

module.exports = new EmbeddingService();
