import OpenAI from "openai";
import { Embeddings } from "@langchain/core/embeddings";

export class OpenRouterEmbeddings extends Embeddings {
  private client: OpenAI;
  private model: string;

  constructor(config: { apiKey: string; model: string }) {
    super({});
    this.client = new OpenAI({
      apiKey: config.apiKey,
      baseURL: "https://openrouter.ai/api/v1",
    });
    this.model = config.model;
  }

  async embedDocuments(texts: string[]): Promise<number[][]> {
    const response = await this.client.embeddings.create({
      model: this.model,
      input: texts,
      encoding_format: "float",
    });
    return response.data.map((item) => item.embedding);
  }

  async embedQuery(text: string): Promise<number[]> {
    const response = await this.client.embeddings.create({
      model: this.model,
      input: text,
      encoding_format: "float",
    });
    return response.data[0].embedding;
  }
}
