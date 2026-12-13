import { Image } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function OsceVolvoRadiology({ requested, opened, result, onRequest, onToggle }: {
  requested: boolean;
  opened: boolean;
  result: { content: string } | undefined;
  onRequest: () => void;
  onToggle: () => void;
}) {
  return <article className="osce-viewer">
    <div className="flex items-center gap-2"><Image size={18} /><strong>Radiografia abdominal · representação textual educacional</strong></div>
    <p>Não há imagem radiológica real anexada. Solicite o exame e consulte a descrição textual; use os achados para formular sua interpretação.</p>
    {!requested && <Button size="sm" variant="outline" onClick={onRequest}>Solicitar radiografia abdominal</Button>}
    {requested && <Button size="sm" variant="outline" onClick={onToggle}>{opened ? 'Fechar radiografia' : 'Abrir / revisar radiografia'}</Button>}
    {opened && <div className="osce-exam-finding">{result ? <><strong>Descrição do exame</strong><p>{result.content}</p></> : <><strong>Resultado indisponível</strong><p>Esta variante não contém descrição; nenhum achado deve ser inferido.</p></>}</div>}
  </article>;
}
