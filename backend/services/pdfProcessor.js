const fs = require("fs").promises;
const { PDFParse: pdfParse } = require("pdf-parse");
const embeddingService = require("./embeddingService");
const vectorStore = require("./vectorStore");

class PDFProcessor {
  constructor() {
    this.chunkSize = 800; // characters per chunk
    this.chunkOverlap = 200; // overlap between chunks
  }

  // Extract text from PDF file
  async extractText(filePath) {
    try {
      const dataBuffer = await fs.readFile(filePath);
      const parser = new pdfParse({ data: dataBuffer });
      const result = await parser.getText();
      return result.text;
    } catch (error) {
      console.error("Error extracting text from PDF:", error);
      throw new Error(`Failed to extract text: ${error.message}`);
    }
  }

  // Split text into chunks with overlap
  splitIntoChunks(text) {
    const chunks = [];
    let start = 0;

    while (start < text.length) {
      const end = start + this.chunkSize;
      const chunk = text.slice(start, end);

      if (chunk.trim().length > 0) {
        chunks.push(chunk.trim());
      }

      start += this.chunkSize - this.chunkOverlap;
    }

    return chunks;
  }

  // Process PDF: extract, chunk, embed, and store
  async processPDF(filePath, fileName) {
    try {
      console.log(`Processing PDF: ${fileName}`);

      // Step 1: Extract text
      const text = await this.extractText(filePath);
      console.log(`Extracted ${text.length} characters from PDF`);

      // Step 2: Split into chunks
      const chunks = this.splitIntoChunks(text);
      console.log(`Split into ${chunks.length} chunks`);

      // Step 3: Generate embeddings for all chunks
      console.log("Generating embeddings...");
      const embeddings = await embeddingService.generateEmbeddings(chunks);
      console.log(`Generated ${embeddings.length} embeddings`);

      // Step 4: Store in vector store
      console.log("Storing in vector store...");
      const documents = chunks.map((chunk, index) => ({
        id: `${fileName}-chunk-${index}`,
        text: chunk,
        embedding: embeddings[index],
        metadata: {
          fileName,
          chunkIndex: index,
          totalChunks: chunks.length,
        },
      }));

      vectorStore.addDocuments(documents);
      console.log(`Stored ${documents.length} documents in vector store`);

      return {
        success: true,
        fileName,
        chunksProcessed: chunks.length,
        totalDocuments: vectorStore.getCount(),
      };
    } catch (error) {
      console.error("Error processing PDF:", error);
      throw error;
    }
  }
}

module.exports = new PDFProcessor();
