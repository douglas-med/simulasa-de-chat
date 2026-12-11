export type SpeechClip = { audio?: string; audioContentType?: string };

let currentPlayer: HTMLAudioElement | null = null;
let currentToken = 0;

export function stopSpeech() {
  currentToken++;
  currentPlayer?.pause();
  currentPlayer = null;
}

function toObjectUrl(clip: SpeechClip) {
  const binary = atob(clip.audio ?? '');
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
  return URL.createObjectURL(new Blob([bytes], { type: clip.audioContentType ?? 'audio/mpeg' }));
}

function playClip(clip: SpeechClip) {
  return new Promise<void>((resolve) => {
    const url = toObjectUrl(clip);
    const player = new Audio(url);
    currentPlayer = player;
    const done = () => { URL.revokeObjectURL(url); resolve(); };
    player.onended = done;
    player.onerror = done;
    player.play().catch(done);
  });
}

// O primeiro trecho é curto para a voz começar cedo; o restante é sintetizado em paralelo.
export function splitForSpeech(text: string) {
  const clean = text.trim();
  const match = clean.match(/^(.{20,}?[.!?…])\s+(.+)$/s);
  return match?.[1] && match[2] ? [match[1], match[2]] : [clean];
}

/** Sintetiza os trechos em paralelo e toca em ordem. Retorna false se algum trecho falhou. */
export async function speakInChunks(text: string, synthesize: (chunk: string) => Promise<SpeechClip | null>) {
  stopSpeech();
  const token = currentToken;
  const requests = splitForSpeech(text).map((chunk) => synthesize(chunk).catch(() => null));
  let allPlayed = true;
  for (const request of requests) {
    const clip = await request;
    if (token !== currentToken) return true;
    if (!clip?.audio) { allPlayed = false; continue; }
    await playClip(clip);
    if (token !== currentToken) return true;
  }
  return allPlayed;
}
