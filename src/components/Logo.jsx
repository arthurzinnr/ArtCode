import mark from '../assets/mark.png';
import markLight from '../assets/mark-light.png';
import name from '../assets/name.png';
import nameLight from '../assets/name-light.png';

export default function Logo({ full }) {
  return (
    <span className={full ? 'brand full' : 'brand'} role="img" aria-label="ArtCode">
      <img className="on-dark" src={mark} alt="" />
      <img className="on-light" src={markLight} alt="" />
      {full && (
        <>
          <img className="on-dark word" src={name} alt="" />
          <img className="on-light word" src={nameLight} alt="" />
        </>
      )}
    </span>
  );
}
