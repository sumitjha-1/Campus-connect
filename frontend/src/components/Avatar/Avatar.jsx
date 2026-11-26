import { useState } from 'react';

// One avatar for the whole app: shows the photo if there is one, otherwise the first letter.
export default function Avatar({ name = '', src = '', size, className = '' }) {
  const [bad, setBad] = useState(false);
  const style = size ? { width: size, height: size, fontSize: Math.round(size * 0.4) } : undefined;
  return (
    <span className={`avatar ${className}`.trim()} style={style}>
      {src && !bad ? <img src={src} alt="" onError={() => setBad(true)} /> : (name.trim()[0] || '?').toUpperCase()}
    </span>
  );
}