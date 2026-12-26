export interface PushInput {
  title: string;
  body: string;
  data?: Record<string, string>;
}

export async function sendPush(
  _tokens: string[],
  _input: PushInput,
): Promise<string[]> {
  return [];
}
