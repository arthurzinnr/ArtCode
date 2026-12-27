// Respostas fixas. Uma IA real precisará de um backend: nunca coloque chaves de API aqui.
const REPLIES = [
  [/vari[aá]vel/i, 'Variável é um nome que guarda um valor. Exemplo: const nome = "Ana";'],
  [/fun[cç][aã]o/i, 'Função é um bloco de código reutilizável. Exemplo: function somar(a, b) { return a + b; }'],
  [/erro|bug/i, 'Dica: abra o console do navegador (F12) e leia a primeira mensagem de erro, com o número da linha.'],
  [/melhor/i, 'Dica: use nomes claros, funções pequenas e evite repetir código.'],
  [/explic/i, 'Dica: leia o código de cima para baixo e anote o que entra e o que sai de cada função.'],
];

export function demoReply(question) {
  const found = REPLIES.find(([pattern]) => pattern.test(question));
  return found ? found[1] : 'Sou uma demonstração e ainda não entendo essa pergunta. Tente "variável", "função" ou "erro".';
}
