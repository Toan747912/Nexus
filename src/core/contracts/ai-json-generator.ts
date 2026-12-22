export interface AiJsonGenerator {
  generate(prompt: string): Promise<unknown>;
}
