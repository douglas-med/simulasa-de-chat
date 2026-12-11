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

export async function speakText(text: string, synthesize: (text: string) => Promise<SpeechClip | null>) {
  stopSpeech();
  const token = currentToken;
  const clip = await synthesize(text.trim()).catch(() => null);
  if (token !== currentToken) return true;
  if (!clip?.audio) return false;
  await playClip(clip);
  return token === currentToken;
}
