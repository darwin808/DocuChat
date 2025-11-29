const { PDFLoader } = require("@langchain/community/document_loaders/fs/pdf");
const { RecursiveCharacterTextSplitter } = require("@langchain/textsplitters");
const vectorStore = require("./vectorStore");

class PDFProcessor {
  constructor() {
    this.textSplitter = new RecursiveCharacterTextSplitter({
      chunkSize: 800,
      chunkOverlap: 200,
      separators: ["\n\n", "\n", ". ", " ", ""],
    });
  }

  // Load and extract text from PDF using LangChain's PDFLoader
  async loadPDF(filePath) {
    try {
      const loader = new PDFLoader(filePath);
      const docs = await loader.load();
      return docs;
    } catch (error) {
      console.error("Error loading PDF:", error);
      throw new Error(`Failed to load PDF: ${error.message}`);
    }
  }

  // Split documents into chunks using RecursiveCharacterTextSplitter
  async splitDocuments(docs) {
    try {
      const chunks = await this.textSplitter.splitDocuments(docs);
      return chunks;
    } catch (error) {
      console.error("Error splitting documents:", error);
      throw new Error(`Failed to split documents: ${error.message}`);
    }
  }

  // Process PDF: load, chunk, and store in vector database
  async processPDF(filePath, fileName) {
    try {
      console.log(`Processing PDF: ${fileName}`);

      // Step 1: Load PDF
      const docs = await this.loadPDF(filePath);
      console.log(`Loaded ${docs.length} pages from PDF`);

      // Add fileName to metadata
      docs.forEach((doc) => {
        doc.metadata.fileName = fileName;
      });

      // Step 2: Split into chunks
      const chunks = await this.splitDocuments(docs);
      console.log(`Split into ${chunks.length} chunks`);

      // Step 3: Add metadata and prepare for storage
      const documentsToStore = chunks.map((chunk, index) => ({
        id: `${fileName}-chunk-${index}`,
        text: chunk.pageContent,
        embedding: null, // LangChain will generate embeddings automatically
        metadata: {
          fileName,
          chunkIndex: index,
          totalChunks: chunks.length,
          page: chunk.metadata.loc?.pageNumber || chunk.metadata.page || 0,
          ...chunk.metadata,
        },
      }));

      // Step 4: Store in vector store
      console.log("Storing in vector store and generating embeddings...");
      await vectorStore.addDocuments(documentsToStore);
      console.log(`Stored ${documentsToStore.length} documents in vector store`);

      return {
        success: true,
        fileName,
        chunksProcessed: chunks.length,
        totalDocuments: vectorStore.getCount(),
        pages: docs.length,
      };
    } catch (error) {
      console.error("Error processing PDF:", error);
      throw error;
    }
  }

  // Alternative method: Process PDF and return LangChain documents directly
  async processPDFDirect(filePath, fileName) {
    try {
      console.log(`Processing PDF: ${fileName}`);

      // Load and split
      const loader = new PDFLoader(filePath);
      const docs = await loader.load();

      // Add fileName to metadata
      docs.forEach((doc) => {
        doc.metadata.fileName = fileName;
      });

      // Split
      const chunks = await this.textSplitter.splitDocuments(docs);

      console.log(`Loaded and split PDF into ${chunks.length} chunks`);

      // Add chunks directly to vector store (LangChain handles embeddings)
      await vectorStore.initialize();
      await vectorStore.getVectorStore().addDocuments(chunks);

      // Update documents count
      vectorStore.documents.push(
        ...chunks.map((chunk, index) => ({
          id: `${fileName}-chunk-${index}`,
          text: chunk.pageContent,
          embedding: null,
          metadata: chunk.metadata,
        }))
      );

      return {
        success: true,
        fileName,
        chunksProcessed: chunks.length,
        totalDocuments: vectorStore.getCount(),
        pages: docs.length,
      };
    } catch (error) {
      console.error("Error processing PDF:", error);
      throw error;
    }
  }
}

module.exports = new PDFProcessor();
