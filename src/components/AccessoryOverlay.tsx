/* eslint-disable @next/next/no-img-element */
import type {Piece} from '../data/looks';
/** Coordinates are percentages of the same fixed-aspect model frame used by the editor. */
export default function AccessoryLayers({pieces}:{pieces:readonly Piece[]}){
 return <div className="accessory-layers" aria-hidden="true">{pieces.map(p=>p.overlay?<img key={p.id} className="accessory-layer" src={p.overlay.image} alt="" draggable={false} decoding="async" style={{left:`${p.overlay.x}%`,top:`${p.overlay.y}%`,width:`${p.overlay.width}%`,transform:`translate(-50%,-50%) rotate(${p.overlay.rotation}deg)`}}/>:null)}</div>;
}
