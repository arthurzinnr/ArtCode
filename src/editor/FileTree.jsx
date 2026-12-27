import { buildTree } from '../utils/files.js';

export default function FileTree({ project, active, onOpen, onNewFile, onNewFolder, onRename, onDelete }) {
  return (
    <section className="tree" aria-label="Arquivos">
      <h1>{project.name}</h1>
      <div className="row">
        <button onClick={onNewFile}>+ Arquivo</button>
        <button onClick={onNewFolder}>+ Pasta</button>
      </div>
      <ul>
        {buildTree(project).map((node) => (
          <li key={node.path} className={node.path === active ? 'active' : ''} style={{ paddingLeft: node.depth * 14 }}>
            {node.isFolder ? (
              <span className="grow folder">{node.name}/</span>
            ) : (
              <button className="grow file" onClick={() => onOpen(node.path)}>{node.name}</button>
            )}
            <button className="icon" title="Renomear" aria-label={`Renomear ${node.path}`} onClick={() => onRename(node)}>✎</button>
            <button className="icon" title="Excluir" aria-label={`Excluir ${node.path}`} onClick={() => onDelete(node)}>×</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
