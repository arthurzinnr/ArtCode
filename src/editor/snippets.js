// Atalhos de código. $1, $2… são os pontos que o Tab percorre.
const JS = [
  ['for', 'laço com contador', 'for (let ${1:i} = 0; ${1:i} < ${2:10}; ${1:i}++) {\n\t$0\n}'],
  ['forof', 'percorrer uma lista', 'for (const ${1:item} of ${2:lista}) {\n\t$0\n}'],
  ['fn', 'função', 'function ${1:nome}(${2}) {\n\t$0\n}'],
  ['if', 'condição', 'if (${1:condição}) {\n\t$0\n}'],
  ['log', 'mostrar no console', 'console.log($1);$0'],
];
const MAIN_C = '#include <stdio.h>\n\nint main(void) {\n\t$0\n\treturn 0;\n}';

export const SNIPPETS = {
  javascript: JS,
  typescript: JS,
  python: [
    ['for', 'laço', 'for ${1:i} in range(${2:10}):\n\t$0'],
    ['while', 'repetir enquanto', 'while ${1:condição}:\n\t$0'],
    ['if', 'condição', 'if ${1:condição}:\n\t$0'],
    ['def', 'função', 'def ${1:nome}(${2}):\n\t$0'],
    ['class', 'classe', 'class ${1:Nome}:\n\tdef __init__(self${2}):\n\t\t$0'],
    ['main', 'ponto de entrada', 'def main():\n\t$0\n\nif __name__ == "__main__":\n\tmain()'],
  ],
  html: [
    ['base', 'página HTML completa', '<!DOCTYPE html>\n<html lang="pt-BR">\n<head>\n\t<meta charset="UTF-8">\n\t<meta name="viewport" content="width=device-width, initial-scale=1.0">\n\t<title>${1:Minha página}</title>\n</head>\n<body>\n\t$0\n</body>\n</html>'],
  ],
  java: [
    ['main', 'classe principal', 'public class ${1:Main} {\n\tpublic static void main(String[] args) {\n\t\t$0\n\t}\n}'],
    ['sout', 'mostrar na tela', 'System.out.println($1);$0'],
  ],
  c: [['main', 'programa em C', MAIN_C]],
  cpp: [['main', 'programa em C++', '#include <iostream>\n\nint main() {\n\t$0\n\treturn 0;\n}']],
};

export function registerSnippets(monaco) {
  const disposables = Object.entries(SNIPPETS).map(([language, list]) =>
    monaco.languages.registerCompletionItemProvider(language, {
      provideCompletionItems(model, position) {
        const word = model.getWordUntilPosition(position);
        const range = { startLineNumber: position.lineNumber, endLineNumber: position.lineNumber, startColumn: word.startColumn, endColumn: word.endColumn };
        return {
          suggestions: list.map(([label, detail, insertText]) => ({
            label, detail, insertText, range,
            kind: monaco.languages.CompletionItemKind.Snippet,
            insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          })),
        };
      },
    }),
  );
  return () => disposables.forEach((d) => d.dispose());
}
