import {useState} from 'react';
import GbaMask from '../src/App';

export default function ReactDemo() {
  const [status, setStatus] = useState('READY');
  return (
    <GbaMask page storageKey="demo.react" onInput={({pressed}) =>
      setStatus(pressed.join(' + ').toUpperCase() || 'READY')}>
      <div slot="screen" style={{display:'grid', placeItems:'center', background:'#201943',
        color:'#90ffcb', font:'900 9cqi monospace'}}>{status}</div>
    </GbaMask>
  );
}
