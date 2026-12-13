export function safeVolvoReply(question: string, variantIndex: number, reply?: string) {
  const safeReply = reply && !/\b(?:volv[ou]l?[oa]?|sigm[oó]ide|gabarito|gr[aã]o de caf[eé]|abdome agudo obstrutivo)\b|tor[çc][aã]o (?:do|no) (?:meu )?(?:intestino|c[oó]lon)/i.test(reply) ? reply : undefined;

  const text = question.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const answers: string[] = [];
  if (/episodio|semelhante|parecido|outra vez|aconteceu antes/.test(text)) {
    answers.push(variantIndex === 0 ? 'Já tive um episódio parecido.' : 'Não me lembro de um episódio anterior para comparar.');
  }
  if (/fezes|evacu|gases|flatos|soltar pum/.test(text)) {
    if (variantIndex === 2) answers.push('Não consigo dar detalhes sobre isso agora.');
    else {
      if (/fezes|evacu/.test(text)) answers.push('Não estou conseguindo evacuar.');
      if (/gases|flatos|soltar pum/.test(text)) answers.push('Também não estou conseguindo soltar gases.');
    }
  }
  if (/antecedente|derrame|\bav[ce]\b|acidente vascular|doenca/.test(text)) {
    answers.push(variantIndex === 0 ? 'Já tive um derrame.' : 'Não consigo informar meu histórico com segurança agora.');
  }
  if (/nausea|enjoo|vomit/.test(text)) answers.push('Não consigo dar detalhes sobre enjoo ou vômitos.');
  if (/\bdor\b|doi|doendo/.test(text)) {
    answers.push(variantIndex === 0 ? 'Não consigo detalhar a dor.' : variantIndex === 1 ? 'A dor não passa e está ficando pior.' : 'Começou de repente. Está doendo muito.');
  }
  if (/rem[eé]dio|medicamento|ha quanto tempo|quantos dias/.test(text)) answers.push('Não consigo informar isso com precisão.');
  if (answers.length && (!safeReply || /\?\s*$/.test(text) && !/cirurg|intern|radiograf|raio.?x|tratamento/.test(text))) return answers.join(' ');
  if (safeReply) return safeReply;
  if (/cirurg|intern|radiograf|raio.?x|tratamento/.test(text)) return 'Entendi. Pode me explicar o que vai acontecer agora?';
  if (/nome|idade|anos/.test(text)) return variantIndex === 0 ? 'Tenho 78 anos.' : variantIndex === 1 ? 'Sou Jorge Macedo, tenho 74 anos.' : 'Sou Osvaldo Barros, tenho 79 anos.';
  if (/examin|examinar|avaliar/.test(text)) return 'Pode examinar, sim. Avise antes de apertar a barriga.';
  return 'Minha barriga está inchada. O que o senhor gostaria de saber?';
}
