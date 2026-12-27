import { useState } from 'react';
import Icon from './Icon.jsx';

// Ícones das linguagens: projeto Devicon (https://devicon.dev)
const BASE = 'https://cdn.jsdelivr.net/gh/devicons/devicon@v2.16.0/icons/';
const NAMES = {
  html: 'html5', htm: 'html5', css: 'css3', js: 'javascript', mjs: 'javascript', jsx: 'react', ts: 'typescript', tsx: 'react',
  py: 'python', java: 'java', c: 'c', h: 'c', cpp: 'cplusplus', hpp: 'cplusplus', cc: 'cplusplus', cs: 'csharp', php: 'php',
  sql: 'sqlite', json: 'json', xml: 'xml', md: 'markdown',
};

export default function FileIcon({ name }) {
  const extension = name.includes('.') ? name.split('.').pop().toLowerCase() : '';
  const icon = Object.hasOwn(NAMES, extension) ? NAMES[extension] : null;
  const [failed, setFailed] = useState(null);
  if (!icon || failed === icon) return <Icon name="file" />;
  return <img className={`file-icon ${icon}`} src={`${BASE}${icon}/${icon}-original.svg`} alt="" draggable="false" onError={() => setFailed(icon)} />;
}
