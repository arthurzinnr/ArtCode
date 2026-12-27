import Icon from '../components/Icon.jsx';
import { buildTree } from '../utils/files.js';

export default function FileTree({ project, active, width, onOpen, onNewFile, onNewFolder, onRename, onDelete }) {
  return (
    <section className="tree" aria-label="Explorador de arquivos" style={{ '--tree': `${width}px` }}>
      <header>
        <h1 title={project.name}>{project.name}</h1>
        <button className="icon" title="Novo arquivo" aria-label="Novo arquivo" onClick={onNewFile}><Icon name="newFile" /></button>
        <button className="icon" title="Nova pasta" aria-label="Nova pasta" onClick={onNewFolder}><Icon name="newFolder" /></button>
      </header>
      <ul>
        {buildTree(project).map((node) => (
          <li key={node.path} className={node.path === active ? 'active' : ''} style={{ paddingLeft: 8 + node.depth * 14 }}>
            <Icon name={node.isFolder ? 'folder' : 'file'} />
            {node.isFolder ? (
              <span className="name folder">{node.name}</span>
            ) : (
              <button className="name" onClick={() => onOpen(node.path)}>{node.name}</button>
            )}
            <button className="icon" title="Renomear" aria-label={`Renomear ${node.path}`} onClick={() => onRename(node)}><Icon name="rename" size={14} /></button>
            <button className="icon" title="Excluir" aria-label={`Excluir ${node.path}`} onClick={() => onDelete(node)}><Icon name="trash" size={14} /></button>
          </li>
        ))}
      </ul>
    </section>
  );
}
